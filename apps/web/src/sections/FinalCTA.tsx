import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMedia';

gsap.registerPlugin(ScrollTrigger);

export function FinalCTA(): JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        section,
        { backgroundColor: '#020407' },
        {
          backgroundColor: '#0a1628',
          scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 20%', scrub: true },
        },
      );
      gsap.from(section.querySelector('h2'), {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: section, start: 'top 65%', once: true },
      });
      gsap.from(section.querySelectorAll('a'), {
        scale: 0.85,
        opacity: 0,
        duration: 0.5,
        stagger: 0.12,
        ease: 'back.out(1.7)',
        scrollTrigger: { trigger: section, start: 'top 55%', once: true },
      });
    }, section);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section ref={sectionRef} className="bg-iris-black py-36" aria-label="Get started">
      <div className="mx-auto max-w-4xl px-6 text-center">
        <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight text-iris-white md:text-6xl">
          The next disaster won&rsquo;t wait.
          <br />
          Neither should your response.
        </h2>
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <a href="/dashboard/signup" className="btn-primary">
            Get API Access — Free 14-day trial
          </a>
          <a href="mailto:sales@iris.ai" className="btn-ghost">
            Talk to Sales
          </a>
        </div>
      </div>
    </section>
  );
}
