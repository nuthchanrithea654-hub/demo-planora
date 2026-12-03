import { useEffect } from 'react';

// Fades marketing cards in as they scroll into view, including ones rendered after navigation.
export function useRevealOnScroll() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    const scan = () =>
      document
        .querySelectorAll(
          '.feature-box:not(.reveal),.template-card:not(.reveal),.cta-inner:not(.reveal),.step:not(.reveal)',
        )
        .forEach((el) => {
          el.classList.add('reveal');
          observer.observe(el);
        });
    const mutations = new MutationObserver(scan);
    mutations.observe(document.getElementById('root'), {
      childList: true,
      subtree: true,
    });
    scan();
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);
}
