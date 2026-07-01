import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { useIsMobile, usePrefersReducedMotion } from '../hooks/useMedia';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  { n: '01', text: 'USGS detects M5.8 earthquake — Pasadena, CA' },
  { n: '02', text: 'IRIS agent cross-references 1,240 registered properties within 35mi' },
  { n: '03', text: 'Risk model scores each property (exposure, vulnerability, hazard profile)' },
  { n: '04', text: 'AI phone agent places outbound calls to 847 high-risk properties' },
  { n: '05', text: 'Claims intake begins — structured reports filed automatically' },
];

const TERMINAL_LINES = [
  '{"source":"usgs","type":"earthquake","mag":5.8}',
  '{"place":"3km NE of Pasadena, CA"}',
  '{"radius_miles":105,"depth_km":8.2}',
  '> agent.crossReference(properties)',
  '{"in_radius":1240,"high_risk":847}',
  '> riskModel.scoreBatch(1240) … done in 3.1s',
];

const TRANSCRIPT = [
  ['IRIS', 'A magnitude 5.8 earthquake was detected 3 miles from your home.'],
  ['IRIS', 'Nearest shelter: Pasadena City College Gymnasium.'],
  ['Resident', 'We felt it — we are okay. What should we do?'],
  ['IRIS', 'Check for gas leaks, avoid damaged structures, keep your phone charged.'],
] as const;

/** Map dots for stage 3 — fixed pseudo-random scatter. */
const MAP_DOTS = Array.from({ length: 42 }, (_, i) => {
  const a = Math.sin(i * 127.1) * 43758.5453;
  const b = Math.sin(i * 311.7) * 12543.123;
  return {
    x: 8 + (a - Math.floor(a)) * 84,
    y: 10 + (b - Math.floor(b)) * 80,
    danger: i % 3 !== 0,
  };
});

export function Demo(): JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const stages = Array.from(section.querySelectorAll<HTMLElement>('[data-stage]'));
    const steps = Array.from(section.querySelectorAll<HTMLElement>('[data-step]'));
    const terminalLines = Array.from(section.querySelectorAll<HTMLElement>('[data-tline]'));
    const mapDots = Array.from(section.querySelectorAll<HTMLElement>('[data-dot]'));
    const chatRows = Array.from(section.querySelectorAll<HTMLElement>('[data-chat]'));

    if (reducedMotion || isMobile) {
      // Static: show terminal stage, all steps active.
      gsap.set(stages, { opacity: 0 });
      const first = stages[0];
      if (first) gsap.set(first, { opacity: 1 });
      gsap.set([...terminalLines, ...mapDots, ...chatRows], { opacity: 1 });
      gsap.set(steps, { opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(stages, { opacity: 0 });
      gsap.set(terminalLines, { opacity: 0 });
      gsap.set(mapDots, { opacity: 0, scale: 0 });
      gsap.set(chatRows, { opacity: 0, y: 12 });
      gsap.set(steps, { opacity: 0.25 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=3200',
          scrub: 1,
          pin: true,
          anticipatePin: 1,
        },
      });

      const stageAt = (i: number): HTMLElement | undefined => stages[i];
      const activateStep = (i: number, at: number): void => {
        const step = steps[i];
        if (step) tl.to(step, { opacity: 1, duration: 0.3 }, at);
        if (i > 0) {
          const prev = steps[i - 1];
          if (prev) tl.to(prev, { opacity: 0.35, duration: 0.3 }, at);
        }
      };

      // Stage A (steps 1–2): terminal typewriter.
      activateStep(0, 0);
      const stageA = stageAt(0);
      if (stageA) tl.to(stageA, { opacity: 1, duration: 0.4 }, 0);
      terminalLines.forEach((line, i) => {
        tl.to(line, { opacity: 1, duration: 0.25 }, 0.3 + i * 0.35);
      });
      activateStep(1, 1.4);

      // Stage B (step 3): map dots light up.
      activateStep(2, 2.6);
      if (stageA) tl.to(stageA, { opacity: 0, duration: 0.35 }, 2.5);
      const stageB = stageAt(1);
      if (stageB) tl.to(stageB, { opacity: 1, duration: 0.4 }, 2.7);
      mapDots.forEach((dot, i) => {
        tl.to(dot, { opacity: 1, scale: 1, duration: 0.12, ease: 'back.out(2)' }, 2.9 + i * 0.025);
      });

      // Stage C (step 4): phone call transcript.
      activateStep(3, 4.6);
      if (stageB) tl.to(stageB, { opacity: 0, duration: 0.35 }, 4.5);
      const stageC = stageAt(2);
      if (stageC) tl.to(stageC, { opacity: 1, duration: 0.4 }, 4.7);
      chatRows.forEach((row, i) => {
        tl.to(row, { opacity: 1, y: 0, duration: 0.3 }, 4.9 + i * 0.4);
      });

      // Stage D (step 5): claims report.
      activateStep(4, 6.9);
      if (stageC) tl.to(stageC, { opacity: 0, duration: 0.35 }, 6.8);
      const stageD = stageAt(3);
      if (stageD) {
        tl.fromTo(
          stageD,
          { opacity: 0, y: 30, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5 },
          7.0,
        );
      }
      tl.to({}, { duration: 0.6 }); // settle padding at the end
    }, section);

    return () => ctx.revert();
  }, [isMobile, reducedMotion]);

  return (
    <section ref={sectionRef} id="demo" className="relative bg-iris-deep" aria-label="How it works">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-12 px-6 py-24 md:flex-row md:items-center">
        {/* Left: narrative steps */}
        <div className="md:w-1/2">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-iris-sky">Live demo</p>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight text-iris-white md:text-5xl">
            Earthquake to phone call
            <br />
            in under 90 seconds
          </h2>
          <ol className="mt-12 space-y-8">
            {STEPS.map((step) => (
              <li key={step.n} data-step className="flex gap-5">
                <span className="font-mono text-sm text-iris-sky">{step.n}</span>
                <span className="text-lg leading-snug text-slate-200">{step.text}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Right: morphing mockup */}
        <div className="relative h-[460px] md:w-1/2">
          {/* Stage A — terminal */}
          <div data-stage className="absolute inset-0">
            <div className="h-full rounded-xl border border-slate-700/60 bg-black/70 p-5 font-mono text-[13px] leading-7 text-iris-ok shadow-2xl">
              <div className="mb-4 flex gap-2" aria-hidden="true">
                <span className="h-3 w-3 rounded-full bg-iris-danger/80" />
                <span className="h-3 w-3 rounded-full bg-iris-warn/80" />
                <span className="h-3 w-3 rounded-full bg-iris-ok/80" />
              </div>
              {TERMINAL_LINES.map((line) => (
                <div key={line} data-tline className="truncate">
                  <span className="text-slate-500">$ </span>
                  {line}
                </div>
              ))}
              <span className="terminal-caret" />
            </div>
          </div>

          {/* Stage B — impact map */}
          <div data-stage className="absolute inset-0">
            <div className="relative h-full overflow-hidden rounded-xl border border-slate-700/60 bg-iris-navy/80 shadow-2xl">
              <div className="absolute left-5 top-5 font-mono text-xs text-slate-400">
                IMPACT MAP — PASADENA, CA · 1,240 PROPERTIES
              </div>
              {MAP_DOTS.map((dot, i) => (
                <span
                  key={i}
                  data-dot
                  className="absolute h-2.5 w-2.5 rounded-full"
                  style={{
                    left: `${dot.x}%`,
                    top: `${dot.y}%`,
                    background: dot.danger ? '#ef4444' : '#f59e0b',
                    boxShadow: dot.danger ? '0 0 12px rgba(239,68,68,0.8)' : '0 0 10px rgba(245,158,11,0.7)',
                  }}
                />
              ))}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(37,99,235,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.07) 1px, transparent 1px)',
                  backgroundSize: '40px 40px',
                }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Stage C — phone call */}
          <div data-stage className="absolute inset-0 flex justify-center">
            <div className="h-full w-72 rounded-[2rem] border border-slate-600/70 bg-iris-black p-5 shadow-2xl">
              <div className="mb-5 text-center">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-iris-electric font-display font-semibold">
                  IR
                </div>
                <div className="text-sm text-iris-white">IRIS Emergency Alert</div>
                <div className="font-mono text-[11px] text-iris-ok">● live call — 00:47</div>
              </div>
              <div className="space-y-3">
                {TRANSCRIPT.map(([who, text], i) => (
                  <div
                    key={i}
                    data-chat
                    className={`max-w-[90%] rounded-xl px-3 py-2 text-[12px] leading-snug ${
                      who === 'IRIS'
                        ? 'bg-iris-navy text-slate-200'
                        : 'ml-auto bg-iris-electric/90 text-white'
                    }`}
                  >
                    <span className="block font-mono text-[9px] uppercase tracking-wide opacity-60">
                      {who}
                    </span>
                    {text}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Stage D — claims report */}
          <div data-stage className="absolute inset-0 flex items-center justify-center">
            <div className="w-80 rounded-lg border border-slate-300/20 bg-iris-white p-6 text-iris-black shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="font-display font-semibold">Claims Report</span>
                <span className="rounded bg-iris-ok/15 px-2 py-0.5 font-mono text-[10px] text-emerald-700">
                  FILED
                </span>
              </div>
              <dl className="mt-4 space-y-2.5 text-[13px]">
                <div className="flex justify-between"><dt className="text-slate-500">Event</dt><dd>M5.8 Earthquake</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Property</dt><dd>1200 E Colorado Blvd</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Damage</dt><dd>Chimney crack, 2 windows</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Habitability</dt><dd>Occupied — safe</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Est. claim</dt><dd className="font-semibold">$18,400</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Intake time</dt><dd>6m 24s · AI agent</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
