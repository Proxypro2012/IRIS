import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { scrollToSection } from '../hooks/useLenis';

/** Transparent over the hero; frosted dark after scrolling past it. Hides on
 * scroll down, reveals on scroll up. */
export function Navbar(): JSX.Element {
  const navRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onScroll = (): void => {
      const y = window.scrollY;
      setScrolled(y > window.innerHeight * 0.8);
      const goingDown = y > lastY.current && y > 200;
      gsap.to(nav, { yPercent: goingDown ? -110 : 0, duration: 0.45, ease: 'power3.out' });
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="fixed inset-x-0 top-0 z-50 transition-colors duration-500"
      style={
        scrolled
          ? { background: 'rgba(2,4,7,0.85)', backdropFilter: 'blur(20px)' }
          : { background: 'transparent' }
      }
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <a href="/" className="font-display text-xl font-semibold tracking-tight">
          IRIS
        </a>
        <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          <button type="button" onClick={() => scrollToSection('platform')} className="min-h-[44px] hover:text-iris-white">
            Platform
          </button>
          <button type="button" onClick={() => scrollToSection('demo')} className="min-h-[44px] hover:text-iris-white">
            How it works
          </button>
          <button type="button" onClick={() => scrollToSection('pricing')} className="min-h-[44px] hover:text-iris-white">
            Pricing
          </button>
          <a href="/docs" className="flex min-h-[44px] items-center hover:text-iris-white">
            Docs
          </a>
        </div>
        <a href="/dashboard/signup" className="btn-primary !min-h-[40px] !px-5 !py-2 text-sm">
          Get API Access
        </a>
      </div>
    </nav>
  );
}
