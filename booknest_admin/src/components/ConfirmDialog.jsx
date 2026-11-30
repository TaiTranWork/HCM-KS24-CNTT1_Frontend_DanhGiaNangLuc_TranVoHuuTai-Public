export default function ConfirmDialog({ message, onConfirm, onCancel, busy = false }) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog" data-testid="confirm-dialog" role="dialog" aria-modal="true">
        <p>{message}</p>
        <div className="dialog-actions">
          <button type="button" className="btn" data-testid="confirm-no" onClick={onCancel} disabled={busy}>
            Huỷ
          </button>
          <button type="button" className="btn btn-danger-solid" data-testid="confirm-yes" onClick={onConfirm} disabled={busy}>
            Đồng ý
          </button>
        </div>
      </div>
    </div>
  );
}
