import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';
import ProductTable from '../components/ProductTable';
import ConfirmDialog from '../components/ConfirmDialog';
import { getErrorMessage } from '../utils/format';

export default function Product() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [categoryNames, setCategoryNames] = useState(undefined);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    api
      .get('/products', { params: { page: 1, limit: 8 } })
      .then((res) => {
        if (!ignore) setProducts(res.data.data);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);
  useEffect(() => {
    let ignore = false;
    api
      .get('/categories')
      .then((res) => {
        if (!ignore) setCategoryNames(Object.fromEntries(res.data.map((c) => [c.id, c.name])));
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  async function confirmDelete() {
    if (deleting) return;
    const target = pendingDelete;
    setDeleting(true);
    try {
      await api.delete(`/products/${target.id}`);
      setProducts((list) => list.filter((p) => p.id !== target.id));
    } catch (err) {
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  let content;
  if (loading) {
    content = (
      <p className="state" data-testid="loading">
        Đang tải...
      </p>
    );
  } else if (error) {
    content = (
      <div className="state state-error">
        <p data-testid="error-message">Không tải được danh sách: {error}</p>
        <button type="button" className="btn" data-testid="retry-button" onClick={() => setReloadKey((k) => k + 1)}>
          Thử lại
        </button>
      </div>
    );
  } else if (products.length === 0) {
    content = (
      <p className="state" data-testid="empty-state">
        Chưa có sản phẩm nào.
      </p>
    );
  } else {
    content = (
      <ProductTable
        products={products}
        categoryNames={categoryNames}
        onEdit={(p) => navigate(`/products/${p.id}/edit`)}
        onDelete={(p) => setPendingDelete(p)}
      />
    );
  }

  return (
    <main className="main-content">
      <div className="page-header">
        <h1>Sản phẩm</h1>
        <button type="button" className="btn btn-primary" data-testid="add-button" onClick={() => navigate('/products/new')}>
          Thêm sản phẩm
        </button>
      </div>
      {content}
      {pendingDelete && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xoá "${pendingDelete.name}"?`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </main>
  );
}
