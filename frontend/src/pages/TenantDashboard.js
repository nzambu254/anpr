import React, { useEffect, useState, useCallback } from "react";
import {
  Box, Typography, Card, CardContent, CircularProgress,
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Chip, Button, Grid,
  TextField, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, Alert,
} from "@mui/material";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import DeleteIcon from "@mui/icons-material/Delete";
import RefreshIcon from "@mui/icons-material/Refresh";
import Navbar from "../components/common/Navbar";
import api from "../services/api";

export default function TenantDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Vehicle dialog
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({
    plate_number: "", make: "", model: "", colour: "",
  });
  const [vehicleSaving, setVehicleSaving] = useState(false);
  const [vehicleError, setVehicleError] = useState("");

  // Guest pass dialog
  const [guestOpen, setGuestOpen] = useState(false);
  const [guestForm, setGuestForm] = useState({
    guest_name: "", guest_plate: "", reason: "",
    valid_from: "", valid_until: "",
  });
  const [guestSaving, setGuestSaving] = useState(false);
  const [guestError, setGuestError] = useState("");

  const loadDashboard = useCallback(() => {
    api.get("/dashboard/")
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ── Vehicle CRUD ──────────────────────────────────────────────────
  const handleAddVehicle = async () => {
    setVehicleError("");
    if (!vehicleForm.plate_number.trim()) {
      setVehicleError("Plate number is required.");
      return;
    }
    setVehicleSaving(true);
    try {
      await api.post("/tenant/vehicles/", {
        ...vehicleForm,
        plate_number: vehicleForm.plate_number.toUpperCase().trim(),
      });
      setVehicleOpen(false);
      setVehicleForm({ plate_number: "", make: "", model: "", colour: "" });
      loadDashboard();
    } catch (err) {
      setVehicleError(
        err.response?.data?.plate_number?.[0] ||
        err.response?.data?.detail ||
        "Failed to add vehicle."
      );
    } finally {
      setVehicleSaving(false);
    }
  };

  const handleDeleteVehicle = async (id) => {
    if (!window.confirm("Remove this vehicle? It will no longer be recognized at the gate.")) return;
    try {
      await api.delete(`/tenant/vehicles/${id}/`);
      loadDashboard();
    } catch (err) {
      alert("Failed to delete vehicle.");
    }
  };

  // ── Guest Pass CRUD ───────────────────────────────────────────────
  const openGuestDialog = () => {
    // Default: valid from now to 24 hours later
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    setGuestForm({
      guest_name: "",
      guest_plate: "",
      reason: "",
      valid_from: now.toISOString().slice(0, 16),
      valid_until: tomorrow.toISOString().slice(0, 16),
    });
    setGuestError("");
    setGuestOpen(true);
  };

  const handleAddGuest = async () => {
    setGuestError("");
    if (!guestForm.guest_name.trim() || !guestForm.guest_plate.trim()) {
      setGuestError("Guest name and plate number are required.");
      return;
    }
    if (!guestForm.valid_from || !guestForm.valid_until) {
      setGuestError("Valid from and until dates are required.");
      return;
    }
    setGuestSaving(true);
    try {
      await api.post("/tenant/guests/", {
        ...guestForm,
        guest_plate: guestForm.guest_plate.toUpperCase().trim(),
        valid_from: new Date(guestForm.valid_from).toISOString(),
        valid_until: new Date(guestForm.valid_until).toISOString(),
      });
      setGuestOpen(false);
      loadDashboard();
    } catch (err) {
      setGuestError(err.response?.data?.detail || "Failed to create guest pass.");
    } finally {
      setGuestSaving(false);
    }
  };

  const handleDeleteGuest = async (id) => {
    if (!window.confirm("Delete this guest pass?")) return;
    try {
      await api.delete(`/tenant/guests/${id}/`);
      loadDashboard();
    } catch (err) {
      alert("Failed to delete guest pass.");
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );
  }

  const vehicles = data?.my_vehicles ?? [];
  const guests = data?.my_guests ?? [];
  const events = data?.my_events ?? [];

  return (
    <>
      <Navbar />
      <Box sx={{ p: 3, maxWidth: 1200, mx: "auto" }}>
        <Typography variant="h5" gutterBottom>Tenant Dashboard</Typography>

        <Grid container spacing={3}>
          {/* ── MY VEHICLES ─────────────────────────────────── */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: "100%" }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">My Vehicles ({vehicles.length})</Typography>
                  <Button
                    size="small" variant="contained"
                    startIcon={<DirectionsCarIcon />}
                    onClick={() => { setVehicleError(""); setVehicleOpen(true); }}
                  >
                    Add Vehicle
                  </Button>
                </Box>

                {vehicles.length === 0 ? (
                  <Alert severity="info">
                    No vehicles registered. Add a vehicle so it gets automatically approved at the gate.
                  </Alert>
                ) : (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Plate</TableCell>
                          <TableCell>Vehicle</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {vehicles.map((v) => (
                          <TableRow key={v.id}>
                            <TableCell><strong>{v.plate_number}</strong></TableCell>
                            <TableCell>
                              {[v.colour, v.make, v.model].filter(Boolean).join(" ") || "–"}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={v.is_active ? "Active" : "Inactive"}
                                size="small"
                                color={v.is_active ? "success" : "default"}
                              />
                            </TableCell>
                            <TableCell>
                              <IconButton
                                size="small" color="error"
                                onClick={() => handleDeleteVehicle(v.id)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* ── GUEST PASSES ────────────────────────────────── */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: "100%" }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">Guest Passes ({guests.length})</Typography>
                  <Button
                    size="small" variant="contained"
                    startIcon={<PersonAddIcon />}
                    onClick={openGuestDialog}
                  >
                    Invite Guest
                  </Button>
                </Box>

                {guests.length === 0 ? (
                  <Alert severity="info">
                    No guest passes. Create one to let a visitor through the gate.
                  </Alert>
                ) : (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Guest</TableCell>
                          <TableCell>Plate</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Valid Until</TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {guests.map((g) => {
                          const isExpired = new Date(g.valid_until) < new Date();
                          return (
                            <TableRow key={g.id} sx={{ opacity: isExpired ? 0.5 : 1 }}>
                              <TableCell>{g.guest_name}</TableCell>
                              <TableCell><strong>{g.guest_plate}</strong></TableCell>
                              <TableCell>
                                <Chip
                                  label={isExpired ? "expired" : g.status}
                                  size="small"
                                  color={isExpired ? "default" : g.status === "approved" ? "success" : "warning"}
                                />
                              </TableCell>
                              <TableCell>{new Date(g.valid_until).toLocaleString()}</TableCell>
                              <TableCell>
                                <IconButton size="small" color="error" onClick={() => handleDeleteGuest(g.id)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* ── MY GATE HISTORY ─────────────────────────────── */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                  <Typography variant="h6">My Gate Activity</Typography>
                  <IconButton size="small" onClick={loadDashboard}><RefreshIcon /></IconButton>
                </Box>
                {events.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No gate events for your vehicles yet.
                  </Typography>
                ) : (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Plate</TableCell>
                          <TableCell>Action</TableCell>
                          <TableCell>Result</TableCell>
                          <TableCell>Time</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {events.map((ev) => (
                          <TableRow key={ev.id}>
                            <TableCell><strong>{ev.plate_number}</strong></TableCell>
                            <TableCell>{ev.action}</TableCell>
                            <TableCell>
                              <Chip label={ev.result} size="small"
                                color={ev.result === "approved" ? "success" : "error"} />
                            </TableCell>
                            <TableCell>{new Date(ev.timestamp).toLocaleString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* ── ADD VEHICLE DIALOG ──────────────────────────────── */}
      <Dialog open={vehicleOpen} onClose={() => setVehicleOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Vehicle</DialogTitle>
        <DialogContent>
          {vehicleError && <Alert severity="error" sx={{ mb: 2 }}>{vehicleError}</Alert>}
          <TextField
            label="Plate Number *"
            fullWidth margin="dense"
            value={vehicleForm.plate_number}
            onChange={(e) => setVehicleForm({ ...vehicleForm, plate_number: e.target.value.toUpperCase() })}
            placeholder="e.g. KBA 123A"
          />
          <TextField
            label="Make" fullWidth margin="dense"
            value={vehicleForm.make}
            onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })}
            placeholder="e.g. Toyota"
          />
          <TextField
            label="Model" fullWidth margin="dense"
            value={vehicleForm.model}
            onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
            placeholder="e.g. Corolla"
          />
          <TextField
            label="Colour" fullWidth margin="dense"
            value={vehicleForm.colour}
            onChange={(e) => setVehicleForm({ ...vehicleForm, colour: e.target.value })}
            placeholder="e.g. White"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVehicleOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAddVehicle} disabled={vehicleSaving}>
            {vehicleSaving ? <CircularProgress size={20} /> : "Add Vehicle"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── CREATE GUEST PASS DIALOG ─────────────────────────── */}
      <Dialog open={guestOpen} onClose={() => setGuestOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Guest Pass</DialogTitle>
        <DialogContent>
          {guestError && <Alert severity="error" sx={{ mb: 2 }}>{guestError}</Alert>}
          <TextField
            label="Guest Name *" fullWidth margin="dense"
            value={guestForm.guest_name}
            onChange={(e) => setGuestForm({ ...guestForm, guest_name: e.target.value })}
            placeholder="e.g. John Doe"
          />
          <TextField
            label="Guest Plate Number *" fullWidth margin="dense"
            value={guestForm.guest_plate}
            onChange={(e) => setGuestForm({ ...guestForm, guest_plate: e.target.value.toUpperCase() })}
            placeholder="e.g. KCB 456B"
          />
          <TextField
            label="Reason for Visit" fullWidth margin="dense"
            value={guestForm.reason}
            onChange={(e) => setGuestForm({ ...guestForm, reason: e.target.value })}
            placeholder="e.g. Dinner party"
          />
          <TextField
            label="Valid From" type="datetime-local" fullWidth margin="dense"
            value={guestForm.valid_from}
            onChange={(e) => setGuestForm({ ...guestForm, valid_from: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="Valid Until" type="datetime-local" fullWidth margin="dense"
            value={guestForm.valid_until}
            onChange={(e) => setGuestForm({ ...guestForm, valid_until: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGuestOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAddGuest} disabled={guestSaving}>
            {guestSaving ? <CircularProgress size={20} /> : "Create Pass"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
