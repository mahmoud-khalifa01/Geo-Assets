import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { QueryClientProvider, useQuery, type QueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Locale } from '@geo-assets/shared';
import { ASSET_LIST_KEY } from '../api/resources';
import { authApi, isUnauthenticated, setCsrfToken, type Me } from '../api/client';
import { readDeviceLocale, saveDeviceLocale } from '../i18n/i18n';
import { createQueryClient } from './query-client';

/** Why nobody is signed in: decides the message and whether login returns to the same page. */
type SignedOutReason = 'none' | 'expired' | 'signed-out';

export type SessionState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'anonymous'; reason: SignedOutReason }
  | { status: 'authenticated'; user: Me };

interface SessionContextValue {
  session: SessionState;
  signIn: (credentials: { username: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  /** The server has ended this session, e.g. after the user's own password was reset. */
  sessionEnded: () => void;
  changeLanguage: (locale: Locale) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const ME_KEY = ['auth', 'me'] as const;

async function loadMe({ signal }: { signal: AbortSignal }): Promise<Me | null> {
  try {
    const me = await authApi.me(signal);
    setCsrfToken(me.csrfToken);
    return me;
  } catch (error) {
    if (isUnauthenticated(error)) return null;
    throw error;
  }
}

function SessionStore({ client, children }: { client: QueryClient; children: ReactNode }) {
  const { i18n } = useTranslation();
  const [signedOut, setSignedOut] = useState(false);
  // Remembered so that a session that was there and is gone reads as "expired".
  const [hadUser, setHadUser] = useState(false);
  const { data: user, isError, refetch } = useQuery({ queryKey: ME_KEY, queryFn: loadMe });

  if (user && !hadUser) setHadUser(true);

  const applyLocale = useCallback(
    (locale: Locale) => {
      if (i18n.language !== locale) void i18n.changeLanguage(locale);
    },
    [i18n]
  );

  const syncLanguage = useCallback(
    async (lang: Locale) => {
      try {
        await authApi.setLanguage(lang);
        client.setQueryData<Me | null>(ME_KEY, (me) => (me ? { ...me, lang } : me));
        // Categories are sorted by their name in this language.
        void client.invalidateQueries({ queryKey: ASSET_LIST_KEY });
      } catch (error) {
        // The device keeps the choice either way; only a lost session needs action.
        if (isUnauthenticated(error)) client.setQueryData(ME_KEY, null);
      }
    },
    [client]
  );

  // The choice made on this device wins (RULE-025); without one, the account's applies.
  const userLang = user?.lang;
  useEffect(() => {
    if (userLang && !readDeviceLocale()) applyLocale(userLang);
  }, [userLang, applyLocale]);

  const signIn = useCallback(
    async (credentials: { username: string; password: string }) => {
      const me = await authApi.login(credentials);
      setCsrfToken(me.csrfToken);
      // Nothing cached for a previous user may be shown to this one.
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== ME_KEY[0] });
      setSignedOut(false);
      client.setQueryData<Me | null>(ME_KEY, me);
      const deviceLocale = readDeviceLocale();
      if (deviceLocale && deviceLocale !== me.lang) void syncLanguage(deviceLocale);
    },
    [client, syncLanguage]
  );

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (error) {
      if (!isUnauthenticated(error)) throw error;
    }
    setCsrfToken(undefined);
    setSignedOut(true);
    await client.cancelQueries();
    client.setQueryData(ME_KEY, null);
    client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== ME_KEY[0] });
  }, [client]);

  const sessionEnded = useCallback(() => client.setQueryData(ME_KEY, null), [client]);

  const signedIn = Boolean(user);
  const changeLanguage = useCallback(
    (locale: Locale) => {
      saveDeviceLocale(locale);
      applyLocale(locale);
      if (signedIn) void syncLanguage(locale);
    },
    [applyLocale, signedIn, syncLanguage]
  );

  const session = useMemo<SessionState>(() => {
    if (user) return { status: 'authenticated', user };
    if (user === null) {
      const reason = signedOut ? 'signed-out' : hadUser ? 'expired' : 'none';
      return { status: 'anonymous', reason };
    }
    return isError ? { status: 'error', retry: () => void refetch() } : { status: 'loading' };
  }, [user, isError, refetch, signedOut, hadUser]);

  const value = useMemo(
    () => ({ session, signIn, signOut, sessionEnded, changeLanguage }),
    [session, signIn, signOut, sessionEnded, changeLanguage]
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() =>
    createQueryClient((queryClient) => queryClient.setQueryData(ME_KEY, null))
  );
  return (
    <QueryClientProvider client={client}>
      <SessionStore client={client}>{children}</SessionStore>
    </QueryClientProvider>
  );
}

export function useSession(): SessionContextValue {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

/** The signed-in user; only for screens rendered behind `RequireUser`. */
export function useCurrentUser(): Me {
  const { session } = useSession();
  if (session.status !== 'authenticated') throw new Error('No signed-in user');
  return session.user;
}
