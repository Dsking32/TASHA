import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data for an admin screen and keeps loading / error / reload together.
 * `fetcher` returns the API promise; `select` picks the part of `res.data` you want.
 * Re-runs when `deps` change. A reload keeps the old data on screen while it loads.
 */
export default function useAdminQuery(fetcher, deps = [], select = (data) => data) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fetcherRef = useRef(fetcher);
  const selectRef = useRef(select);
  fetcherRef.current = fetcher;
  selectRef.current = select;

  const reload = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetcherRef
      .current()
      .then((res) => !cancelled && setData(selectRef.current(res.data)))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(reload, deps);

  return { data, error, loading, reload, setData };
}
