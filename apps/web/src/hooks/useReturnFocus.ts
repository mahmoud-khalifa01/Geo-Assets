import { useMemo } from 'react';

/**
 * Props for a dialog or drawer that is opened from state instead of by a trigger component:
 * closing it gives the focus back to the button that opened it (NFR-USA-002).
 */
export function useReturnFocus() {
  return useMemo(() => {
    let opener: Element | null = null;
    return {
      onOpenAutoFocus: () => {
        opener = document.activeElement;
      },
      onCloseAutoFocus: (event: Event) => {
        event.preventDefault();
        if (opener instanceof HTMLElement) opener.focus();
      },
    };
  }, []);
}
