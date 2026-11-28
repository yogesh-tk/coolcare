import { HelpCircle } from 'lucide-react';

const ConfirmDialog = ({ open, title = 'Please confirm', message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="cc-surface w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <HelpCircle className="h-6 w-6" />
        </div>
        <h3 className="font-display text-lg font-bold">{title}</h3>
        <p className="cc-text-muted mt-2 text-sm">{message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="cc-border cc-surface-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:opacity-90"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${
              danger ? 'bg-red-500 hover:bg-red-600' : 'cc-btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
