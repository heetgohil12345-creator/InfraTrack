import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { createAndSendOtp, verifyAndConsumeOtp } from './otpService.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Global rate limiter across OTP API
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests from this IP. Please try again later.' },
});

// Strict limiter on OTP generation/sending (3 sends per 15 min per IP)
const sendOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many OTP send requests. Please wait 15 minutes before trying again.' },
});

// Strict limiter on OTP verification attempts (10 per 15 min per IP)
const verifyOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many OTP verification attempts. Please try again later.' },
});

app.use(globalLimiter);

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'infratrack-otp-api', timestamp: new Date().toISOString() });
});

app.post('/api/otp/send', sendOtpLimiter, async (req, res) => {
  try {
    const { email, phone, purpose } = req.body || {};
    const result = await createAndSendOtp({ email, phone, purpose });
    return res.status(result.status || (result.ok ? 200 : 400)).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Internal OTP send error.' });
  }
});

app.post('/api/otp/verify', verifyOtpLimiter, async (req, res) => {
  try {
    const { email, otp, purpose, newPassword } = req.body || {};
    const result = await verifyAndConsumeOtp({ email, otp, purpose, newPassword });
    return res.status(result.status || (result.ok ? 200 : 400)).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Internal OTP verify error.' });
  }
});

app.listen(PORT, () => {
  console.log(`INFRATRACK OTP Server running on http://localhost:${PORT}`);
});
