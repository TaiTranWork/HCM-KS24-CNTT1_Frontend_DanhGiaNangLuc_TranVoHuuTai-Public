// Formatting helpers shared by list and form pages.
export function formatPrice(price) {
  return `${Number(price).toLocaleString('vi-VN')} ₫`;
}

export const STATUS_LABELS = {
  active: 'Đang phát hành',
  inactive: 'Ngừng phát hành',
};

// Extract a readable message from an axios error (server body is { message, field }).
export function getErrorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Đã có lỗi xảy ra';
}
