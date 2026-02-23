import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Box, Typography, Card, CardContent, CircularProgress,
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Chip, Button, Grid,
  TextField, Alert, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, Divider, Tab, Tabs,
} from "@mui/material";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import HelpIcon from "@mui/icons-material/Help";
import RefreshIcon from "@mui/icons-material/Refresh";
import Navbar from "../components/common/Navbar";
import api from "../services/api";

export default function SecurityDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Scan state
  const [scanTab, setScanTab] = useState(0); // 0=camera, 1=upload, 2=manual
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [manualPlate, setManualPlate] = useState("");

  // Camera state
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const streamRef = useRef(null);

  // Upload state
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const loadDashboard = useCallback(() => {
    api.get("/dashboard/")
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // ── Camera Functions ──────────────────────────────────────────────
  const startCamera = async () => {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 1280, height: 720 },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError("Could not access camera. Check permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (blob) {
        scanWithImage(blob, "capture.jpg");
        setPreviewUrl(URL.createObjectURL(blob));
        stopCamera();
      }
    }, "image/jpeg", 0.9);
  };

  // ── Scan Functions ────────────────────────────────────────────────
  const scanWithImage = async (blob, filename) => {
    setScanning(true);
    setScanResult(null);
    const formData = new FormData();
    formData.append("image", blob, filename);

    try {
      const res = await api.post("/security/scan/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setScanResult(res.data);
      loadDashboard(); // refresh event log
    } catch (err) {
      setScanResult({
        message: err.response?.data?.error || "Scan failed. Try again.",
        match: { status: "error" },
      });
    } finally {
      setScanning(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    scanWithImage(file, file.name);
  };

  const handleManualScan = async () => {
    if (!manualPlate.trim()) return;
    setScanning(true);
    setScanResult(null);

    try {
      const res = await api.post("/security/scan/", { plate_number: manualPlate.trim() });
      setScanResult(res.data);
      setManualPlate("");
      loadDashboard();
    } catch (err) {
      setScanResult({
        message: err.response?.data?.error || "Scan failed.",
        match: { status: "error" },
      });
    } finally {
      setScanning(false);
    }
  };

  const getStatusColor = (s) => {
    if (s === "approved" || s === "guest") return "success";
    if (s === "denied" || s === "unknown") return "error";
    return "warning";
  };

  const getStatusIcon = (s) => {
    if (s === "approved" || s === "guest") return <CheckCircleIcon sx={{ fontSize: 60, color: "green" }} />;
    if (s === "unknown") return <CancelIcon sx={{ fontSize: 60, color: "red" }} />;
    return <HelpIcon sx={{ fontSize: 60, color: "orange" }} />;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );
  }

  const events = data?.recent_events ?? [];
  const pendingGuests = data?.pending_guests ?? [];

  return (
    <>
      <Navbar />
      <Box sx={{ p: 3, maxWidth: 1200, mx: "auto" }}>
        <Typography variant="h5" gutterBottom>Security Dashboard</Typography>

        {/* Stats bar */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={4}>
            <Card><CardContent sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4">{data?.events_today ?? 0}</Typography>
              <Typography variant="body2" color="text.secondary">Events Today</Typography>
            </CardContent></Card>
          </Grid>
          <Grid item xs={4}>
            <Card><CardContent sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4" color="success.main">{data?.approved_today ?? 0}</Typography>
              <Typography variant="body2" color="text.secondary">Approved</Typography>
            </CardContent></Card>
          </Grid>
          <Grid item xs={4}>
            <Card><CardContent sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4" color="error.main">{data?.denied_today ?? 0}</Typography>
              <Typography variant="body2" color="text.secondary">Denied</Typography>
            </CardContent></Card>
          </Grid>
        </Grid>

        {/* ── SCAN SECTION ──────────────────────────────────────── */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Scan Number Plate</Typography>

            <Tabs value={scanTab} onChange={(e, v) => { setScanTab(v); setScanResult(null); setPreviewUrl(null); }}>
              <Tab icon={<CameraAltIcon />} label="Camera" />
              <Tab icon={<UploadFileIcon />} label="Upload Image" />
              <Tab icon={<KeyboardIcon />} label="Manual Entry" />
            </Tabs>

            <Box sx={{ mt: 2, minHeight: 200 }}>
              {/* Tab 0: Camera */}
              {scanTab === 0 && (
                <Box textAlign="center">
                  {cameraError && <Alert severity="error" sx={{ mb: 2 }}>{cameraError}</Alert>}

                  <Box sx={{
                    position: "relative", width: "100%", maxWidth: 640,
                    mx: "auto", bgcolor: "#000", borderRadius: 1, overflow: "hidden",
                    minHeight: cameraActive ? "auto" : 300,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {!cameraActive && (
                      <Typography color="#666" variant="body1">Camera preview</Typography>
                    )}
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ width: "100%", display: cameraActive ? "block" : "none" }}
                    />
                  </Box>
                  <canvas ref={canvasRef} style={{ display: "none" }} />

                  <Box sx={{ mt: 2, display: "flex", gap: 2, justifyContent: "center" }}>
                    {!cameraActive ? (
                      <Button variant="contained" onClick={startCamera} startIcon={<CameraAltIcon />}>
                        Start Camera
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="contained" color="success" size="large"
                          onClick={capturePhoto} disabled={scanning}
                        >
                          {scanning ? <CircularProgress size={24} /> : "📸 Capture & Scan"}
                        </Button>
                        <Button variant="outlined" color="error" onClick={stopCamera}>
                          Stop Camera
                        </Button>
                      </>
                    )}
                  </Box>
                </Box>
              )}

              {/* Tab 1: Upload */}
              {scanTab === 1 && (
                <Box textAlign="center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleFileUpload}
                  />

                  {previewUrl && (
                    <Box sx={{ mb: 2 }}>
                      <img src={previewUrl} alt="Uploaded plate" style={{
                        maxWidth: "100%", maxHeight: 300, borderRadius: 8
                      }} />
                    </Box>
                  )}

                  <Button
                    variant="contained" size="large"
                    onClick={() => fileInputRef.current?.click()}
                    startIcon={<UploadFileIcon />}
                    disabled={scanning}
                  >
                    {scanning ? <CircularProgress size={24} /> : "Upload Plate Image"}
                  </Button>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Supports JPG, PNG. Best results with a clear, close-up photo of the plate.
                  </Typography>
                </Box>
              )}

              {/* Tab 2: Manual */}
              {scanTab === 2 && (
                <Box sx={{ maxWidth: 400, mx: "auto" }}>
                  <TextField
                    label="Enter Plate Number"
                    fullWidth
                    value={manualPlate}
                    onChange={(e) => setManualPlate(e.target.value.toUpperCase())}
                    placeholder="e.g. KBA 123A"
                    sx={{ mb: 2 }}
                    onKeyDown={(e) => e.key === "Enter" && handleManualScan()}
                  />
                  <Button
                    variant="contained" fullWidth size="large"
                    onClick={handleManualScan}
                    disabled={scanning || !manualPlate.trim()}
                  >
                    {scanning ? <CircularProgress size={24} /> : "Check Plate"}
                  </Button>
                </Box>
              )}
            </Box>

            {/* ── SCAN RESULT ───────────────────────────────────── */}
            {scanResult && (
              <Box sx={{ mt: 3 }}>
                <Divider sx={{ mb: 2 }} />

                <Box sx={{
                  p: 3, borderRadius: 2, textAlign: "center",
                  bgcolor: scanResult.match?.status === "approved" || scanResult.match?.status === "guest"
                    ? "#e8f5e9" : scanResult.match?.status === "unknown" ? "#ffebee" : "#fff3e0",
                }}>
                  {getStatusIcon(scanResult.match?.status)}

                  <Typography variant="h5" sx={{ mt: 1, fontWeight: "bold" }}>
                    {scanResult.match?.status?.toUpperCase() || "RESULT"}
                  </Typography>

                  <Typography variant="body1" sx={{ mt: 1 }}>
                    {scanResult.message}
                  </Typography>

                  {scanResult.ocr && (
                    <Box sx={{ mt: 2, p: 1, bgcolor: "rgba(0,0,0,0.05)", borderRadius: 1 }}>
                      <Typography variant="body2">
                        <strong>OCR Detected:</strong> {scanResult.ocr.plate_number || "N/A"}
                        {" | "}
                        <strong>Confidence:</strong> {scanResult.ocr.confidence}%
                        {scanResult.ocr.raw_text && (
                          <> | <strong>Raw:</strong> {scanResult.ocr.raw_text}</>
                        )}
                      </Typography>
                    </Box>
                  )}

                  {scanResult.match?.vehicle && (
                    <Box sx={{ mt: 2, textAlign: "left", maxWidth: 400, mx: "auto" }}>
                      <Typography variant="body2"><strong>Owner:</strong> {scanResult.match.vehicle.owner}</Typography>
                      <Typography variant="body2"><strong>House:</strong> {scanResult.match.vehicle.house_number}</Typography>
                      <Typography variant="body2"><strong>Vehicle:</strong> {[scanResult.match.vehicle.colour, scanResult.match.vehicle.make, scanResult.match.vehicle.model].filter(Boolean).join(" ")}</Typography>
                    </Box>
                  )}

                  {scanResult.match?.guest_pass && (
                    <Box sx={{ mt: 2, textAlign: "left", maxWidth: 400, mx: "auto" }}>
                      <Typography variant="body2"><strong>Guest:</strong> {scanResult.match.guest_pass.guest_name}</Typography>
                      <Typography variant="body2"><strong>Visiting:</strong> {scanResult.match.guest_pass.tenant} (House {scanResult.match.guest_pass.house_number})</Typography>
                      <Typography variant="body2"><strong>Valid Until:</strong> {new Date(scanResult.match.guest_pass.valid_until).toLocaleString()}</Typography>
                    </Box>
                  )}
                </Box>

                <Box textAlign="center" sx={{ mt: 2 }}>
                  <Button variant="outlined" onClick={() => { setScanResult(null); setPreviewUrl(null); }}>
                    Scan Another
                  </Button>
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* ── ACTIVE GUEST PASSES ───────────────────────────────── */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Active Guest Passes ({pendingGuests.length})
            </Typography>
            {pendingGuests.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No active guest passes.</Typography>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Guest</TableCell>
                      <TableCell>Plate</TableCell>
                      <TableCell>Tenant</TableCell>
                      <TableCell>House</TableCell>
                      <TableCell>Valid Until</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingGuests.map((g) => (
                      <TableRow key={g.id}>
                        <TableCell>{g.guest_name}</TableCell>
                        <TableCell><strong>{g.guest_plate}</strong></TableCell>
                        <TableCell>{g.tenant_username}</TableCell>
                        <TableCell>{g.tenant_house}</TableCell>
                        <TableCell>{new Date(g.valid_until).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>

        {/* ── RECENT EVENTS ─────────────────────────────────────── */}
        <Card>
          <CardContent>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="h6">Recent Gate Events</Typography>
              <IconButton onClick={loadDashboard} size="small"><RefreshIcon /></IconButton>
            </Box>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Plate</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Result</TableCell>
                    <TableCell>Notes</TableCell>
                    <TableCell>Time</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {events.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">No events yet. Scan a plate to get started.</TableCell>
                    </TableRow>
                  ) : (
                    events.map((ev) => (
                      <TableRow key={ev.id}>
                        <TableCell><strong>{ev.plate_number}</strong></TableCell>
                        <TableCell>{ev.action}</TableCell>
                        <TableCell>
                          <Chip label={ev.result} size="small" color={getStatusColor(ev.result)} />
                        </TableCell>
                        <TableCell sx={{ maxWidth: 250, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {ev.notes}
                        </TableCell>
                        <TableCell>{new Date(ev.timestamp).toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
