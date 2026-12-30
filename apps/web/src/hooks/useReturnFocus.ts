import { useMemo } from 'react';

/**
 * Props for a dialog or drawer that is opened from state instead of by a trigger component:
 * closing it gives the focus back to the button that opened it (NFR-USA-002).
 * When that button is gone, or had already lost the focus while it was waiting, the page itself
 * gets it, so that Tab goes on from there.
 */
export function useReturnFocus(fallback = '#main') {
  return useMemo(() => {
    let opener: Element | null = null;
    return {
      onOpenAutoFocus: () => {
        opener = document.activeElement;
      },
      onCloseAutoFocus: (event: Event) => {
        event.preventDefault();
        const usable = opener?.isConnected && opener !== document.body ? opener : null;
        const target = usable ?? document.querySelector(fallback);
        if (target instanceof HTMLElement) target.focus();
      },
    };
  }, [fallback]);
}
