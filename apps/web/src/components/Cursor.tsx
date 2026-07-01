import { useEffect, useRef } from 'react';

/** Custom cursor: small dot + lagging ring. Desktop pointers only. */
export function Cursor(): JSX.Element | null {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let raf = 0;

    const onMove = (e: MouseEvent): void => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.transform = `translate(${mouseX - 3}px, ${mouseY - 3}px)`;
    };

    const onOver = (e: MouseEvent): void => {
      const interactive = (e.target as HTMLElement).closest('a, button, [role="button"]');
      ring.classList.toggle('is-hovering', Boolean(interactive));
    };

    const tick = (): void => {
      ringX += (mouseX - ringX) * 0.14;
      ringY += (mouseY - ringY) * 0.14;
      const size = ring.offsetWidth / 2;
      ring.style.transform = `translate(${ringX - size}px, ${ringY - size}px)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseover', onOver, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseover', onOver);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="iris-cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="iris-cursor-ring" aria-hidden="true" />
    </>
  );
}
