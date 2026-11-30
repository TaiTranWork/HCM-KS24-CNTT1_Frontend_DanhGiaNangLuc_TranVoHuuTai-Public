// @vitest-environment-options {"url":"http://localhost:3001/"}
// 4.3.3 end-to-end against the REAL mock API, using BrowserRouter + window.history
// (same router as src/main.jsx), so Back/Forward go through real popstate events.
// Start the server first:  $env:API_ADMIN='1'; npm run api
// Then: $env:E2E='1'; npx vitest run tests/e2e-url-sync.test.jsx
import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../src/App.jsx';

const BASE = 'http://localhost:3001';
const run = process.env.E2E === '1' ? describe : describe.skip;

async function reset() {
  await fetch(`${BASE}/__admin/reset`, { method: 'POST', body: JSON.stringify({ latency: 30 }) });
}
async function productLog() {
  const log = await (await fetch(`${BASE}/__admin/log`)).json();
  return log.filter((r) => r.method === 'GET' && r.path === '/api/products');
}

let strict = false;
function openUrl(path) {
  window.history.replaceState(null, '', path);
  const app = (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
  return render(strict ? <StrictMode>{app}</StrictMode> : app);
}
const T = { timeout: 3000 };
const loaded = () => waitFor(() => expect(screen.queryByTestId('loading')).not.toBeInTheDocument(), T);
const ui = () => ({
  q: screen.getByTestId('search-input').value,
  category: screen.getByTestId('category-filter').value,
  status: screen.getByTestId('status-filter').value,
  page: screen.queryByTestId('page-current')?.textContent ?? null,
});
async function historyGo(fn) {
  await act(async () => {
    fn();
    await new Promise((r) => setTimeout(r, 50)); // popstate is async in jsdom
  });
  await loaded();
}

run.each([false, true])('4.3.3 – against real mock server (BrowserRouter, StrictMode=%s)', (useStrict) => {
  beforeEach(() => { strict = useStrict; });

  it('opening the example URL shows the matching controls, page and rows', async () => {
    await reset();
    openUrl('/products?q=truyen&category=comic&status=active&page=2');
    await waitFor(() => expect(screen.getByTestId('category-filter').options.length).toBe(6), T);
    await loaded();
    const u = ui();
    expect(u).toMatchObject({ q: 'truyen', category: 'comic', status: 'active' });
    expect(u.page).toMatch(/^2 \/ \d+$/);
    screen.getAllByTestId('product-row').forEach((r) => {
      expect(r).toHaveTextContent('Truyện tranh');
      expect(r).toHaveTextContent('Đang phát hành');
    });
    expect((await productLog()).at(-1).query).toMatchObject({ q: 'truyen', category: 'comic', status: 'active', page: '2' });
  }, 10000);

  it('Back / Forward restore controls, page and list', async () => {
    await reset();
    openUrl('/products');
    await loaded();
    await waitFor(() => expect(screen.getByTestId('category-filter').options.length).toBe(6), T);

    fireEvent.change(screen.getByTestId('status-filter'), { target: { value: 'inactive' } });
    await loaded();
    fireEvent.click(screen.getByTestId('page-next'));
    await waitFor(() => expect(window.location.search).toBe('?status=inactive&page=2'), T);
    await loaded();
    const page2Rows = screen.getAllByTestId('product-row').map((r) => r.textContent);

    await historyGo(() => window.history.back());
    expect(window.location.search).toBe('?status=inactive');
    expect(ui()).toMatchObject({ status: 'inactive' });
    expect(ui().page).toMatch(/^1 \//);

    await historyGo(() => window.history.back());
    expect(window.location.search).toBe('');
    expect(ui()).toEqual({ q: '', category: '', status: '', page: '1 / 15' });

    await historyGo(() => window.history.go(2));
    expect(window.location.search).toBe('?status=inactive&page=2');
    expect(ui().page).toMatch(/^2 \//);
    expect(screen.getAllByTestId('product-row').map((r) => r.textContent)).toEqual(page2Rows);
  }, 15000);

  it('broken URL is cleaned: page=999&status=abc → ?page=15', async () => {
    await reset();
    openUrl('/products?page=999&status=abc');
    await waitFor(() => expect(window.location.search).toBe('?page=15'), T);
    await loaded();
    expect(ui()).toMatchObject({ status: '', page: '15 / 15' });
    expect(screen.getByTestId('page-next')).toBeDisabled();
  }, 10000);
});
