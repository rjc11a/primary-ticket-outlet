import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api/client';

export function useMyPurchases(token) {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) {
      setPurchases([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadPurchases() {
      setLoading(true);
      try {
        const data = await apiRequest('/me/purchases', {}, token);
        if (!cancelled) {
          setPurchases(data ?? []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setError('Failed to load your tickets');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPurchases();
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { purchases, loading, error, reload };
}
