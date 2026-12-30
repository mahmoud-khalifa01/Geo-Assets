import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button, Checkbox } from '@dev-dga/react';
import type { CategoryRefDto, NearbyResultDto } from '@geo-assets/shared';
import { categoryName } from '../../components/category-name';
import { Code } from '../../components/Code';
import { Dialog } from '../../components/Dialog';
import { StatusChip } from '../../components/StatusChip';
import { useText } from '../../i18n/useText';

interface NearbyDialogProps {
  result: NearbyResultDto;
  category: CategoryRefDto | undefined;
  onContinue: () => void;
  onAdjust: () => void;
}

/** SCR-008. A warning only: after the tick, saving goes on as usual (RULE-011). */
export function NearbyDialog({ result, category, onContinue, onAdjust }: NearbyDialogProps) {
  const { t, locale } = useText();
  const [confirmed, setConfirmed] = useState(false);
  return (
    <Dialog
      title={t('nearby.title', { meters: result.radiusMeters })}
      description={t('nearby.explanation')}
      submitLabel={t('nearby.continue')}
      submitDisabled={!confirmed}
      cancelLabel={t('nearby.adjust')}
      returnFocusTo=".ga-asset-form [type=submit]"
      onSubmit={onContinue}
      onClose={onAdjust}
    >
      <ul className="ga-nearby">
        {result.items.map((item) => (
          <li key={item.id}>
            <div>
              <p className="ga-muted">
                <Code>{item.number}</Code>
                {' · '}
                {t('nearby.distance', { meters: item.distanceMeters.toFixed(1) })}
              </p>
              <strong dir="auto" className="ga-name">
                {item.name}
              </strong>
              <p className="ga-inline">
                {category && categoryName(category, locale)}
                <StatusChip status={item.status} />
              </p>
            </div>
            <Button asChild variant="outline" endIcon={<ExternalLink aria-hidden="true" />}>
              {/* A new tab, so that the form stays as it is. */}
              <a
                href={`/assets/${item.id}`}
                target="_blank"
                rel="noopener"
                aria-label={t('nearby.view_label', { number: item.number })}
              >
                {t('nearby.view')}
              </a>
            </Button>
          </li>
        ))}
      </ul>
      {result.more && <p>{t('nearby.more', { count: result.items.length })}</p>}
      <Checkbox
        label={t('nearby.confirm')}
        checked={confirmed}
        onCheckedChange={(checked) => setConfirmed(checked === true)}
      />
    </Dialog>
  );
}
