// @vitest-environment-options {"url":"http://localhost:3001/products"}
// End-to-end check against the REAL mock API (no mocking).
// Start the server first with admin endpoints enabled:
//   PowerShell: $env:API_ADMIN='1'; npm run api
// Then: $env:E2E='1'; npx vitest run tests/e2e-mock-server.test.jsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Product from '../src/pages/Product.jsx';

const BASE = 'http://localhost:3001';
const run = process.env.E2E === '1' ? describe : describe.skip;

async function reset(body = {}) {
  await fetch(`${BASE}/__admin/reset`, { method: 'POST', body: JSON.stringify(body) });
}
async function productLog() {
  const log = await (await fetch(`${BASE}/__admin/log`)).json();
  return log.filter((r) => r.method === 'GET' && r.path === '/api/products');
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Wait in real time, flushing React every 50 ms. A single long act() would queue
// state updates (e.g. the debounce timer firing) until the very end of the wait.
async function wait(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) await act(() => sleep(Math.min(50, end - Date.now())));
}

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/products" element={<Product />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function typeSlowly(input, word, gapMs = 120) {
  for (let i = 1; i <= word.length; i += 1) {
    fireEvent.change(input, { target: { value: word.slice(0, i) } });
    await wait(gapMs);
  }
}

run('4.3.1 – against real mock server', () => {
  it('typing "tieu" sends exactly one request to the server', async () => {
    await reset({ latency: 50 });
    renderAt('/products');
    await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(8), { timeout: 3000 });
    expect(await productLog()).toHaveLength(1);

    await typeSlowly(screen.getByTestId('search-input'), 'tieu');
    await wait(700);

    const log = await productLog();
    expect(log).toHaveLength(2);
    expect(log[1].query).toMatchObject({ q: 'tieu', page: '1', limit: '8' });
    await waitFor(() => screen.getAllByTestId('product-row').forEach((r) => expect(r).toHaveTextContent(/Tiểu thuyết/)));
  }, 10000);

  it('category + status filters are applied by the server', async () => {
    await reset({ latency: 50 });
    renderAt('/products');
    await waitFor(() => expect(screen.getByTestId('category-filter').options.length).toBe(6), { timeout: 3000 });

    fireEvent.change(screen.getByTestId('category-filter'), { target: { value: 'comic' } });
    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: 'inactive' } });
    await waitFor(() => {
      const rows = screen.getAllByTestId('product-row');
      rows.forEach((r) => {
        expect(r).toHaveTextContent('Truyện tranh');
        expect(r).toHaveTextContent('Ngừng phát hành');
      });
    }, { timeout: 3000 });
    expect((await productLog()).at(-1).query).toMatchObject({ category: 'comic', status: 'inactive', page: '1' });
  }, 10000);

  it('slow mode: stale "tieu" request is aborted and the "kham" list stays', async () => {
    await reset({ mode: 'cham' });
    renderAt('/products');
    await waitFor(() => expect(screen.getAllByTestId('product-row').length).toBeGreaterThan(0), { timeout: 3000 });

    const input = screen.getByTestId('search-input');
    await typeSlowly(input, 'tieu');
    await wait(600); // "tieu" request sent (server delays 2.5 s)
    fireEvent.change(input, { target: { value: 'kham' } });
    await wait(3000); // wait past the 2.5 s delay

    const log = await productLog();
    const tieu = log.find((r) => r.query.q === 'tieu');
    const kham = log.find((r) => r.query.q === 'kham');
    expect(tieu.aborted).toBe(true);
    expect(kham.aborted).toBe(false);
    screen.getAllByTestId('product-row').forEach((r) => expect(r).toHaveTextContent('Khám phá vũ trụ'));
  }, 15000);
});
