import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function setupHomeMotion(element) {
  const band = element.querySelector('.home-tech-band');
  const observer = new IntersectionObserver(([entry]) => {
    entry.target.dataset.visible = String(entry.isIntersecting);
  });
  if (band) observer.observe(band);
  const context = gsap.context(() => {
    const hero = element.querySelector('.home-hero');
    const artwork = hero?.querySelector('.hero-route');
    if (artwork) gsap.to(artwork, {
      yPercent: 15, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .5 },
    });

    for (const number of element.querySelectorAll('[data-count]')) {
      const target = Number(number.dataset.count);
      const suffix = number.dataset.suffix || '';
      const intro = { value: 0 };
      gsap.to(intro, {
        value: target, duration: .65, snap: { value: 1 },
        onUpdate: () => { number.textContent = intro.value + suffix; },
        scrollTrigger: { trigger: number, start: 'top 96%', once: true },
      });
    }

    for (const section of element.querySelectorAll('[data-scroll-section]')) {
      const items = section.querySelectorAll('[data-slide]');
      gsap.from(items, {
        x: (index) => index % 2 === 0 ? -16 : 16, y: 12,
        duration: .52, stagger: .055, ease: 'power3.out',
        immediateRender: false, clearProps: 'transform',
        scrollTrigger: { trigger: section, start: 'top 92%', once: true },
      });
    }
  }, element);
  return () => {
    observer.disconnect();
    if (band) delete band.dataset.visible;
    context.revert();
    for (const number of element.querySelectorAll('[data-count]')) {
      number.textContent = number.dataset.count + (number.dataset.suffix || '');
    }
  };
}
