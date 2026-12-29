import { useEffect, useId, useState, type Ref } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Button } from '@dev-dga/react';
import { Limits, type AssetDto } from '@geo-assets/shared';
import { imageUrl } from '../../api/resources';
import { useText } from '../../i18n/useText';

interface PhotoFieldProps {
  asset?: AssetDto | undefined;
  photo: File | null;
  removed: boolean;
  error?: string | undefined;
  onPick: (file: File) => void;
  onRemove: () => void;
  ref?: Ref<HTMLInputElement>;
}

/** One optional photo. Phones offer the camera and the gallery for this kind of input. */
export function PhotoField({
  asset,
  photo,
  removed,
  error,
  onPick,
  onRemove,
  ref,
}: PhotoFieldProps) {
  const { t } = useText();
  const id = useId();
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    if (!photo) return setPreview(undefined);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const shown = preview ?? (asset?.hasImage && !removed ? imageUrl(asset, 'thumb') : undefined);
  return (
    <div className="ga-photo-field">
      <span className="ga-label" id={`${id}-label`}>
        {t('asset.photo')}
      </span>
      {shown && <img src={shown} alt={t('asset.image_alt')} />}
      <div className="ga-actions">
        <label className="ga-file">
          <input
            ref={ref}
            type="file"
            accept={Limits.allowedImageMimeTypes.join(',')}
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-hint`}
            aria-invalid={error !== undefined}
            onChange={(event) => {
              const [file] = event.target.files ?? [];
              // Choosing the same file again must count as a change.
              event.target.value = '';
              if (file) onPick(file);
            }}
          />
          <Camera aria-hidden="true" />
          {t(shown ? 'image.replace' : 'image.choose')}
        </label>
        {shown && (
          <Button
            type="button"
            variant="ghost"
            startIcon={<Trash2 aria-hidden="true" />}
            onClick={onRemove}
          >
            {t('image.remove')}
          </Button>
        )}
      </div>
      <p
        id={`${id}-hint`}
        className={error ? 'ga-field-error' : 'ga-muted'}
        role={error ? 'alert' : undefined}
      >
        {error ?? t('image.hint')}
      </p>
    </div>
  );
}
