import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { useIsMobile, usePrefersReducedMotion } from '../hooks/useMedia';

gsap.registerPlugin(ScrollTrigger);

const STATS = [
  { value: 92.9, prefix: '$', suffix: 'B', decimals: 1, label: 'in disaster losses 2023' },
  { value: 38, prefix: '', suffix: ' days', decimals: 0, label: 'average claim processing time' },
  { value: 40, prefix: '', suffix: '%', decimals: 0, label: "of Americans can't cover a $400 emergency" },
];

export function Problem(): JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      // Count-up on viewport entry.
      const counters = track.querySelectorAll<HTMLElement>('[data-count]');
      counters.forEach((el) => {
        const target = Number.parseFloat(el.dataset.count ?? '0');
        const decimals = Number.parseInt(el.dataset.decimals ?? '0', 10);
        const prefix = el.dataset.prefix ?? '';
        const suffix = el.dataset.suffix ?? '';
        if (reducedMotion) {
          el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
          return;
        }
        const state = { value: 0 };
        gsap.to(state, {
          value: target,
          duration: 1.8,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          onUpdate: () => {
            el.textContent = `${prefix}${state.value.toFixed(decimals)}${suffix}`;
          },
        });
      });

      // Horizontal pin on desktop only.
      if (!isMobile && !reducedMotion) {
        const totalWidth = track.scrollWidth - section.clientWidth;
        if (totalWidth > 0) {
          gsap.to(track, {
            x: -totalWidth,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: () => `+=${totalWidth}`,
              scrub: 1,
              pin: true,
              anticipatePin: 1,
            },
          });
        }
      }
    }, section);

    return () => ctx.revert();
  }, [isMobile, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="scanlines relative overflow-hidden bg-iris-deep py-28 md:py-0"
      aria-label="The problem"
    >
      <div className="md:flex md:h-screen md:items-center">
        <div ref={trackRef} className="flex flex-col gap-12 px-6 md:flex-row md:gap-0 md:pl-[12vw]">
          {STATS.map((stat) => (
            <div key={stat.label} className="md:flex md:w-[60vw] md:shrink-0 md:items-center">
              <div className="max-w-md">
                <div
                  data-count={stat.value}
                  data-decimals={stat.decimals}
                  data-prefix={stat.prefix}
                  data-suffix={stat.suffix}
                  className="font-display text-7xl font-semibold tracking-tight text-iris-white md:text-9xl"
                >
                  {stat.prefix}0{stat.suffix}
                </div>
                <p className="mt-4 text-lg text-slate-400">{stat.label}</p>
              </div>
            </div>
          ))}
          <div className="md:flex md:w-[70vw] md:shrink-0 md:items-center md:pr-[12vw]">
            <p className="max-w-xl font-display text-3xl font-medium leading-snug text-iris-white md:text-5xl">
              Insurance companies still process disaster claims the way they did in 1987.{' '}
              <span className="text-iris-sky">IRIS changes that.</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
