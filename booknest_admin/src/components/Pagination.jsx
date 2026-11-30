// Prev / "page / totalPages" / Next. `disabled` locks both buttons (e.g. while loading).
export default function Pagination({ page, totalPages, onChange, disabled = false }) {
  return (
    <nav className="pagination" aria-label="Phân trang">
      <button
        type="button"
        className="btn btn-sm"
        data-testid="page-prev"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Trước
      </button>
      <span className="page-current" data-testid="page-current">
        {page} / {totalPages}
      </span>
      <button
        type="button"
        className="btn btn-sm"
        data-testid="page-next"
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Sau
      </button>
    </nav>
  );
}
