"use client";

import { Button } from "./Button";
import { ModalDialog } from "./ModalDialog";

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  loading = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ModalDialog title={title} onClose={onCancel} maxWidthClass="max-w-md">
      <p className="text-sm text-ink-secondary">{description}</p>
      <footer className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant="solidDanger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </footer>
    </ModalDialog>
  );
}
