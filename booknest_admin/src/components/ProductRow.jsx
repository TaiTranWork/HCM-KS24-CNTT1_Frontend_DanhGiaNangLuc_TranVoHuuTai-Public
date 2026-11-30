import { categoryNames as defaultCategoryNames } from '../data/sample';
import { formatPrice, STATUS_LABELS } from '../utils/format';

export default function ProductRow({ product, categoryNames = defaultCategoryNames, onEdit, onDelete }) {
  return (
    <tr className="product-row" data-testid="product-row">
      <td data-label="Tên" className="col-name">{product.name}</td>
      <td data-label="SKU">{product.sku}</td>
      <td data-label="Danh mục">{categoryNames[product.category] ?? product.category}</td>
      <td data-label="Giá">{formatPrice(product.price)}</td>
      <td data-label="Tồn kho">
        {product.stock === 0 ? <span className="out-of-stock">Hết sách</span> : product.stock}
      </td>
      <td data-label="Trạng thái">
        <span className={`badge badge-${product.status}`} data-testid="product-status">
          {STATUS_LABELS[product.status] ?? product.status}
        </span>
      </td>
      <td data-label="Thao tác">
        <div className="actions">
          <button type="button" className="btn btn-sm" data-testid="edit-button" onClick={() => onEdit?.(product)}>
            Sửa
          </button>
          <button type="button" className="btn btn-sm btn-danger" data-testid="delete-button" onClick={() => onDelete?.(product)}>
            Xoá
          </button>
        </div>
      </td>
    </tr>
  );
}
