import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";

import {
  Box,
  Stack,
  Typography,
  Card,
  CardContent,
  Chip,
  Button,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";

import { useMyReservations } from "../hooks/useMyReservations";
import { cancelReservation } from "../api/reservationsApi";
import ReservationActions from "../components/ReservationActions";
import ReservationSeriesCancel from "../components/ReservationSeriesCancel";

const statusColors = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "error",
  CANCELLED: "default",
  NO_SHOW: "error",
};

export default function MyReservationsPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const { reservations, error, isLoading, reload } = useMyReservations();

  const [selected, setSelected] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const formatDate = (value) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

  const handleCancel = async () => {
    if (!selected) return;

    setIsCancelling(true);
    setFeedback(null);

    try {
      await cancelReservation(user?.access_token, selected.id);

      setFeedback({
        severity: "success",
        key: "myReservations.cancelSuccess",
      });
    } catch (error) {
      setFeedback({
        severity: "error",
        key: "myReservations.cancelError",
        status: error.status,
      });
    } finally {
      setIsCancelling(false);
      setSelected(null);
      reload();
    }
  };

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" fontWeight={700}>
        {t("navigation.reservations")}
      </Typography>

      {feedback && (
        <Alert severity={feedback.severity}>
          {feedback.message ?? t(feedback.key)}
          {feedback.status ? ` (${feedback.status})` : ""}
        </Alert>
      )}

      {isLoading ? (
        <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={reload}>
              {t("auth.retry")}
            </Button>
          }
        >
          {t("myReservations.loadError")}
          {error.status ? ` (${error.status})` : ""}
        </Alert>
      ) : reservations.length === 0 ? (
        <Alert severity="info">{t("myReservations.empty")}</Alert>
      ) : (
        reservations.map((reservation) => (
          <Card key={reservation.id} variant="outlined">
            <CardContent>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{
                  justifyContent: "space-between",
                  alignItems: { xs: "stretch", sm: "center" },
                }}
              >
                <Stack spacing={1}>
                  <Typography variant="h6">{reservation.title}</Typography>

                  <Typography>{reservation.resource?.name}</Typography>

                  <Typography color="text.secondary">
                    {reservation.resource?.location}
                  </Typography>

                  <Typography variant="body2">
                    {formatDate(reservation.startAt)}
                    {" – "}
                    {formatDate(reservation.endAt)}
                  </Typography>

                  {reservation.status === "REJECTED" &&
                    reservation.rejectReason && (
                      <Alert severity="error" sx={{ mt: 1 }}>
                        <strong>{t("myReservations.rejectReason")}:</strong>{" "}
                        {reservation.rejectReason}
                      </Alert>
                    )}
                </Stack>

                <Stack spacing={2}>
                  <Chip
                    color={statusColors[reservation.status] ?? "default"}
                    label={t(`myReservations.status.${reservation.status}`, {
                      defaultValue: reservation.status,
                    })}
                  />
                  <ReservationActions
                    reservation={reservation}
                    onChange={reload}
                    onFeedback={setFeedback}
                  />
                  <ReservationSeriesCancel
                    reservation={reservation}
                    onChange={reload}
                    onFeedback={setFeedback}
                  />
                  {["PENDING", "APPROVED"].includes(reservation.status) && (
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={() => setSelected(reservation)}
                    >
                      {t("myReservations.cancel")}
                    </Button>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))
      )}

      <Dialog
        open={Boolean(selected)}
        onClose={() => {
          if (!isCancelling) setSelected(null);
        }}
      >
        <DialogTitle>{t("myReservations.confirmTitle")}</DialogTitle>

        <DialogContent>
          <DialogContentText>
            {t("myReservations.confirmDescription")}
          </DialogContentText>

          <Typography sx={{ mt: 2 }} fontWeight={600}>
            {selected?.title}
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button disabled={isCancelling} onClick={() => setSelected(null)}>
            {t("myReservations.keep")}
          </Button>

          <Button
            color="error"
            variant="contained"
            disabled={isCancelling}
            onClick={handleCancel}
          >
            {t("myReservations.cancel")}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
