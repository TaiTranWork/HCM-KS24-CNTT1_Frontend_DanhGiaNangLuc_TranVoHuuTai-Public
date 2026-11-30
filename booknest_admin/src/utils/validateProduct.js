// Client-side validation for the product form (Mục 4.2.2).
// Returns an object { fieldName: message } — empty object means valid.
export const SKU_PATTERN = /^[A-Z]{2}-\d{5}$/;

export function validateProduct(values) {
  const errors = {};

  const name = values.name.trim();
  if (!name) errors.name = 'Vui lòng nhập tên sản phẩm';
  else if (name.length < 3 || name.length > 100) errors.name = 'Tên sản phẩm phải từ 3 đến 100 ký tự';

  if (!values.sku) errors.sku = 'Vui lòng nhập SKU';
  else if (!SKU_PATTERN.test(values.sku)) errors.sku = 'SKU phải có dạng AB-12345 (2 chữ in hoa, dấu gạch ngang, 5 chữ số)';

  if (!values.category) errors.category = 'Vui lòng chọn danh mục';

  const priceText = String(values.price).trim();
  if (priceText === '') errors.price = 'Vui lòng nhập giá';
  else if (!(Number(priceText) > 0)) errors.price = 'Giá phải là số lớn hơn 0';

  const stockText = String(values.stock).trim();
  const stock = Number(stockText);
  if (stockText === '') errors.stock = 'Vui lòng nhập tồn kho';
  else if (!Number.isInteger(stock) || stock < 0) errors.stock = 'Tồn kho phải là số nguyên không âm';

  return errors;
}
