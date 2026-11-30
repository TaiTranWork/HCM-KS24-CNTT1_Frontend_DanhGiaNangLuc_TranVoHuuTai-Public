// @vitest-environment-options {"url":"http://localhost:3001/products"}
// 4.3.4 – reproduce the race condition of src/ai/useProductSearch_ai.js on the real list page,
// then run the same steps with the fixed hook (src/hooks/useProductSearch.js).
// The page source is not changed: vi.mock swaps which hook Product.jsx receives.
// Start the server in slow mode:  $env:API_ADMIN='1'; npm run api:cham
// Then: $env:E2E='1'; npx vitest run tests/e2e-ai-hook-race.test.jsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Product from '../src/pages/Product.jsx';

const hookChoice = vi.hoisted(() => ({ useAi: true }));
vi.mock('../src/hooks/useProductSearch.js', async (importOriginal) => {
  const fixed = (await importOriginal()).default;
  const ai = (await import('../src/ai/useProductSearch_ai.js')).default;
  return { default: (params) => (hookChoice.useAi ? ai : fixed)(params) };
});

const BASE = 'http://localhost:3001';
const run = process.env.E2E === '1' ? describe : describe.skip;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wait(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) await act(() => sleep(Math.min(50, end - Date.now())));
}
async function productLog() {
  const log = await (await fetch(`${BASE}/__admin/log`)).json();
  return log.filter((r) => r.method === 'GET' && r.path === '/api/products');
}
const rowNames = () => screen.queryAllByTestId('product-row').map((r) => r.querySelector('.col-name').textContent);

// Steps written in bai_lam.md 4.3.4 a).
async function reproduce() {
  await fetch(`${BASE}/__admin/reset`, { method: 'POST', body: JSON.stringify({ mode: 'cham' }) });
  render(
    <MemoryRouter initialEntries={['/products']}>
      <Routes>
        <Route path="/products" element={<Product />} />
      </Routes>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.getAllByTestId('product-row').length).toBe(8), { timeout: 3000 });

  const input = screen.getByTestId('search-input');
  fireEvent.change(input, { target: { value: 'tieu' } }); // 1. type "tieu"
  await wait(700); //                                         2. request q=tieu sent (server: 2.5 s)
  fireEvent.change(input, { target: { value: 'kham' } }); // 3. replace with "kham" before it returns
  await wait(900); //                                         4. q=kham sent and answered (0.1 s)
  const afterKham = rowNames();
  await wait(2500); //                                        5. the old "tieu" response arrives
  return { input: input.value, afterKham, final: rowNames(), log: await productLog() };
}

run('4.3.4 – slow network race (npm run api:cham)', () => {
  it('AI hook: the late "tieu" response overwrites the "kham" list (BUG reproduced)', async () => {
    hookChoice.useAi = true;
    const r = await reproduce();
    console.log('[AI hook]', JSON.stringify({ input: r.input, afterKham: r.afterKham, final: r.final }));
    expect(r.input).toBe('kham');
    expect(r.afterKham.every((n) => n.startsWith('Khám phá vũ trụ'))).toBe(true); // correct for a moment
    expect(r.final.every((n) => n.startsWith('Tiểu thuyết'))).toBe(true); //         then WRONG
    expect(r.log.find((x) => x.query.q === 'tieu').aborted).toBe(false); //            never cancelled
  }, 15000);

  it('Fixed hook: list stays on "kham", the "tieu" request is aborted', async () => {
    hookChoice.useAi = false;
    const r = await reproduce();
    console.log('[fixed hook]', JSON.stringify({ input: r.input, afterKham: r.afterKham, final: r.final }));
    expect(r.input).toBe('kham');
    expect(r.final.length).toBeGreaterThan(0);
    expect(r.final.every((n) => n.startsWith('Khám phá vũ trụ'))).toBe(true);
    expect(r.log.find((x) => x.query.q === 'tieu').aborted).toBe(true);
  }, 15000);
});
