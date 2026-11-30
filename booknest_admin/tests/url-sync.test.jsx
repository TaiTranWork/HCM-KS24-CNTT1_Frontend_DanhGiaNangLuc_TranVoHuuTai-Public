// Tests for section 4.3.3 – URL sync (open URL directly, Back/Forward, invalid values).
// Run: npx vitest run tests
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import api from '../src/api/axiosClient.js';
import Product from '../src/pages/Product.jsx';

vi.mock('../src/api/axiosClient.js', () => ({ default: { get: vi.fn(), delete: vi.fn() } }));

const CATEGORIES = [
  { id: 'novel', name: 'Văn học' },
  { id: 'comic', name: 'Truyện tranh' },
];

function makeProduct(id) {
  return { id, name: `Sách ${id}`, sku: `VH-${String(id).padStart(5, '0')}`, category: 'comic', price: 100000, stock: 5, status: 'active', createdAt: '2026-07-01T00:00:00.000Z' };
}

// Fake server with `total` products, paginated like the real API.
function mockServer(total = 120, { categories = () => Promise.resolve({ data: CATEGORIES }) } = {}) {
  api.get.mockImplementation((url, config) => {
    if (url === '/categories') return categories();
    const { page, limit } = config.params;
    const ids = Array.from({ length: total }, (_, i) => i + 1).slice((page - 1) * limit, page * limit);
    return Promise.resolve({ data: { data: ids.map(makeProduct), total } });
  });
}

const productCalls = () => api.get.mock.calls.filter(([url]) => url === '/products').map(([, config]) => config.params);

let currentLocation;
let navigate;
function RouterSpy() {
  currentLocation = useLocation();
  navigate = useNavigate();
  return null;
}
function renderAt(...entries) {
  return render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route path="/products" element={<><Product /><RouterSpy /></>} />
        <Route path="/start" element={<RouterSpy />} />
      </Routes>
    </MemoryRouter>,
  );
}

const flush = () => act(async () => {});
const advance = (ms) => act(async () => { vi.advanceTimersByTime(ms); });
const back = async () => { await act(async () => navigate(-1)); await flush(); };
const forward = async () => { await act(async () => navigate(1)); await flush(); };

// Snapshot of what the user sees.
function ui() {
  return {
    q: screen.getByTestId('search-input').value,
    category: screen.getByTestId('category-filter').value,
    status: screen.getByTestId('status-filter').value,
    page: screen.queryByTestId('page-current')?.textContent ?? null,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  api.get.mockReset();
  mockServer();
});
afterEach(() => vi.useRealTimers());

describe('4.3.3 – opening a URL directly', () => {
  it('/products?q=truyen&category=comic&status=active&page=2 fills every control and loads that page', async () => {
    mockServer(40);
    renderAt('/products?q=truyen&category=comic&status=active&page=2');
    await flush();
    expect(ui()).toEqual({ q: 'truyen', category: 'comic', status: 'active', page: '2 / 5' });
    expect(productCalls().at(-1)).toEqual({ q: 'truyen', category: 'comic', status: 'active', page: 2, limit: 8 });
    expect(screen.getAllByTestId('product-row')[0]).toHaveTextContent('Sách 9');
    expect(currentLocation.search).toBe('?q=truyen&category=comic&status=active&page=2'); // valid URL left untouched
  });

  it('does not send an extra request on open (only one /products call)', async () => {
    renderAt('/products?q=truyen&status=inactive&page=3');
    await flush();
    await advance(1000);
    expect(productCalls()).toHaveLength(1);
  });
});

describe('4.3.3 – Back / Forward', () => {
  it('walks back and forward through filter, page and keyword changes', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('category-filter'), { target: { value: 'comic' } });
    await flush();
    fireEvent.click(screen.getByTestId('page-next'));
    await flush();
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'tieu' } });
    await advance(500);
    expect(currentLocation.search).toBe('?category=comic&q=tieu');
    expect(ui()).toEqual({ q: 'tieu', category: 'comic', status: '', page: '1 / 15' });

    await back(); // before the keyword
    expect(currentLocation.search).toBe('?category=comic&page=2');
    expect(ui()).toEqual({ q: '', category: 'comic', status: '', page: '2 / 15' });
    expect(productCalls().at(-1)).toEqual({ category: 'comic', page: 2, limit: 8 });

    await back(); // before "Sau"
    expect(ui()).toEqual({ q: '', category: 'comic', status: '', page: '1 / 15' });
    expect(productCalls().at(-1)).toEqual({ category: 'comic', page: 1, limit: 8 });

    await back(); // initial state
    expect(currentLocation.search).toBe('');
    expect(ui()).toEqual({ q: '', category: '', status: '', page: '1 / 15' });

    await forward();
    await forward();
    await forward();
    expect(currentLocation.search).toBe('?category=comic&q=tieu');
    expect(ui()).toEqual({ q: 'tieu', category: 'comic', status: '', page: '1 / 15' });
    expect(productCalls().at(-1)).toEqual({ q: 'tieu', category: 'comic', page: 1, limit: 8 });
  });

  it('Back after a search clears the box and does not re-push the old keyword', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'kham' } });
    await advance(500);
    await back();
    expect(ui().q).toBe('');
    await advance(1000); // a stale debounce must not bring "kham" back
    expect(currentLocation.search).toBe('');
    expect(ui().q).toBe('');
  });

  it('Back while still typing drops the unsent text and shows the URL keyword', async () => {
    renderAt('/products?q=a', '/products?q=b');
    await flush();
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'bcd' } });
    await advance(200); // not sent yet
    await back();
    expect(ui().q).toBe('a');
    await advance(1000);
    expect(currentLocation.search).toBe('?q=a');
    expect(productCalls().some((p) => p.q === 'bcd')).toBe(false);
  });

  it('keeps the user\'s surrounding spaces after their own debounced search', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'tieu ' } });
    await advance(500);
    expect(currentLocation.search).toBe('?q=tieu');
    expect(ui().q).toBe('tieu '); // box not overwritten while typing
  });
});

describe('4.3.3 – invalid page values', () => {
  it.each(['-3', '0', 'abc', '1.5', '01', ''])('page=%s → page 1, page removed from URL', async (raw) => {
    renderAt(`/products?status=active&page=${raw}`);
    await flush();
    expect(productCalls().every((p) => p.page === 1)).toBe(true);
    expect(currentLocation.search).toBe('?status=active');
    expect(ui().page).toBe('1 / 15');
  });

  it('the broken URL is replaced, not pushed: Back leaves the list page', async () => {
    renderAt('/start', '/products?page=-3');
    await flush();
    expect(currentLocation.search).toBe('');
    await back();
    expect(currentLocation.pathname).toBe('/start');
  });

  it('page=999 with 15 pages → jumps to page 15 (replace), never flashes the empty state', async () => {
    const pending = [];
    api.get.mockImplementation((url, config) => {
      if (url === '/categories') return Promise.resolve({ data: CATEGORIES });
      return new Promise((resolve) => pending.push({ params: config.params, resolve }));
    });
    renderAt('/start', '/products?page=999');
    await flush();
    await act(async () => pending[0].resolve({ data: { data: [], total: 120 } }));
    expect(screen.queryByTestId('empty-state')).not.toBeInTheDocument();
    expect(screen.getByTestId('loading')).toBeInTheDocument();
    expect(currentLocation.search).toBe('?page=15');
    expect(pending.at(-1).params.page).toBe(15);

    await act(async () => pending.at(-1).resolve({ data: { data: [makeProduct(113)], total: 120 } }));
    expect(ui().page).toBe('15 / 15');
    expect(screen.getByTestId('page-next')).toBeDisabled();
    await back();
    expect(currentLocation.pathname).toBe('/start');
  });

  it('page=999 when the filtered result is empty → page 1 + empty state', async () => {
    mockServer(0);
    renderAt('/products?q=zzz&page=999');
    await flush();
    await flush();
    expect(currentLocation.search).toBe('?q=zzz');
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
  });
});

describe('4.3.3 – invalid filter values', () => {
  it('status=abc is ignored and removed', async () => {
    renderAt('/products?status=abc&page=2');
    await flush();
    expect(productCalls().every((p) => !('status' in p))).toBe(true);
    expect(currentLocation.search).toBe('?page=2');
    expect(ui().status).toBe('');
  });

  it('category=xyz is removed once categories are loaded', async () => {
    renderAt('/products?category=xyz');
    await flush();
    expect(currentLocation.search).toBe('');
    expect(productCalls().at(-1)).not.toHaveProperty('category');
    expect(ui().category).toBe('');
  });

  it('category is kept when /categories fails (cannot tell if it is invalid)', async () => {
    mockServer(120, { categories: () => Promise.reject(new Error('boom')) });
    renderAt('/products?category=comic');
    await flush();
    expect(currentLocation.search).toBe('?category=comic');
    expect(productCalls().at(-1)).toMatchObject({ category: 'comic' });
  });

  it('whitespace-only q is removed; padded q is trimmed', async () => {
    renderAt('/products?q=%20%20%20');
    await flush();
    expect(currentLocation.search).toBe('');
    expect(productCalls().every((p) => !('q' in p))).toBe(true);
  });

  it('padded q is trimmed in the URL, request and box', async () => {
    renderAt('/products?q=%20truyen%20');
    await flush();
    expect(currentLocation.search).toBe('?q=truyen');
    expect(productCalls().at(-1).q).toBe('truyen');
    expect(ui().q).toBe('truyen');
  });
});
