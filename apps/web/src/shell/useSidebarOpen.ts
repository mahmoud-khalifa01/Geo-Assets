import { useState } from 'react';
import { readDevice, saveDevice } from '../hooks/device-storage';
import { PHONE, useMediaQuery, WIDE } from '../hooks/useMediaQuery';

const STORAGE_KEY = 'ga.sidebar';

/**
 * Beside the page the sidebar keeps the state chosen on this device; without a choice it is
 * open where there is room. On a phone it covers the page, so it always starts closed.
 */
export function useSidebarOpen() {
  const isPhone = useMediaQuery(PHONE);
  const isWide = useMediaQuery(WIDE);
  const [chosen, setChosen] = useState(() => readDevice(STORAGE_KEY));
  const [openOnPhone, setOpenOnPhone] = useState(false);

  const setOpen = (open: boolean) => {
    if (isPhone) return setOpenOnPhone(open);
    const value = open ? 'open' : 'closed';
    saveDevice(STORAGE_KEY, value);
    setChosen(value);
  };
  const open = isPhone ? openOnPhone : chosen ? chosen === 'open' : isWide;
  return { open, setOpen, isPhone };
}
