import gsap from 'gsap';
import { useEffect, useRef } from 'react';

interface Props {
  onDone: () => void;
}

/** 600ms intro: "IRIS" fades in centered, then scales away as the hero takes over. */
export function IntroLoader({ onDone }: Props): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const finish = (): void => {
      if (!done.current) {
        done.current = true;
        onDone();
      }
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    const tl = gsap.timeline({ onComplete: finish });
    tl.fromTo(
      wordRef.current,
      { opacity: 0, scale: 0.92 },
      { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' },
    )
      .to(wordRef.current, { scale: 1.6, opacity: 0, duration: 0.3, ease: 'power3.in' }, '+=0.15')
      .to(rootRef.current, { autoAlpha: 0, duration: 0.2 }, '<0.1');
    return () => {
      tl.kill();
    };
  }, [onDone]);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-iris-black"
      aria-hidden="true"
    >
      <span
        ref={wordRef}
        className="font-display text-6xl font-semibold tracking-tight text-iris-white"
      >
        IRIS
      </span>
    </div>
  );
}
