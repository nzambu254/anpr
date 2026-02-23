import React, { useEffect, useState, useCallback } from "react";
import {
  Box, Typography, Card, CardContent, CircularProgress,
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Chip, Button, Grid,
  TextField, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, Alert, MenuItem, Tabs, Tab,
} from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import SecurityIcon from "@mui/icons-material/Security";
import EventNoteIcon from "@mui/icons-material/EventNote";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import RefreshIcon from "@mui/icons-material/Refresh";
import Navbar from "../components/common/Navbar";
import api from "../services/api";

function StatCard({ title, value, icon, colour }) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="body2" color="text.secondary">{title}</Typography>
            <Typography variant="h4">{value}</Typography>
          </Box>
          <Box sx={{ color: colour, opacity: 0.7, fontSize: 48 }}>{icon}</Box>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);

  // Users list
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // User dialog
  const [userOpen, setUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    username: "", email: "", password: "", role: "tenant",
    phone: "", house_number: "",
  });
  const [userSaving, setUserSaving] = useState(false);
  const [userError, setUserError] = useState("");

  // Events, vehicles, guests
  const [events, setEvents] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [guests, setGuests] = useState([]);

  const loadDashboard = useCallback(() => {
    api.get("/dashboard/")
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const loadUsers = useCallback(() => {
    setUsersLoading(true);
    api.get("/admin/users/")
      .then((res) => setUsers(res.data.results || res.data))
      .catch(console.error)
      .finally(() => setUsersLoading(false));
  }, []);

  const loadEvents = useCallback(() => {
    api.get("/admin/events/")
      .then((res) => setEvents(res.data.results || res.data))
      .catch(console.error);
  }, []);

  const loadVehicles = useCallback(() => {
    api.get("/admin/vehicles/")
      .then((res) => setVehicles(res.data.results || res.data))
      .catch(console.error);
  }, []);

  const loadGuests = useCallback(() => {
    api.get("/admin/guests/")
      .then((res) => setGuests(res.data.results || res.data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadDashboard();
    loadUsers();
  }, [loadDashboard, loadUsers]);

  useEffect(() => {
    if (activeTab === 1) loadEvents();
    if (activeTab === 2) loadVehicles();
    if (activeTab === 3) loadGuests();
  }, [activeTab, loadEvents, loadVehicles, loadGuests]);

  // ── User CRUD ─────────────────────────────────────────────────────
  const openCreateUser = () => {
    setEditingUser(null);
    setUserForm({ username: "", email: "", password: "", role: "tenant", phone: "", house_number: "" });
    setUserError("");
    setUserOpen(true);
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      username: u.username, email: u.email || "", password: "",
      role: u.role, phone: u.phone || "", house_number: u.house_number || "",
    });
    setUserError("");
    setUserOpen(true);
  };

  const handleSaveUser = async () => {
    setUserError("");
    if (!userForm.username.trim()) { setUserError("Username is required."); return; }
    if (!editingUser && !userForm.password) { setUserError("Password is required for new users."); return; }

    setUserSaving(true);
    try {
      const payload = { ...userForm };
      if (!payload.password) delete payload.password; // don't send empty password on edit

      if (editingUser) {
        await api.put(`/admin/users/${editingUser.id}/`, payload);
      } else {
        await api.post("/admin/users/", payload);
      }
      setUserOpen(false);
      loadUsers();
      loadDashboard();
    } catch (err) {
      const errData = err.response?.data;
      if (errData) {
        const messages = Object.entries(errData).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`);
        setUserError(messages.join(" | "));
      } else {
        setUserError("Failed to save user.");
      }
    } finally {
      setUserSaving(false);
    }
  };

  const handleDeleteUser = async (id, username) => {
    if (!window.confirm(`Delete user "${username}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/users/${id}/`);
      loadUsers();
      loadDashboard();
    } catch {
      alert("Failed to delete user.");
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );
  }

  const roleColor = { admin: "error", security: "warning", tenant: "success" };

  return (
    <>
      <Navbar />
      <Box sx={{ p: 3, maxWidth: 1200, mx: "auto" }}>
        <Typography variant="h5" gutterBottom>Admin Dashboard</Typography>

        {/* Stats */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard title="Total Tenants" value={data?.total_tenants ?? "–"}
              icon={<PeopleIcon fontSize="inherit" />} colour="#1976d2" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard title="Security Guards" value={data?.total_guards ?? "–"}
              icon={<SecurityIcon fontSize="inherit" />} colour="#ed6c02" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard title="Vehicles" value={data?.total_vehicles ?? "–"}
              icon={<DirectionsCarIcon fontSize="inherit" />} colour="#2e7d32" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard title="Events Today" value={data?.total_events_today ?? "–"}
              icon={<EventNoteIcon fontSize="inherit" />} colour="#9c27b0" />
          </Grid>
        </Grid>

        {/* Tabs */}
        <Card>
          <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Tab label={`Users (${users.length})`} />
            <Tab label="Gate Events" />
            <Tab label="Vehicles" />
            <Tab label="Guest Passes" />
          </Tabs>

          <CardContent>
            {/* ── TAB 0: USERS ─────────────────────────────── */}
            {activeTab === 0 && (
              <>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">User Management</Typography>
                  <Box>
                    <IconButton size="small" onClick={loadUsers} sx={{ mr: 1 }}><RefreshIcon /></IconButton>
                    <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={openCreateUser}>
                      Add User
                    </Button>
                  </Box>
                </Box>

                {usersLoading ? <CircularProgress /> : (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Username</TableCell>
                          <TableCell>Email</TableCell>
                          <TableCell>Role</TableCell>
                          <TableCell>House</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {users.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell><strong>{u.username}</strong></TableCell>
                            <TableCell>{u.email || "–"}</TableCell>
                            <TableCell>
                              <Chip label={u.role} size="small" color={roleColor[u.role] || "default"} />
                            </TableCell>
                            <TableCell>{u.house_number || "–"}</TableCell>
                            <TableCell>
                              <Chip label={u.is_active ? "Active" : "Disabled"} size="small"
                                color={u.is_active ? "success" : "default"} variant="outlined" />
                            </TableCell>
                            <TableCell>
                              <IconButton size="small" onClick={() => openEditUser(u)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                              <IconButton size="small" color="error" onClick={() => handleDeleteUser(u.id, u.username)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </>
            )}

            {/* ── TAB 1: EVENTS ────────────────────────────── */}
            {activeTab === 1 && (
              <>
                <Box display="flex" justifyContent="space-between" mb={2}>
                  <Typography variant="h6">Gate Event Log</Typography>
                  <IconButton size="small" onClick={loadEvents}><RefreshIcon /></IconButton>
                </Box>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Plate</TableCell>
                        <TableCell>Result</TableCell>
                        <TableCell>Guard</TableCell>
                        <TableCell>Notes</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {events.length === 0 ? (
                        <TableRow><TableCell colSpan={5} align="center">No events</TableCell></TableRow>
                      ) : events.map((ev) => (
                        <TableRow key={ev.id}>
                          <TableCell><strong>{ev.plate_number}</strong></TableCell>
                          <TableCell>
                            <Chip label={ev.result} size="small"
                              color={ev.result === "approved" ? "success" : ev.result === "denied" ? "error" : "warning"} />
                          </TableCell>
                          <TableCell>{ev.guard_username || "–"}</TableCell>
                          <TableCell sx={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {ev.notes || "–"}
                          </TableCell>
                          <TableCell>{new Date(ev.timestamp).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}

            {/* ── TAB 2: VEHICLES ──────────────────────────── */}
            {activeTab === 2 && (
              <>
                <Box display="flex" justifyContent="space-between" mb={2}>
                  <Typography variant="h6">All Registered Vehicles</Typography>
                  <IconButton size="small" onClick={loadVehicles}><RefreshIcon /></IconButton>
                </Box>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Plate</TableCell>
                        <TableCell>Owner</TableCell>
                        <TableCell>House</TableCell>
                        <TableCell>Vehicle</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {vehicles.length === 0 ? (
                        <TableRow><TableCell colSpan={5} align="center">No vehicles</TableCell></TableRow>
                      ) : vehicles.map((v) => (
                        <TableRow key={v.id}>
                          <TableCell><strong>{v.plate_number}</strong></TableCell>
                          <TableCell>{v.owner_username}</TableCell>
                          <TableCell>{v.owner_house || "–"}</TableCell>
                          <TableCell>{[v.colour, v.make, v.model].filter(Boolean).join(" ") || "–"}</TableCell>
                          <TableCell>
                            <Chip label={v.is_active ? "Active" : "Inactive"} size="small"
                              color={v.is_active ? "success" : "default"} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}

            {/* ── TAB 3: GUEST PASSES ──────────────────────── */}
            {activeTab === 3 && (
              <>
                <Box display="flex" justifyContent="space-between" mb={2}>
                  <Typography variant="h6">All Guest Passes</Typography>
                  <IconButton size="small" onClick={loadGuests}><RefreshIcon /></IconButton>
                </Box>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Guest</TableCell>
                        <TableCell>Plate</TableCell>
                        <TableCell>Tenant</TableCell>
                        <TableCell>House</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Valid Until</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {guests.length === 0 ? (
                        <TableRow><TableCell colSpan={6} align="center">No guest passes</TableCell></TableRow>
                      ) : guests.map((g) => (
                        <TableRow key={g.id}>
                          <TableCell>{g.guest_name}</TableCell>
                          <TableCell><strong>{g.guest_plate}</strong></TableCell>
                          <TableCell>{g.tenant_username}</TableCell>
                          <TableCell>{g.tenant_house || "–"}</TableCell>
                          <TableCell>
                            <Chip label={g.status} size="small"
                              color={g.status === "approved" ? "success" : g.status === "denied" ? "error" : "warning"} />
                          </TableCell>
                          <TableCell>{new Date(g.valid_until).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* ── USER CREATE/EDIT DIALOG ────────────────────────── */}
      <Dialog open={userOpen} onClose={() => setUserOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingUser ? "Edit User" : "Create User"}</DialogTitle>
        <DialogContent>
          {userError && <Alert severity="error" sx={{ mb: 2 }}>{userError}</Alert>}
          <TextField
            label="Username *" fullWidth margin="dense"
            value={userForm.username}
            onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
            disabled={!!editingUser}
          />
          <TextField
            label="Email" fullWidth margin="dense"
            value={userForm.email}
            onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
          />
          <TextField
            label={editingUser ? "New Password (leave blank to keep)" : "Password *"}
            type="password" fullWidth margin="dense"
            value={userForm.password}
            onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
          />
          <TextField
            label="Role" select fullWidth margin="dense"
            value={userForm.role}
            onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
          >
            <MenuItem value="admin">Admin</MenuItem>
            <MenuItem value="security">Security Guard</MenuItem>
            <MenuItem value="tenant">Tenant</MenuItem>
          </TextField>
          <TextField
            label="Phone" fullWidth margin="dense"
            value={userForm.phone}
            onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
          />
          <TextField
            label="House Number" fullWidth margin="dense"
            value={userForm.house_number}
            onChange={(e) => setUserForm({ ...userForm, house_number: e.target.value })}
            placeholder="e.g. A12"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveUser} disabled={userSaving}>
            {userSaving ? <CircularProgress size={20} /> : (editingUser ? "Update" : "Create")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
