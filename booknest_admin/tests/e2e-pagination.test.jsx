// @vitest-environment-options {"url":"http://localhost:3001/products"}
// 4.3.2 end-to-end against the REAL mock API (no mocking).
// Start the server first:  $env:API_ADMIN='1'; npm run api
// Then: $env:E2E='1'; npx vitest run tests/e2e-pagination.test.jsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Product from '../src/pages/Product.jsx';

const BASE = 'http://localhost:3001';
const run = process.env.E2E === '1' ? describe : describe.skip;

async function reset(body = {}) {
  await fetch(`${BASE}/__admin/reset`, { method: 'POST', body: JSON.stringify({ latency: 30, ...body }) });
}
async function productLog() {
  const log = await (await fetch(`${BASE}/__admin/log`)).json();
  return log.filter((r) => r.method === 'GET' && r.path === '/api/products');
}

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
const waitText = (text) => waitFor(() => expect(screen.getByTestId('page-current')).toHaveTextContent(text), { timeout: 3000 });
const loaded = () => waitFor(() => expect(screen.queryByTestId('loading')).not.toBeInTheDocument(), { timeout: 3000 });

run('4.3.2 – against real mock server', () => {
  it('120 products → "1 / 15"; walking with Sau to page 15 locks page-next', async () => {
    await reset();
    renderAt('/products');
    await waitText('1 / 15');
    expect(screen.getByTestId('page-prev')).toBeDisabled();
    expect(screen.getAllByTestId('product-row')).toHaveLength(8);

    for (let p = 2; p <= 15; p += 1) {
      fireEvent.click(screen.getByTestId('page-next'));
      await waitText(`${p} / 15`);
      await loaded();
    }
    expect(screen.getByTestId('page-next')).toBeDisabled();
    expect(screen.getByTestId('page-prev')).toBeEnabled();
    expect(screen.getAllByTestId('product-row')).toHaveLength(8);
    expect(currentLocation.search).toBe('?page=15');

    const log = await productLog();
    expect(log.at(-1).query).toMatchObject({ page: '15', limit: '8' });
  }, 30000);

  it('pages of a filtered result: category=comic has 24 items → 3 pages', async () => {
    await reset();
    renderAt('/products?category=comic');
    await waitText('1 / 3');
    fireEvent.click(screen.getByTestId('page-next'));
    await waitText('2 / 3');
    await loaded();
    screen.getAllByTestId('product-row').forEach((r) => expect(r).toHaveTextContent('Truyện tranh'));
    expect(currentLocation.search).toBe('?category=comic&page=2');
  }, 10000);

  it('deleting the only product on page 2 steps back to page 1', async () => {
    await reset({ data: 't1' }); // 8 products
    await fetch(`${BASE}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Sách test phân trang', sku: 'ZZ-99999', category: 'novel', price: 1000, stock: 1, status: 'active' }),
    }); // now 9 → 2 pages; the newest product sorts first, so page 2 holds the oldest one

    renderAt('/products?page=2');
    await waitText('2 / 2');
    await loaded();
    expect(screen.getAllByTestId('product-row')).toHaveLength(1);

    fireEvent.click(screen.getByTestId('delete-button'));
    fireEvent.click(screen.getByTestId('confirm-yes'));
    await waitText('1 / 1');
    await loaded();
    expect(screen.getAllByTestId('product-row')).toHaveLength(8);
    expect(currentLocation.search).toBe('');
    await act(async () => {});
  }, 10000);
});
