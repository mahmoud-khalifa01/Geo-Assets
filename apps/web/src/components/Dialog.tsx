import type { FormEvent, ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button, InlineAlert, Modal, ModalContent } from '@dev-dga/react';
import { useReturnFocus } from '../hooks/useReturnFocus';
import { useText } from '../i18n/useText';
import { errorText } from './error-text';

interface DialogProps {
  title: ReactNode;
  description?: ReactNode;
  /** What went wrong with the last attempt; the dialog stays open with its values. */
  error?: unknown;
  errorMessage?: string;
  submitLabel: string;
  destructive?: boolean;
  pending?: boolean;
  submitDisabled?: boolean;
  cancelLabel?: string;
  /** Selector of the control that gets the focus when the opener cannot take it back. */
  returnFocusTo?: string;
  onSubmit: () => void;
  onClose: () => void;
  children?: ReactNode;
}

/** A form or a confirmation. Escape and Cancel close it; a click outside does not lose input. */
export function Dialog({
  title,
  description,
  error,
  errorMessage,
  submitLabel,
  destructive = false,
  pending = false,
  submitDisabled = false,
  cancelLabel,
  returnFocusTo,
  onSubmit,
  onClose,
  children,
}: DialogProps) {
  const { t } = useText();
  const returnFocus = useReturnFocus(returnFocusTo);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // A dialog is outside its opener's markup, but React still bubbles events to that form.
    event.stopPropagation();
    if (!pending && !submitDisabled) onSubmit();
  };
  return (
    <Modal open onOpenChange={(open) => !open && !pending && onClose()}>
      <ModalContent
        {...returnFocus}
        className="ga-dialog"
        title={title}
        description={description}
        role={destructive ? 'alertdialog' : 'dialog'}
        {...(!description && { 'aria-describedby': undefined })}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <form noValidate onSubmit={submit} className="ga-form">
          {error != null && (
            <InlineAlert
              type="destructive"
              live="assertive"
              icon={<CircleAlert aria-hidden="true" />}
              title={errorMessage ?? errorText(t, error)}
            />
          )}
          {children}
          <div className="ga-dialog__actions">
            <Button type="button" variant="outline" size="lg" disabled={pending} onClick={onClose}>
              {cancelLabel ?? t('common.cancel')}
            </Button>
            <Button
              type="submit"
              size="lg"
              variant={destructive ? 'destructive' : 'primary'}
              loading={pending}
              disabled={submitDisabled}
            >
              {submitLabel}
            </Button>
          </div>
        </form>
      </ModalContent>
    </Modal>
  );
}
