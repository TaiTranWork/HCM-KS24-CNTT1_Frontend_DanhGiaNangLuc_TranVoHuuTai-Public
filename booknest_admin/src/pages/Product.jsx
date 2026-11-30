import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient';
import ProductTable from '../components/ProductTable';
import ProductFilters from '../components/ProductFilters';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import useProductSearch from '../hooks/useProductSearch';

const PAGE_SIZE = 8;
const SEARCH_DEBOUNCE_MS = 500;

const VALID_STATUSES = ['active', 'inactive'];

// Only "1", "2", ... are valid; anything else (-3, 0, abc, 1.5, 01) means page 1.
function parsePage(raw) {
  return /^[1-9]\d*$/.test(raw ?? '') ? Number(raw) : 1;
}

export default function Product() {
  const navigate = useNavigate();
  // The URL is the single source of truth for q / category / status / page.
  // Values are normalized here; invalid ones are then removed from the URL (see below).
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  // 'loading' | 'ok' | 'error' – a category can only be judged invalid once the list is known.
  const [categoriesStatus, setCategoriesStatus] = useState('loading');

  const q = (searchParams.get('q') ?? '').trim();
  const rawCategory = searchParams.get('category') ?? '';
  const category = categoriesStatus === 'ok' && !categories.some((c) => c.id === rawCategory) ? '' : rawCategory;
  const rawStatus = searchParams.get('status') ?? '';
  const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : '';
  const page = parsePage(searchParams.get('page'));

  // What the user is typing; pushed to the URL only after they stop for 500 ms.
  const [searchText, setSearchText] = useState(q);

  const { data: products, total, loading, error, reload } = useProductSearch({
    q,
    category,
    status,
    page,
    limit: PAGE_SIZE,
  });

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Update some URL params; any search/filter change goes back to page 1.
  function updateParams(changes) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      next.delete('page');
      return next;
    });
  }

  // Page 1 is the default, so it is left out of the URL.
  function goToPage(nextPage, { replace = false } = {}) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage > 1) next.set('page', String(nextPage));
        else next.delete('page');
        return next;
      },
      { replace },
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // e.g. ?page=999 with 15 pages: known only after the response arrives.
  const pageOutOfRange = !loading && !error && page > totalPages;

  // Clean invalid values out of the URL (page=-3, status=abc, category=xyz, q="  ").
  // `replace` so the broken URL does not stay in the history.
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    const normalize = (key, value) => {
      if (!searchParams.has(key)) return;
      if (value) next.set(key, value);
      else next.delete(key);
    };
    normalize('q', q);
    normalize('category', category);
    normalize('status', status);
    if (searchParams.get('page') !== String(page)) normalize('page', page > 1 ? String(page) : '');
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, q, category, status, page]);

  // Page past the end: jump to the last existing page.
  useEffect(() => {
    if (pageOutOfRange) goToPage(totalPages, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageOutOfRange, totalPages]);

  // Back/Forward (or any outside URL change) must show the URL keyword in the box.
  // Compare trimmed text so our own debounced update does not wipe the user's spaces.
  useEffect(() => {
    setSearchText((text) => (text.trim() === q ? text : q));
  }, [q]);

  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === q) return;
    const timer = setTimeout(() => updateParams({ q: trimmed }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // updateParams only uses the functional setSearchParams form, so it is safe to omit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText, q]);

  useEffect(() => {
    let ignore = false;
    api
      .get('/categories')
      .then((res) => {
        if (ignore) return;
        setCategories(res.data);
        setCategoriesStatus('ok');
      })
      .catch(() => {
        if (!ignore) setCategoriesStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, []);

  const categoryNames = categories.length > 0 ? Object.fromEntries(categories.map((c) => [c.id, c.name])) : undefined;

  async function confirmDelete() {
    if (deleting) return;
    const target = pendingDelete;
    setDeleting(true);
    try {
      await api.delete(`/products/${target.id}`);
      // Deleted the only item on a later page: that page no longer exists, step back.
      if (products.length === 1 && page > 1) goToPage(page - 1);
      else reload();
    } catch (err) {
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  let content;
  // While redirecting from an out-of-range page, keep showing "loading" instead of a flash of empty.
  if (loading || pageOutOfRange) {
    content = (
      <p className="state" data-testid="loading">
        Đang tải...
      </p>
    );
  } else if (error) {
    content = (
      <div className="state state-error">
        <p data-testid="error-message">Không tải được danh sách: {error}</p>
        <button type="button" className="btn" data-testid="retry-button" onClick={reload}>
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
      <ProductFilters
        searchText={searchText}
        onSearchChange={setSearchText}
        category={category}
        onCategoryChange={(value) => updateParams({ category: value })}
        status={status}
        onStatusChange={(value) => updateParams({ status: value })}
        categories={categories}
      />
      {content}
      {/* Hidden on first load, on error and when empty; kept (locked) while a new page loads. */}
      {!error && total > 0 && (
        <Pagination page={page} totalPages={totalPages} onChange={goToPage} disabled={loading || pageOutOfRange} />
      )}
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
