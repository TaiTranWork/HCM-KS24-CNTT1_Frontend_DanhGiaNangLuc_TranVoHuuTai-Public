// Loads one page of products for the given search/filter params.
// Each param change aborts the previous in-flight request (AbortController),
// so a slow stale response can never overwrite the newer list.
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient.js';
import { getErrorMessage } from '../utils/format.js';

export default function useProductSearch({ q = '', category = '', status = '', page = 1, limit = 8 }) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    // Only send non-empty params so the request URL stays clean.
    const params = { page, limit };
    if (q) params.q = q;
    if (category) params.category = category;
    if (status) params.status = status;

    setLoading(true);
    setError(null);
    api
      .get('/products', { params, signal: controller.signal })
      .then((res) => {
        setData(res.data.data);
        setTotal(res.data.total);
        setLoading(false);
      })
      .catch((err) => {
        // Aborted by a newer request or unmount: leave state to the newer request.
        if (axios.isCancel(err)) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => controller.abort();
  }, [q, category, status, page, limit, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // `total` keeps the last successful value while a new page loads,
  // so the pagination bar can stay visible with a stable page count.
  return { data, total, loading, error, reload };
}
