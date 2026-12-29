import type { AssetStatusType } from '@geo-assets/shared';
import { useText } from '../i18n/useText';
import { STATUS_SHAPES } from './status-shapes';

/** Colour, shape and glyph together: colour is never the only signal (RULE-020). */
export function StatusSymbol({ status, size = 20 }: { status: AssetStatusType; size?: number }) {
  const { shape, glyph } = STATUS_SHAPES[status];
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      aria-hidden="true"
      className={`ga-status-symbol ga-status--${status}`}
    >
      <path d={shape} fill="currentColor" stroke="none" />
      <path d={glyph} />
    </svg>
  );
}

export function StatusChip({ status }: { status: AssetStatusType }) {
  const { t } = useText();
  return (
    <span className={`ga-status-chip ga-status--${status}`}>
      <StatusSymbol status={status} size={16} />
      <span>{t(`status.${status}`)}</span>
    </span>
  );
}
