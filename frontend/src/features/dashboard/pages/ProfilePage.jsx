import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useAuth } from '../../auth';
import { useUpdateProfile } from '../hooks/useUpdateProfile';

const PHONE_PATTERN = /^[0-9+()\-.\s]{7,32}$/;

function ContactDetail({ label, value }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary">
        {label}
      </Typography>
      <Typography
        sx={{ whiteSpace: 'pre-line' }}
        color={value ? 'text.primary' : 'text.secondary'}
      >
        {value || 'Not provided'}
      </Typography>
    </Box>
  );
}

export default function ProfilePage() {
  const { token, user, setUser } = useAuth();
  const { saveProfile, saving, error } = useUpdateProfile(token, setUser);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ address: '', phone: '' });
  const [validationError, setValidationError] = useState(null);
  const [saved, setSaved] = useState(false);

  const hasContactInfo = Boolean(user?.address || user?.phone);

  const startEditing = () => {
    setForm({ address: user?.address ?? '', phone: user?.phone ?? '' });
    setValidationError(null);
    setSaved(false);
    setEditing(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const phone = form.phone.trim();
    if (phone && !PHONE_PATTERN.test(phone)) {
      setValidationError('Enter a valid phone number');
      return;
    }
    setValidationError(null);
    const ok = await saveProfile({ address: form.address.trim(), phone });
    if (ok) {
      setEditing(false);
      setSaved(true);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" component="h1" gutterBottom>
          My Profile
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Adding an address and phone number is optional.
        </Typography>
      </Box>

      {saved && <Alert severity="success">Contact info saved.</Alert>}

      <Card variant="outlined">
        <CardHeader
          title={user?.displayName || user?.email}
          subheader={user?.email}
        />
        <CardContent>
          {editing ? (
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2}>
                {(validationError || error) && (
                  <Alert severity="error">{validationError || error}</Alert>
                )}
                <TextField
                  label="Address"
                  value={form.address}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, address: event.target.value }))
                  }
                  multiline
                  minRows={2}
                  slotProps={{ htmlInput: { maxLength: 500 } }}
                />
                <TextField
                  label="Phone number"
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, phone: event.target.value }))
                  }
                  slotProps={{ htmlInput: { maxLength: 32 } }}
                />
                <Stack direction="row" spacing={2}>
                  <Button type="submit" variant="contained" disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </Button>
                  <Button onClick={() => setEditing(false)} disabled={saving}>
                    Cancel
                  </Button>
                </Stack>
              </Stack>
            </Box>
          ) : (
            <Stack spacing={2} alignItems="flex-start">
              <ContactDetail label="Address" value={user?.address} />
              <ContactDetail label="Phone number" value={user?.phone} />
              <Button variant="contained" onClick={startEditing}>
                {hasContactInfo ? 'Edit contact info' : 'Add contact info'}
              </Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
