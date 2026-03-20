import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box, Card, CardContent, TextField, Button,
  Typography, Alert, CircularProgress, InputAdornment, IconButton,
} from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";
import anprBg from "../assets/anpr.jpg";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(username, password);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Invalid credentials. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      minHeight="100vh"
      sx={{ position: "relative", overflow: "hidden" }}
    >

      {/* Background image — fades in */}
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          backgroundImage: `url(${anprBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0,
          animation: "fadeInBg 3s ease forwards",
          "@keyframes fadeInBg": {
            from: { opacity: 0 },
            to:   { opacity: 0.65 },
          },
        }}
      />

      {/* Soft dark tint overlay */}
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          background:
            "linear-gradient(160deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.20) 50%, rgba(0,0,0,0.35) 100%)",
        }}
      />

      {/* Login card */}
      <Card
        sx={{
          maxWidth: 420,
          width: "100%",
          mx: 2,
          position: "relative",
          zIndex: 2,
          background: "rgba(10, 12, 16, 0.82)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
          borderRadius: 2,
        }}
      >
        <CardContent sx={{ p: 4 }}>
          <Typography
            variant="h5"
            gutterBottom
            align="center"
            sx={{ color: "#fff", fontWeight: 700, letterSpacing: "0.05em" }}
          >
            Riverside Estate
          </Typography>
          <Typography
            variant="body2"
            align="center"
            mb={3}
            sx={{ color: "rgba(255,255,255,0.55)", letterSpacing: "0.08em", fontSize: "0.72rem" }}
          >
            ANPR ACCESS CONTROL SYSTEM
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} autoComplete="on">
            <TextField
              label="Username"
              fullWidth
              margin="normal"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              autoComplete="username"
              inputProps={{ "data-lpignore": "false" }}
              sx={fieldStyle}
            />
            <TextField
              label="Password"
              type={showPassword ? "text" : "password"}
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              inputProps={{ "data-lpignore": "false" }}
              sx={fieldStyle}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label="toggle password visibility"
                      sx={{ color: "rgba(255,255,255,0.5)" }}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              sx={{
                mt: 2,
                py: 1.3,
                background: "linear-gradient(90deg, #1a3a1a 0%, #2e5c2e 100%)",
                letterSpacing: "0.08em",
                fontWeight: 700,
                fontSize: "0.9rem",
                "&:hover": {
                  background: "linear-gradient(90deg, #2e5c2e 0%, #3d7a3d 100%)",
                },
              }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} sx={{ color: "#fff" }} /> : "SIGN IN"}
            </Button>
          </form>

          <Typography
            variant="caption"
            display="block"
            align="center"
            mt={3}
            sx={{ color: "rgba(255,255,255,0.25)", letterSpacing: "0.1em", fontSize: "0.62rem" }}
          >
            AUTHORISED PERSONNEL ONLY — ALL ACCESS IS LOGGED
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}

// Shared MUI TextField dark styling — includes autofill fix
const fieldStyle = {
  "& label": { color: "rgba(255,255,255,0.50)" },
  "& label.Mui-focused": { color: "rgba(255,255,255,0.85)" },
  // Fix label overlap when autofilled
  "& label.MuiFormLabel-filled": { color: "rgba(255,255,255,0.85)" },
  "& .MuiOutlinedInput-root": {
    color: "#fff",
    "& fieldset": { borderColor: "rgba(255,255,255,0.18)" },
    "&:hover fieldset": { borderColor: "rgba(255,255,255,0.40)" },
    "&.Mui-focused fieldset": { borderColor: "rgba(255,255,255,0.65)" },
  },
  // ── KEY FIX: override browser autofill white background ──
  "& input:-webkit-autofill": {
    WebkitBoxShadow: "0 0 0 100px rgba(10, 12, 16, 0.95) inset",
    WebkitTextFillColor: "#ffffff",
    caretColor: "#ffffff",
    borderRadius: "4px",
  },
  "& input:-webkit-autofill:focus": {
    WebkitBoxShadow: "0 0 0 100px rgba(10, 12, 16, 0.95) inset",
    WebkitTextFillColor: "#ffffff",
  },
  "& input:-webkit-autofill:hover": {
    WebkitBoxShadow: "0 0 0 100px rgba(10, 12, 16, 0.95) inset",
    WebkitTextFillColor: "#ffffff",
  },
};