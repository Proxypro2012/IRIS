import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useEffect, useRef } from 'react';
import { GlobeFallback, GlobeScene } from '../three/GlobeScene';
import { useIsMobile, usePrefersReducedMotion } from '../hooks/useMedia';
import { scrollToSection } from '../hooks/useLenis';

gsap.registerPlugin(SplitText);

interface Props {
  introDone: boolean;
}

export function Hero({ introDone }: Props): JSX.Element {
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!introDone) return;
    if (reducedMotion) {
      gsap.set([headlineRef.current, subRef.current], { opacity: 1, y: 0 });
      if (counterRef.current) counterRef.current.textContent = '47';
      return;
    }

    const split = new SplitText(headlineRef.current, { type: 'chars' });
    const tl = gsap.timeline();
    tl.from(split.chars, {
      y: 80,
      opacity: 0,
      rotation: -8,
      duration: 0.8,
      stagger: 0.04,
      ease: 'power4.out',
    }).fromTo(
      subRef.current,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' },
      '-=0.3',
    );

    const counter = { value: 0 };
    gsap.to(counter, {
      value: 47,
      duration: 1.6,
      ease: 'power2.out',
      delay: 0.4,
      onUpdate: () => {
        if (counterRef.current) {
          counterRef.current.textContent = String(Math.round(counter.value));
        }
      },
    });

    return () => {
      split.revert();
      tl.kill();
    };
  }, [introDone, reducedMotion]);

  return (
    <header className="relative min-h-screen overflow-hidden bg-iris-black">
      {/* Radial bloom behind the globe */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 72% 45%, rgba(37,99,235,0.10) 0%, transparent 65%)',
        }}
        aria-hidden="true"
      />

      {/* Globe canvas — right-aligned desktop, centered/static on mobile */}
      <div
        className="absolute inset-y-0 right-0 z-0 w-full md:w-[62%]"
        aria-hidden="true"
      >
        {isMobile ? (
          <div className="mx-auto mt-40 h-72 w-72 opacity-70">
            <GlobeFallback />
          </div>
        ) : (
          <GlobeScene />
        )}
      </div>

      {/* Text layer */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-6 pt-24">
        <div className="max-w-3xl">
          <div className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-slate-700/60 bg-iris-deep/70 px-4 py-2 font-mono text-xs text-slate-300">
            <span className="status-dot h-2 w-2 rounded-full bg-iris-ok" aria-hidden="true" />
            Live — <span ref={counterRef}>0</span> events monitored
          </div>

          <h1
            ref={headlineRef}
            className="font-display font-semibold leading-[0.9] text-iris-white"
            style={{ fontSize: 'clamp(7rem, 16vw, 14rem)', letterSpacing: '-0.06em' }}
          >
            IRIS
          </h1>

          <div ref={subRef} className="opacity-0">
            <p className="mt-6 font-display text-3xl font-medium leading-tight text-iris-white md:text-5xl">
              AI Infrastructure
              <br />
              for Disaster Response
            </p>
            <p className="mt-6 font-mono text-sm tracking-wide text-slate-400">
              Risk APIs · AI Phone Agents · Autonomous Monitoring
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <a href="/dashboard/signup" className="btn-primary">
                Get API Access
              </a>
              <button type="button" onClick={() => scrollToSection('demo')} className="btn-ghost">
                See It Work
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
