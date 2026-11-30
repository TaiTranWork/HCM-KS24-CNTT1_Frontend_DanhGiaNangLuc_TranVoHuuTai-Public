import { STATUS_LABELS } from '../utils/format';

// Search box + category/status selects. Purely presentational: parent owns the values.
export default function ProductFilters({ searchText, onSearchChange, category, onCategoryChange, status, onStatusChange, categories }) {
  return (
    <div className="filters">
      <input
        type="search"
        className="filter-search"
        data-testid="search-input"
        placeholder="Tìm theo tên hoặc SKU"
        aria-label="Tìm theo tên hoặc SKU"
        value={searchText}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <select
        className="filter-select"
        data-testid="category-filter"
        aria-label="Danh mục"
        value={category}
        onChange={(e) => onCategoryChange(e.target.value)}
      >
        <option value="">Tất cả</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <select
        className="filter-select"
        data-testid="status-filter"
        aria-label="Trạng thái"
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
      >
        <option value="">Tất cả</option>
        <option value="active">{STATUS_LABELS.active}</option>
        <option value="inactive">{STATUS_LABELS.inactive}</option>
      </select>
    </div>
  );
}
