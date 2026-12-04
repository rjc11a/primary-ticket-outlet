import { useCallback, useState } from 'react';
import { apiRequest } from '../../../api/client';

export function useUpdateProfile(token, onSaved) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const saveProfile = useCallback(
    async ({ address, phone }) => {
      setSaving(true);
      setError(null);
      try {
        const profile = await apiRequest(
          '/me/profile',
          { method: 'PUT', data: { address, phone } },
          token
        );
        onSaved?.(profile);
        return true;
      } catch (err) {
        console.error(err);
        setError('Failed to save your contact info');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [token, onSaved]
  );

  return { saveProfile, saving, error };
}
