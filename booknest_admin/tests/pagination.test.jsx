// Tests for section 4.3.2 – pagination (8 per page, "page / totalPages", prev/next locking).
// Run: npx vitest run tests
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import api from '../src/api/axiosClient.js';
import Product from '../src/pages/Product.jsx';

vi.mock('../src/api/axiosClient.js', () => ({ default: { get: vi.fn(), delete: vi.fn() } }));

function makeProduct(id) {
  return { id, name: `Sách ${id}`, sku: `VH-${String(id).padStart(5, '0')}`, category: 'novel', price: 100000, stock: 5, status: 'active', createdAt: '2026-07-01T00:00:00.000Z' };
}

// Fake server: `total` products, sliced by page/limit like the real mock API.
function mockServer(total) {
  api.get.mockImplementation((url, config) => {
    // Categories must exist, otherwise ?category=... is treated as invalid (4.3.3).
    if (url === '/categories') return Promise.resolve({ data: [{ id: 'novel', name: 'Văn học' }] });
    const { page, limit } = config.params;
    const ids = Array.from({ length: total }, (_, i) => i + 1).slice((page - 1) * limit, page * limit);
    return Promise.resolve({ data: { data: ids.map(makeProduct), total } });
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
const flush = () => act(async () => {});
const bar = () => ({
  current: screen.getByTestId('page-current'),
  prev: screen.getByTestId('page-prev'),
  next: screen.getByTestId('page-next'),
});

beforeEach(() => {
  api.get.mockReset();
  api.delete.mockReset();
  mockServer(120);
});

describe('4.3.2 – page count and display', () => {
  it('120 products: requests limit=8, shows 8 rows and "1 / 15"; prev locked, next enabled', async () => {
    renderAt('/products');
    await flush();
    expect(productCalls()[0]).toMatchObject({ page: 1, limit: 8 });
    expect(screen.getAllByTestId('product-row')).toHaveLength(8);
    const { current, prev, next } = bar();
    expect(current).toHaveTextContent('1 / 15');
    expect(prev).toBeDisabled();
    expect(next).toBeEnabled();
  });

  it('page 2 shows "2 / 15" with both buttons enabled', async () => {
    renderAt('/products?page=2');
    await flush();
    const { current, prev, next } = bar();
    expect(current).toHaveTextContent('2 / 15');
    expect(prev).toBeEnabled();
    expect(next).toBeEnabled();
  });

  it('last page: "15 / 15", next locked', async () => {
    renderAt('/products?page=15');
    await flush();
    const { current, prev, next } = bar();
    expect(current).toHaveTextContent('15 / 15');
    expect(prev).toBeEnabled();
    expect(next).toBeDisabled();
  });

  it.each([
    [1, '1 / 1'],
    [8, '1 / 1'],
    [9, '1 / 2'],
    [16, '1 / 2'],
    [17, '1 / 3'],
  ])('total=%i → %s (rounded up)', async (total, text) => {
    mockServer(total);
    renderAt('/products');
    await flush();
    expect(bar().current).toHaveTextContent(text);
  });

  it('only one page: both buttons locked', async () => {
    mockServer(5);
    renderAt('/products');
    await flush();
    expect(bar().prev).toBeDisabled();
    expect(bar().next).toBeDisabled();
  });

  it('total is computed from the filtered total returned by the API', async () => {
    renderAt('/products');
    await flush();
    mockServer(20); // e.g. filtered result has 20 items
    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: 'inactive' } });
    await flush();
    expect(bar().current).toHaveTextContent('1 / 3');
  });
});

describe('4.3.2 – navigation', () => {
  it('next goes to page 2 (URL ?page=2, request page=2)', async () => {
    renderAt('/products');
    await flush();
    fireEvent.click(bar().next);
    await flush();
    expect(productCalls().at(-1)).toMatchObject({ page: 2, limit: 8 });
    expect(currentLocation.search).toBe('?page=2');
    expect(bar().current).toHaveTextContent('2 / 15');
    expect(screen.getAllByTestId('product-row')[0]).toHaveTextContent('Sách 9');
  });

  it('prev from page 2 goes back to page 1 and removes page from the URL', async () => {
    renderAt('/products?page=2');
    await flush();
    fireEvent.click(bar().prev);
    await flush();
    expect(productCalls().at(-1).page).toBe(1);
    expect(currentLocation.search).toBe('');
    expect(bar().current).toHaveTextContent('1 / 15');
  });

  it('paging keeps the current keyword and filters', async () => {
    renderAt('/products?q=tieu&category=novel&status=active');
    await flush();
    fireEvent.click(bar().next);
    await flush();
    expect(productCalls().at(-1)).toMatchObject({ q: 'tieu', category: 'novel', status: 'active', page: 2 });
    expect(currentLocation.search).toBe('?q=tieu&category=novel&status=active&page=2');
  });

  it('can walk to the last page and next is then locked', async () => {
    mockServer(20);
    renderAt('/products');
    await flush();
    fireEvent.click(bar().next);
    await flush();
    fireEvent.click(bar().next);
    await flush();
    expect(bar().current).toHaveTextContent('3 / 3');
    expect(bar().next).toBeDisabled();
    expect(screen.getAllByTestId('product-row')).toHaveLength(4);
  });
});

describe('4.3.2 – visibility and loading', () => {
  it('hidden during the first load', async () => {
    api.get.mockImplementation((url) => (url === '/categories' ? Promise.resolve({ data: [] }) : new Promise(() => {})));
    renderAt('/products');
    await flush();
    expect(screen.getByTestId('loading')).toBeInTheDocument();
    expect(screen.queryByTestId('page-current')).not.toBeInTheDocument();
  });

  it('hidden when the list is empty', async () => {
    mockServer(0);
    renderAt('/products');
    await flush();
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    expect(screen.queryByTestId('page-current')).not.toBeInTheDocument();
  });

  it('hidden on error', async () => {
    api.get.mockImplementation((url) =>
      url === '/categories' ? Promise.resolve({ data: [] }) : Promise.reject({ response: { status: 500, data: { message: 'Lỗi' } } }),
    );
    renderAt('/products');
    await flush();
    expect(screen.getByTestId('error-message')).toBeInTheDocument();
    expect(screen.queryByTestId('page-current')).not.toBeInTheDocument();
  });

  it('while the next page loads: bar stays with the target page, both buttons locked', async () => {
    renderAt('/products?page=2');
    await flush();
    let resolve;
    api.get.mockImplementation(() => new Promise((r) => { resolve = r; }));
    fireEvent.click(bar().next);
    await flush();
    expect(screen.getByTestId('loading')).toBeInTheDocument();
    expect(bar().current).toHaveTextContent('3 / 15');
    expect(bar().prev).toBeDisabled();
    expect(bar().next).toBeDisabled();

    await act(async () => resolve({ data: { data: [makeProduct(17)], total: 120 } }));
    expect(bar().prev).toBeEnabled();
    expect(bar().next).toBeEnabled();
  });
});

describe('4.3.2 – delete with pagination', () => {
  async function deleteFirstRow() {
    fireEvent.click(screen.getAllByTestId('delete-button')[0]);
    fireEvent.click(screen.getByTestId('confirm-yes'));
    await flush();
  }

  it('reloads the current page after a delete (page stays full, total updated)', async () => {
    api.delete.mockResolvedValue({});
    renderAt('/products?page=2');
    await flush();
    const before = productCalls().length;
    mockServer(119);
    await deleteFirstRow();
    expect(productCalls()).toHaveLength(before + 1);
    expect(productCalls().at(-1).page).toBe(2);
    expect(screen.getAllByTestId('product-row')).toHaveLength(8);
    expect(bar().current).toHaveTextContent('2 / 15');
  });

  it('deleting the only item of the last page steps back to the previous page', async () => {
    api.delete.mockResolvedValue({});
    mockServer(17); // page 3 has exactly 1 item
    renderAt('/products?page=3');
    await flush();
    expect(screen.getAllByTestId('product-row')).toHaveLength(1);
    mockServer(16);
    await deleteFirstRow();
    expect(productCalls().at(-1).page).toBe(2);
    expect(currentLocation.search).toBe('?page=2');
    expect(bar().current).toHaveTextContent('2 / 2');
    expect(bar().next).toBeDisabled();
  });

  it('deleting the only item on page 1 shows the empty state', async () => {
    api.delete.mockResolvedValue({});
    mockServer(1);
    renderAt('/products');
    await flush();
    mockServer(0);
    await deleteFirstRow();
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    expect(screen.queryByTestId('page-current')).not.toBeInTheDocument();
  });

  it('failed delete does not reload or change page', async () => {
    api.delete.mockRejectedValue({ response: { status: 404, data: { message: 'x' } } });
    renderAt('/products?page=2');
    await flush();
    const before = productCalls().length;
    await deleteFirstRow();
    expect(productCalls()).toHaveLength(before);
    expect(currentLocation.search).toBe('?page=2');
  });
});
