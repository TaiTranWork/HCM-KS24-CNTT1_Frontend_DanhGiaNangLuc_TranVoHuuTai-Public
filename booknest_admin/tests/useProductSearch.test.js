// 4.3.4 c) – unit tests for the fixed hook src/hooks/useProductSearch.js.
// Run: npx vitest run tests
import { act, renderHook } from '@testing-library/react';
import axios from 'axios';
import api from '../src/api/axiosClient.js';
import useProductSearch from '../src/hooks/useProductSearch.js';

vi.mock('../src/api/axiosClient.js', () => ({ default: { get: vi.fn() } }));

let pending;
beforeEach(() => {
  pending = [];
  api.get.mockReset();
  // Each request stays pending until the test resolves it; abort rejects like axios does.
  api.get.mockImplementation((url, config) =>
    new Promise((resolve, reject) => {
      config.signal.addEventListener('abort', () => reject(new axios.CanceledError()));
      pending.push({ params: config.params, signal: config.signal, resolve });
    }),
  );
});

const reply = (req, names) =>
  act(async () => req.resolve({ data: { data: names.map((name, i) => ({ id: i + 1, name })), total: names.length } }));

describe('useProductSearch (fixed)', () => {
  it('aborts the previous request when params change', async () => {
    const { rerender } = renderHook((p) => useProductSearch(p), { initialProps: { q: 'tieu', page: 1 } });
    rerender({ q: 'kham', page: 1 });
    expect(pending[0].params.q).toBe('tieu');
    expect(pending[0].signal.aborted).toBe(true);
    expect(pending[1].signal.aborted).toBe(false);
  });

  it('list always matches the newest keyword, even if the old response arrives last', async () => {
    const { result, rerender } = renderHook((p) => useProductSearch(p), { initialProps: { q: 'tieu', page: 1 } });
    rerender({ q: 'kham', page: 1 });
    await reply(pending[1], ['Khám phá vũ trụ']);
    await reply(pending[0], ['Tiểu thuyết A', 'Tiểu thuyết B']); // late, stale
    expect(result.current.data.map((p) => p.name)).toEqual(['Khám phá vũ trụ']);
    expect(result.current.total).toBe(1);
    expect(result.current.loading).toBe(false);
  });

  it('an aborted request does not end loading or set an error', async () => {
    const { result, rerender } = renderHook((p) => useProductSearch(p), { initialProps: { q: 'a' } });
    rerender({ q: 'b' });
    await act(async () => {});
    expect(result.current.loading).toBe(true); // still waiting for "b"
    expect(result.current.error).toBeNull();
  });

  it('aborts on every param: category, status, page', async () => {
    const { rerender } = renderHook((p) => useProductSearch(p), { initialProps: { page: 1 } });
    rerender({ page: 1, category: 'comic' });
    rerender({ page: 1, category: 'comic', status: 'active' });
    rerender({ page: 2, category: 'comic', status: 'active' });
    expect(pending.map((r) => r.signal.aborted)).toEqual([true, true, true, false]);
  });

  it('aborts the in-flight request on unmount', () => {
    const { unmount } = renderHook(() => useProductSearch({ q: 'x' }));
    unmount();
    expect(pending[0].signal.aborted).toBe(true);
  });

  it('real errors are still reported', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 500, data: { message: 'Lỗi máy chủ' } } });
    const { result } = renderHook(() => useProductSearch({ q: 'x' }));
    await act(async () => {});
    expect(result.current.error).toBe('Lỗi máy chủ');
    expect(result.current.loading).toBe(false);
  });
});
