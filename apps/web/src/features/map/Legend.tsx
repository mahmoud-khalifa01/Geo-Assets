import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AssetStatus } from '@geo-assets/shared';
import { StatusSymbol } from '../../components/StatusChip';
import { PHONE, useMediaQuery } from '../../hooks/useMediaQuery';
import { useText } from '../../i18n/useText';

const STATUSES = [AssetStatus.good, AssetStatus.needsMaintenance, AssetStatus.outOfService];

/** Always there; collapsible because it takes a large part of a phone's map. */
export function Legend() {
  const { t } = useText();
  const isPhone = useMediaQuery(PHONE);
  const [open, setOpen] = useState(!isPhone);
  return (
    <details
      className="ga-legend"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        {t('map.legend')}
        <ChevronDown aria-hidden="true" />
      </summary>
      <ul>
        {STATUSES.map((status) => (
          <li key={status}>
            <StatusSymbol status={status} />
            {t(`status.${status}`)}
          </li>
        ))}
        <li>
          <span className="ga-legend__cluster" aria-hidden="true">
            9
          </span>
          {t('map.legend_cluster')}
        </li>
      </ul>
    </details>
  );
}
