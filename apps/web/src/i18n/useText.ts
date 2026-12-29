import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Locale, MessageKey } from '@geo-assets/shared';

type Params = Record<string, string | number> & { count?: number };

/** Translation with checked keys: a missing message fails the type check, not the user. */
export function useText() {
  const { t: translate, i18n } = useTranslation();
  const t = useCallback(
    (key: MessageKey, params: Params = {}): string => translate(key, params),
    [translate]
  );
  return { t, locale: i18n.language as Locale };
}
