import { Tag } from '@dev-dga/react';
import type { RecordStateType } from '@geo-assets/shared';
import { useText } from '../i18n/useText';

export function StateTag({ state }: { state: RecordStateType }) {
  const { t } = useText();
  return (
    <Tag variant={state === 'active' ? 'success-subtle' : 'secondary-subtle'}>
      {t(`state.${state}`)}
    </Tag>
  );
}
