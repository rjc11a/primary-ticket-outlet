import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth';
import { formatCurrency } from '../../../utils/format';
import { useMyPurchases } from '../hooks/useMyPurchases';

function PurchaseCard({ purchase }) {
  return (
    <Card variant="outlined">
      <CardHeader
        title={purchase.eventTitle}
        subheader={`${purchase.venueName} • ${new Date(
          purchase.eventStartsAt
        ).toLocaleString()}`}
      />
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          Quantity: {purchase.quantity}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Total paid: {formatCurrency(purchase.totalAmountCents)}
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
          {purchase.ticketCodes.map((code) => (
            <Chip
              key={code}
              label={code}
              variant="outlined"
              sx={{ fontFamily: 'monospace' }}
            />
          ))}
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          component="p"
          sx={{ mt: 2 }}
        >
          Purchased {new Date(purchase.purchasedAt).toLocaleString()}
        </Typography>
      </CardContent>
    </Card>
  );
}

function PurchaseSection({ title, purchases }) {
  if (!purchases.length) {
    return null;
  }
  return (
    <Stack spacing={2}>
      <Typography variant="h6">{title}</Typography>
      <Grid container spacing={2}>
        {purchases.map((purchase) => (
          <Grid key={purchase.purchaseId} size={{ xs: 12, md: 6 }}>
            <PurchaseCard purchase={purchase} />
          </Grid>
        ))}
      </Grid>
    </Stack>
  );
}

export default function MyTicketsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { purchases, loading, error } = useMyPurchases(token);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    return {
      upcoming: purchases.filter(
        (purchase) => new Date(purchase.eventStartsAt).getTime() >= now
      ),
      past: purchases.filter(
        (purchase) => new Date(purchase.eventStartsAt).getTime() < now
      ),
    };
  }, [purchases]);

  if (loading) {
    return <Typography>Loading your tickets…</Typography>;
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" component="h1" gutterBottom>
          My Tickets
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Every ticket you have purchased, with codes ready to show at the door.
        </Typography>
      </Box>
      {purchases.length ? (
        <>
          <PurchaseSection title="Upcoming" purchases={upcoming} />
          <PurchaseSection title="Past" purchases={past} />
        </>
      ) : (
        <Stack spacing={2} alignItems="flex-start">
          <Typography>You haven&apos;t purchased any tickets yet.</Typography>
          <Button variant="contained" onClick={() => navigate('/')}>
            Browse events
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
