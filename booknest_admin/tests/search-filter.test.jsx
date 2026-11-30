// Tests for section 4.3.1 – search (debounced) and filters.
// Run: npx vitest run tests
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import axios from 'axios';
import api from '../src/api/axiosClient.js';
import Product from '../src/pages/Product.jsx';

vi.mock('../src/api/axiosClient.js', () => ({ default: { get: vi.fn(), delete: vi.fn() } }));

const CATEGORIES = [
  { id: 'novel', name: 'Văn học' },
  { id: 'comic', name: 'Truyện tranh' },
];

function makeProduct(id, extra = {}) {
  return { id, name: `Sách ${id}`, sku: `VH-${String(id).padStart(5, '0')}`, category: 'novel', price: 100000, stock: 5, status: 'active', createdAt: '2026-07-01T00:00:00.000Z', ...extra };
}

// Default API behaviour: categories OK, products returns 1 item.
function mockApi({ products, categories } = {}) {
  api.get.mockImplementation((url, config) => {
    if (url === '/categories') return categories ? categories() : Promise.resolve({ data: CATEGORIES });
    if (url === '/products') return products ? products(config) : Promise.resolve({ data: { data: [makeProduct(1)], total: 1 } });
    return Promise.reject(new Error('unknown url'));
  });
}

const productCalls = () => api.get.mock.calls.filter(([url]) => url === '/products').map(([, config]) => config.params);

let currentLocation;
function LocationSpy() {
  currentLocation = useLocation();
  return null;
}

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/products" element={<><Product /><LocationSpy /></>} />
      </Routes>
    </MemoryRouter>,
  );
}

// Flush resolved promises and React updates.
const flush = () => act(async () => {});
const advance = (ms) => act(async () => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  api.get.mockReset();
  mockApi();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('4.3.1 – search-input (debounce 500 ms)', () => {
  it('typing "tieu" continuously sends exactly one request, with q=tieu', async () => {
    renderAt('/products');
    await flush();
    expect(productCalls()).toHaveLength(1); // initial load

    const input = screen.getByTestId('search-input');
    for (const text of ['t', 'ti', 'tie', 'tieu']) {
      fireEvent.change(input, { target: { value: text } });
      await advance(150); // < 500 ms between keystrokes
    }
    expect(productCalls()).toHaveLength(1); // nothing sent while still typing

    await advance(500);
    const calls = productCalls();
    expect(calls).toHaveLength(2);
    expect(calls[1]).toMatchObject({ q: 'tieu', page: 1, limit: 8 });
    expect(currentLocation.search).toBe('?q=tieu');
  });

  it('does not call the API before the user has paused 500 ms', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'abc' } });
    await advance(499);
    expect(productCalls()).toHaveLength(1);
    await advance(1);
    expect(productCalls()).toHaveLength(2);
  });

  it('trims the keyword; whitespace-only keyword sends no q and no extra request', async () => {
    renderAt('/products');
    await flush();
    const input = screen.getByTestId('search-input');

    fireEvent.change(input, { target: { value: '   ' } });
    await advance(600);
    expect(productCalls()).toHaveLength(1);
    expect(input.value).toBe('   '); // input keeps what the user typed

    fireEvent.change(input, { target: { value: '  truyen  ' } });
    await advance(600);
    expect(productCalls()[1].q).toBe('truyen');
  });

  it('clearing the keyword removes q from request and URL', async () => {
    renderAt('/products?q=abc');
    await flush();
    expect(screen.getByTestId('search-input').value).toBe('abc');
    expect(productCalls()[0].q).toBe('abc');

    fireEvent.change(screen.getByTestId('search-input'), { target: { value: '' } });
    await advance(500);
    expect(productCalls()[1]).not.toHaveProperty('q');
    expect(currentLocation.search).toBe('');
  });
});

describe('4.3.1 – category-filter and status-filter', () => {
  it('category-filter lists "Tất cả" plus categories from the API', async () => {
    renderAt('/products');
    await flush();
    const options = within(screen.getByTestId('category-filter')).getAllByRole('option');
    expect(options.map((o) => [o.value, o.textContent])).toEqual([
      ['', 'Tất cả'],
      ['novel', 'Văn học'],
      ['comic', 'Truyện tranh'],
    ]);
  });

  it('status-filter has Tất cả / Đang phát hành / Ngừng phát hành', async () => {
    renderAt('/products');
    await flush();
    const options = within(screen.getByTestId('status-filter')).getAllByRole('option');
    expect(options.map((o) => [o.value, o.textContent])).toEqual([
      ['', 'Tất cả'],
      ['active', 'Đang phát hành'],
      ['inactive', 'Ngừng phát hành'],
    ]);
  });

  it('choosing a category requests category=<id> immediately', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('category-filter'), { target: { value: 'comic' } });
    await flush();
    expect(productCalls()).toHaveLength(2);
    expect(productCalls()[1]).toMatchObject({ category: 'comic', page: 1 });
  });

  it('choosing a status requests status=<value>; "Tất cả" removes it', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: 'inactive' } });
    await flush();
    expect(productCalls()[1]).toMatchObject({ status: 'inactive' });

    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: '' } });
    await flush();
    expect(productCalls()[2]).not.toHaveProperty('status');
  });

  it('keyword and filters combine in one request', async () => {
    renderAt('/products');
    await flush();
    fireEvent.change(screen.getByTestId('category-filter'), { target: { value: 'novel' } });
    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: 'active' } });
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'tieu' } });
    await advance(500);
    expect(productCalls().at(-1)).toMatchObject({ q: 'tieu', category: 'novel', status: 'active', page: 1 });
  });

  it('only "Tất cả" is shown when /categories fails, list still works', async () => {
    mockApi({ categories: () => Promise.reject(new Error('boom')) });
    renderAt('/products');
    await flush();
    expect(within(screen.getByTestId('category-filter')).getAllByRole('option')).toHaveLength(1);
    expect(screen.getAllByTestId('product-row')).toHaveLength(1);
  });
});

describe('4.3.1 – back to page 1 on change', () => {
  it('changing category / status / keyword drops page from the URL and requests page 1', async () => {
    renderAt('/products?page=3');
    await flush();
    expect(productCalls()[0].page).toBe(3);

    fireEvent.change(screen.getByTestId('category-filter'), { target: { value: 'comic' } });
    await flush();
    expect(productCalls().at(-1).page).toBe(1);
    expect(currentLocation.search).toBe('?category=comic');
  });

  it('keyword change resets page as well', async () => {
    renderAt('/products?status=active&page=4');
    await flush();
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'kham' } });
    await advance(500);
    expect(productCalls().at(-1)).toMatchObject({ q: 'kham', status: 'active', page: 1 });
    expect(currentLocation.search).toBe('?status=active&q=kham');
  });
});

describe('4.3.1 – loading / error / empty states still work', () => {
  it('shows loading while a filter request is pending, then the list', async () => {
    let resolve;
    renderAt('/products');
    await flush();
    mockApi({ products: () => new Promise((r) => { resolve = r; }) });
    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: 'active' } });
    await flush();
    expect(screen.getByTestId('loading')).toBeInTheDocument();
    await act(async () => resolve({ data: { data: [makeProduct(2), makeProduct(3)], total: 2 } }));
    expect(screen.getAllByTestId('product-row')).toHaveLength(2);
  });

  it('shows empty-state when filters match nothing', async () => {
    mockApi({ products: () => Promise.resolve({ data: { data: [], total: 0 } }) });
    renderAt('/products?q=zzz');
    await flush();
    expect(screen.getByTestId('empty-state')).toHaveTextContent('Chưa có sản phẩm nào.');
    expect(screen.getByTestId('search-input')).toBeInTheDocument(); // toolbar stays visible
  });

  it('shows error + retry keeps the current filters', async () => {
    mockApi({ products: () => Promise.reject({ response: { status: 500, data: { message: 'Lỗi máy chủ' } } }) });
    renderAt('/products?category=comic');
    await flush();
    expect(screen.getByTestId('error-message')).toHaveTextContent('Lỗi máy chủ');

    mockApi();
    fireEvent.click(screen.getByTestId('retry-button'));
    await flush();
    expect(productCalls().at(-1)).toMatchObject({ category: 'comic' });
    expect(screen.getAllByTestId('product-row')).toHaveLength(1);
  });
});

describe('4.3.1 – stale responses', () => {
  it('aborts the previous request; its late response never replaces the newer list', async () => {
    const pending = [];
    mockApi({
      products: (config) =>
        new Promise((resolve, reject) => {
          config.signal.addEventListener('abort', () => reject(new axios.CanceledError()));
          pending.push({ params: config.params, signal: config.signal, resolve });
        }),
    });
    renderAt('/products');
    await flush();
    await act(async () => pending[0].resolve({ data: { data: [makeProduct(1)], total: 1 } }));

    // slow "tieu" request
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'tieu' } });
    await advance(500);
    // user changes keyword before it returns
    fireEvent.change(screen.getByTestId('search-input'), { target: { value: 'kham' } });
    await advance(500);

    const tieu = pending.find((p) => p.params.q === 'tieu');
    const kham = pending.find((p) => p.params.q === 'kham');
    expect(tieu.signal.aborted).toBe(true);

    await act(async () => kham.resolve({ data: { data: [makeProduct(50, { name: 'Khám phá vũ trụ' })], total: 1 } }));
    await act(async () => tieu.resolve({ data: { data: [makeProduct(60, { name: 'Tiểu thuyết' })], total: 1 } }));

    const rows = screen.getAllByTestId('product-row');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('Khám phá vũ trụ');
  });
});
