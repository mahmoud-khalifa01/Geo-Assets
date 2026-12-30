import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from '@dev-dga/react';
import type { AssetDto } from '@geo-assets/shared';
import { ErrorCode } from '@geo-assets/shared';
import { ApiError } from '../../api/client';
import { ASSETS_KEY, assetQuery, assetsApi } from '../../api/resources';
import { Code } from '../../components/Code';
import { Dialog } from '../../components/Dialog';
import { useText } from '../../i18n/useText';

/** SCR-009. There is no way back in the application, and the text says so. */
export function ArchiveDialog({ asset, onClose }: { asset: AssetDto; onClose: () => void }) {
  const { t } = useText();
  const navigate = useNavigate();
  const client = useQueryClient();

  const leave = async () => {
    // Leave first: refreshing the open details page would only ask for the archived asset.
    await navigate('/assets', { replace: true });
    client.removeQueries({ queryKey: assetQuery(asset.id).queryKey });
    await client.invalidateQueries({ queryKey: ASSETS_KEY });
    await client.invalidateQueries({ queryKey: ['categories'] });
  };
  const archive = useMutation({
    mutationFn: () => assetsApi.archive(asset.id),
    onSuccess: () => {
      toast.success(t('archive.done', { number: asset.number }));
      return leave();
    },
    onError: (error) => {
      if (!(error instanceof ApiError) || error.code !== ErrorCode.ASSET_NOT_FOUND) return;
      toast.warning(t('archive.already'));
      void leave();
    },
  });

  return (
    <Dialog
      destructive
      title={t('archive.title')}
      description={t('archive.explanation')}
      error={archive.error}
      submitLabel={t('archive.submit')}
      pending={archive.isPending}
      onSubmit={() => archive.mutate()}
      onClose={onClose}
    >
      <p>
        <Code>{asset.number}</Code>
        {' – '}
        <strong dir="auto" className="ga-name">
          {asset.name}
        </strong>
      </p>
    </Dialog>
  );
}
