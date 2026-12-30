import type { AssetDto } from '@geo-assets/shared';
import { categoryName } from '../../components/category-name';
import { Code } from '../../components/Code';
import { StatusChip } from '../../components/StatusChip';
import { formatDate } from '../../i18n/format';
import { useText } from '../../i18n/useText';

/** The list columns as a card; the caller makes it a link or a button. */
export function AssetCard({ asset }: { asset: AssetDto }) {
  const { locale } = useText();
  return (
    <span className="ga-asset-card">
      <span className="ga-asset-card__row ga-muted">
        <Code>{asset.number}</Code>
        <Code>{formatDate(asset.registeredAt)}</Code>
      </span>
      <strong dir="auto" className="ga-name">
        {asset.name}
      </strong>
      <span className="ga-asset-card__row">
        <span>{categoryName(asset.category, locale)}</span>
        <StatusChip status={asset.status} />
      </span>
    </span>
  );
}
