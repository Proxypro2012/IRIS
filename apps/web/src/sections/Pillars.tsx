import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMedia';

gsap.registerPlugin(ScrollTrigger);

const CURL_SNIPPET = `curl -X POST https://iris.ai/api/v1/risk \\
  -H "Authorization: Bearer $IRIS_KEY" \\
  -d '{"zip": "90210"}'

{ "riskScore": 100, "riskRating": "Very High",
  "eal": { "total": 9095 }, ... }`;

const PILLARS = [
  {
    icon: '🔵',
    title: 'Risk Intelligence API',
    lines: [
      'Real-time risk scores for any US address.',
      'FEMA NRI data + actuarial EAL model.',
      'Latency < 180ms. 99.9% uptime SLA.',
    ],
    code: CURL_SNIPPET,
  },
  {
    icon: '📞',
    title: 'AI Phone Agents',
    lines: [
      'Outbound emergency notifications.',
      'Inbound claims intake.',
      'Speaks 6 languages. Available 24/7.',
      '$0.04/minute vs $35/hour human adjuster.',
    ],
    code: null,
  },
  {
    icon: '🤖',
    title: 'Autonomous Agents',
    lines: [
      'Monitor USGS, NOAA, NWS, CAL FIRE 24/7.',
      'Detect events → score impact → trigger calls.',
      'From earthquake detected to call placed: < 90 seconds.',
    ],
    code: null,
  },
];

export function Pillars(): JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from(section.querySelectorAll('.pillar-card'), {
        y: 60,
        opacity: 0,
        duration: 0.9,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: { trigger: section, start: 'top 70%', once: true },
      });
    }, section);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section ref={sectionRef} id="platform" className="bg-iris-black py-28" aria-label="Platform">
      <div className="mx-auto max-w-7xl px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-iris-sky">The platform</p>
        <h2 className="mt-4 max-w-2xl font-display text-4xl font-semibold tracking-tight text-iris-white md:text-6xl">
          What IRIS does
        </h2>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => (
            <article key={pillar.title} className="pillar-card rounded-2xl p-8">
              <div className="text-3xl" aria-hidden="true">
                {pillar.icon}
              </div>
              <h3 className="mt-5 font-display text-2xl font-medium text-iris-white">
                {pillar.title}
              </h3>
              <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-slate-400">
                {pillar.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {pillar.code && (
                <pre className="mt-6 overflow-x-auto rounded-lg bg-black/50 p-4 font-mono text-[11px] leading-relaxed text-slate-300">
                  <code>
                    {pillar.code.split('\n').map((line, i) => (
                      <span key={i} className={line.startsWith('curl') || line.startsWith('  -') ? 'text-iris-sky' : ''}>
                        {line}
                        {'\n'}
                      </span>
                    ))}
                  </code>
                </pre>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
