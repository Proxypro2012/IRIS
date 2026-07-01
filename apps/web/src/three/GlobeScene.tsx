import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DISASTER_ZONES } from './disasterZones';

const GLOBE_RADIUS = 1;
const MARKER_COLORS: Record<string, number> = {
  quake: 0xef4444,
  fire: 0xf59e0b,
  storm: 0xef4444,
  flood: 0xf59e0b,
};

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/** Procedural dark-earth texture: deep ocean with faint glowing graticule + noise landmass hints. */
function createGlobeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#04101f');
  gradient.addColorStop(0.5, '#060d1a');
  gradient.addColorStop(1, '#03111c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Faint graticule — reads as cartography at a glance.
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += canvas.width / 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += canvas.height / 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Glowing coastline-ish speckle clusters (seeded pseudo-random for stability).
  let seed = 42;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  ctx.fillStyle = 'rgba(96, 165, 250, 0.35)';
  for (let cluster = 0; cluster < 60; cluster++) {
    const cx = rand() * canvas.width;
    const cy = canvas.height * (0.18 + rand() * 0.55);
    const count = 14 + Math.floor(rand() * 40);
    for (let i = 0; i < count; i++) {
      const px = cx + (rand() - 0.5) * 90;
      const py = cy + (rand() - 0.5) * 40;
      ctx.globalAlpha = 0.12 + rand() * 0.3;
      ctx.fillRect(px, py, 1.6, 1.6);
    }
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const ATMOSPHERE_VERTEX = `
varying vec3 vNormal;
void main() {
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const ATMOSPHERE_FRAGMENT = `
varying vec3 vNormal;
void main() {
  float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.2);
  gl_FragColor = vec4(0.37, 0.65, 0.98, 1.0) * intensity;
}`;

interface Ripple {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  start: number;
  delay: number;
}

export function GlobeScene(): JSX.Element {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // WebGL availability check → static fallback if absent.
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
    if (!gl) {
      setWebglOk(false);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      mount.clientWidth / mount.clientHeight,
      0.1,
      100,
    );
    camera.position.set(0, 0.25, 3.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.setAttribute('role', 'presentation');

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // ── Earth sphere ──────────────────────────────────────────────────────
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64),
      new THREE.MeshStandardMaterial({
        map: createGlobeTexture(),
        roughness: 0.85,
        metalness: 0.1,
        emissive: new THREE.Color(0x0a1628),
        emissiveIntensity: 0.4,
      }),
    );
    globeGroup.add(globe);

    // ── Atmosphere (additive fresnel shell) ──────────────────────────────
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.12, 64, 64),
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    );
    scene.add(atmosphere);

    // ── Lights ───────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x334466, 1.4));
    const key = new THREE.DirectionalLight(0x93c5fd, 2.2);
    key.position.set(-2, 1.5, 2.5);
    scene.add(key);

    // ── Incident markers + ripples ───────────────────────────────────────
    const ripples: Ripple[] = [];
    const markerGeo = new THREE.SphereGeometry(0.012, 8, 8);
    const ringGeo = new THREE.RingGeometry(0.018, 0.022, 32);

    for (const [i, zone] of DISASTER_ZONES.entries()) {
      const pos = latLngToVec3(zone.lat, zone.lng, GLOBE_RADIUS * 1.005);
      const color = MARKER_COLORS[zone.type] ?? 0xef4444;

      const marker = new THREE.Mesh(
        markerGeo,
        new THREE.MeshBasicMaterial({ color }),
      );
      marker.position.copy(pos);
      globeGroup.add(marker);

      const ringMaterial = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMaterial);
      ring.position.copy(pos);
      ring.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring);

      // Organic stagger: golden-ratio offsets, varied periods.
      ripples.push({
        mesh: ring,
        material: ringMaterial,
        start: performance.now(),
        delay: (i * 618.03) % 3600,
      });
    }

    // ── IRIS node + data arcs ────────────────────────────────────────────
    const irisNodeLocal = new THREE.Vector3(0, GLOBE_RADIUS * 1.55, 0);
    const irisNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa }),
    );
    irisNode.position.copy(irisNodeLocal);
    globeGroup.add(irisNode);

    const irisHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.3 }),
    );
    irisHalo.position.copy(irisNodeLocal);
    globeGroup.add(irisHalo);

    const ARC_POINTS = 48;
    const arcs: Array<{ geometry: THREE.BufferGeometry; phase: number }> = [];
    const arcSources = [0, 5, 11, 12, 19, 28, 32, 39];
    for (const [arcIdx, idx] of arcSources.entries()) {
      const zone = DISASTER_ZONES[idx];
      if (!zone) continue;
      const from = latLngToVec3(zone.lat, zone.lng, GLOBE_RADIUS * 1.01);
      const mid = from
        .clone()
        .add(irisNodeLocal)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(GLOBE_RADIUS * 1.45);
      const curve = new THREE.QuadraticBezierCurve3(from, mid, irisNodeLocal);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(ARC_POINTS));
      const material = new THREE.LineDashedMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.55,
        dashSize: 0.06,
        gapSize: 0.04,
      });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      globeGroup.add(line);
      arcs.push({ geometry, phase: arcIdx * 0.42 });
    }

    // ── Interaction: slow Y rotation + mouse parallax tilt (±5°) ─────────
    let targetTiltX = 0;
    let targetTiltY = 0;
    const onPointerMove = (e: PointerEvent): void => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetTiltY = nx * (5 * Math.PI) / 180;
      targetTiltX = ny * (5 * Math.PI) / 180;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = (): void => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let frame = 0;
    let disposed = false;
    const clockStart = performance.now();

    const animate = (): void => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const now = performance.now();

      globeGroup.rotation.y += 0.0005;
      globeGroup.rotation.x += (targetTiltX - globeGroup.rotation.x) * 0.04;
      globeGroup.rotation.z += (targetTiltY * 0.4 - globeGroup.rotation.z) * 0.04;

      // Ripple pulses: 3.6s loop per marker, staggered.
      for (const ripple of ripples) {
        const t = ((now - ripple.start + ripple.delay) % 3600) / 3600;
        const scale = 1 + t * 5;
        ripple.mesh.scale.setScalar(scale);
        ripple.material.opacity = Math.max(0, 0.7 * (1 - t));
      }

      // Arc draw-on: cycle the visible vertex range so dashes appear to
      // stream from the incident marker up to the IRIS node.
      const elapsed = (now - clockStart) / 1000;
      for (const arc of arcs) {
        const t = (elapsed * 0.25 + arc.phase) % 1.3;
        const visible = Math.min(ARC_POINTS + 1, Math.floor((t / 1.0) * (ARC_POINTS + 1)));
        arc.geometry.setDrawRange(0, Math.max(2, visible));
      }

      irisHalo.scale.setScalar(1 + 0.18 * Math.sin(elapsed * 2.4));

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const material = obj.material as THREE.Material | THREE.Material[];
          if (Array.isArray(material)) material.forEach((m) => m.dispose());
          else material.dispose();
        }
      });
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglOk) {
    return <GlobeFallback />;
  }
  return <div ref={mountRef} className="h-full w-full" aria-hidden="true" role="presentation" />;
}

/** Static SVG globe for non-WebGL browsers and mobile. */
export function GlobeFallback(): JSX.Element {
  return (
    <svg
      viewBox="0 0 400 400"
      className="h-full w-full"
      aria-hidden="true"
      role="presentation"
    >
      <defs>
        <radialGradient id="globeGrad" cx="38%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#0a1628" />
          <stop offset="70%" stopColor="#060d1a" />
          <stop offset="100%" stopColor="#020407" />
        </radialGradient>
        <radialGradient id="atmoGrad" cx="50%" cy="50%" r="50%">
          <stop offset="78%" stopColor="rgba(37,99,235,0)" />
          <stop offset="92%" stopColor="rgba(96,165,250,0.35)" />
          <stop offset="100%" stopColor="rgba(96,165,250,0)" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#atmoGrad)" />
      <circle cx="200" cy="200" r="150" fill="url(#globeGrad)" stroke="rgba(37,99,235,0.3)" />
      {[...Array(5)].map((_, i) => (
        <ellipse
          key={`lat-${i}`}
          cx="200"
          cy="200"
          rx="150"
          ry={150 - i * 32}
          fill="none"
          stroke="rgba(37,99,235,0.12)"
        />
      ))}
      {[...Array(5)].map((_, i) => (
        <ellipse
          key={`lng-${i}`}
          cx="200"
          cy="200"
          rx={150 - i * 32}
          ry="150"
          fill="none"
          stroke="rgba(37,99,235,0.12)"
        />
      ))}
      {[
        [150, 140], [240, 120], [120, 220], [260, 230], [200, 180], [170, 260], [230, 170],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4" fill={i % 2 ? '#f59e0b' : '#ef4444'} opacity="0.9" />
      ))}
    </svg>
  );
}
