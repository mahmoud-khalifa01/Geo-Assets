import { useEffect } from 'react';

const HIDDEN = 'data-aria-hidden';

/**
 * While a list or dialog is open, the component library hides the rest of the page from screen
 * readers, but its controls could still take the focus. `inert` closes that gap (NFR-USA-002).
 */
export function useInertBackground() {
  useEffect(() => {
    const observer = new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (target instanceof HTMLElement) target.inert = target.hasAttribute(HIDDEN);
      }
    });
    observer.observe(document.body, { attributes: true, attributeFilter: [HIDDEN], subtree: true });
    return () => observer.disconnect();
  }, []);
}
