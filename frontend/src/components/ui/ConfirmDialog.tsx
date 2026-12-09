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
      <p className="text-sm text-slate-600">{description}</p>
      <footer className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant="ghostDanger"
          onClick={onConfirm}
          loading={loading}
          className="border-red-600 bg-red-600 text-white hover:bg-red-700"
        >
          {confirmLabel}
        </Button>
      </footer>
    </ModalDialog>
  );
}
