import { useState } from 'react';
import { toast } from '@dev-dga/react';
import { useSession } from '../app/session';
import { errorText } from '../components/error-text';
import { useText } from '../i18n/useText';

export function useSignOut() {
  const { t } = useText();
  const { signOut } = useSession();
  const [pending, setPending] = useState(false);

  const run = async () => {
    setPending(true);
    try {
      await signOut();
    } catch (error) {
      // Still signed in: say so instead of pretending the session has ended.
      toast.error(errorText(t, error));
      setPending(false);
    }
  };
  return { signOut: () => void run(), pending };
}
