import crypto from 'crypto';
import nodemailer from 'nodemailer';
import twilio from 'twilio';
import { createClient } from '@supabase/supabase-js';

const OTP_TTL_MS = 5 * 60 * 1000; // Strictly 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds between sends per email
const MAX_VERIFY_ATTEMPTS = 5;

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend environment.');
  }
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(otp), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyOtpHash(otp, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  const derivedHex = crypto.scryptSync(String(otp), salt, 64).toString('hex');
  const bufA = Buffer.from(originalHex, 'hex');
  const bufB = Buffer.from(derivedHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizePhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  if (raw.startsWith('+')) return raw.replace(/[^\d+]/g, '');
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`; // Default India country code for 10-digit numbers
  return digits ? `+${digits}` : '';
}

async function sendEmailOtp({ to, otp, purpose }) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    return { ok: false, skipped: true, error: 'GMAIL_USER or GMAIL_APP_PASSWORD not configured.' };
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });

  const label = purpose === 'password_reset' ? 'Password Reset' : 'Verification';
  await transporter.sendMail({
    from: `"INFRATRACK Security" <${user}>`,
    to,
    subject: `INFRATRACK ${label} OTP: ${otp}`,
    text: `Your INFRATRACK ${label} code is ${otp}. This code expires in 5 minutes. Do not share it with anyone.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
        <h2 style="margin: 0 0 8px; color: #60a5fa;">INFRATRACK ${label}</h2>
        <p style="font-size: 14px; color: #cbd5e1;">Use the one-time verification code below. It expires strictly in <strong>5 minutes</strong>.</p>
        <div style="margin: 20px 0; padding: 14px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 8px; background: #1e293b; border: 1px solid #3b82f6; border-radius: 8px; color: #ffffff;">
          ${otp}
        </div>
        <p style="font-size: 12px; color: #94a3b8;">If you did not request this code, please ignore this email or contact your Administrator.</p>
      </div>
    `,
  });

  return { ok: true };
}

async function sendSmsOtp({ to, otp, purpose }) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;
  if (!to) {
    return { ok: false, skipped: true, error: 'No phone number provided for SMS dispatch.' };
  }
  if (!sid || !token || !from) {
    return { ok: false, skipped: true, error: 'Twilio credentials not configured.' };
  }

  const client = twilio(sid, token);
  const label = purpose === 'password_reset' ? 'password reset' : 'verification';
  await client.messages.create({
    from,
    to,
    body: `INFRATRACK ${label} OTP: ${otp}. Valid for 5 minutes. Do not share this code.`,
  });

  return { ok: true };
}

export async function createAndSendOtp({ email, phone = '', purpose = 'password_reset' }) {
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhone(phone);
  const cleanPurpose = String(purpose || 'password_reset').trim().toLowerCase();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, status: 400, error: 'A valid email address is required.' };
  }

  const supabase = getSupabaseAdmin();

  // Enforce per-email 60-second cooldown in database
  const { data: recentRows } = await supabase
    .from('otp_verifications')
    .select('id, created_at')
    .eq('email', cleanEmail)
    .eq('purpose', cleanPurpose)
    .order('created_at', { ascending: false })
    .limit(1);

  if (recentRows?.length) {
    const elapsedMs = Date.now() - new Date(recentRows[0].created_at).getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      return {
        ok: false,
        status: 429,
        retryAfterSec: waitSec,
        error: `Please wait ${waitSec} seconds before requesting another OTP.`,
      };
    }
  }

  // Invalidate any previous active OTPs for this email & purpose
  await supabase
    .from('otp_verifications')
    .update({ invalidated: true })
    .eq('email', cleanEmail)
    .eq('purpose', cleanPurpose)
    .eq('invalidated', false)
    .is('used_at', null);

  // Generate & hash new OTP with strict 5-minute TTL
  const otp = generateSixDigitOtp();
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  const { data: inserted, error: insertErr } = await supabase
    .from('otp_verifications')
    .insert({
      email: cleanEmail,
      phone: cleanPhone,
      purpose: cleanPurpose,
      otp_hash: otpHash,
      attempts: 0,
      max_attempts: MAX_VERIFY_ATTEMPTS,
      expires_at: expiresAt,
      invalidated: false,
    })
    .select('id, expires_at')
    .single();

  if (insertErr) {
    return { ok: false, status: 500, error: insertErr.message || 'Failed to store OTP record.' };
  }

  // Dispatch to both Nodemailer (Gmail) and Twilio (SMS) concurrently
  const [emailResult, smsResult] = await Promise.all([
    sendEmailOtp({ to: cleanEmail, otp, purpose: cleanPurpose }).catch(err => ({ ok: false, error: err.message })),
    sendSmsOtp({ to: cleanPhone, otp, purpose: cleanPurpose }).catch(err => ({ ok: false, error: err.message })),
  ]);

  if (!emailResult.ok && !smsResult.ok) {
    await supabase.from('otp_verifications').update({ invalidated: true }).eq('id', inserted.id);
    return {
      ok: false,
      status: 502,
      error: 'Could not dispatch OTP via Gmail or SMS. Check Nodemailer & Twilio environment settings.',
      channels: { email: emailResult, sms: smsResult },
    };
  }

  return {
    ok: true,
    status: 200,
    expiresAt: inserted.expires_at,
    expiresInSeconds: 300,
    channels: { email: emailResult, sms: smsResult },
    message: 'OTP dispatched successfully. Valid for 5 minutes.',
  };
}

export async function verifyAndConsumeOtp({ email, otp, purpose = 'password_reset', newPassword }) {
  const cleanEmail = normalizeEmail(email);
  const cleanOtp = String(otp || '').trim();
  const cleanPurpose = String(purpose || 'password_reset').trim().toLowerCase();

  if (!cleanEmail || !/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, status: 400, error: 'Valid email and 6-digit OTP code are required.' };
  }

  const supabase = getSupabaseAdmin();

  const { data: record, error: fetchErr } = await supabase
    .from('otp_verifications')
    .select('*')
    .eq('email', cleanEmail)
    .eq('purpose', cleanPurpose)
    .eq('invalidated', false)
    .is('used_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    return { ok: false, status: 500, error: fetchErr.message || 'Database error verifying OTP.' };
  }
  if (!record) {
    return { ok: false, status: 400, error: 'No active OTP found. Please request a new code.' };
  }

  // Check expiration & invalidate immediately
  if (new Date(record.expires_at).getTime() < Date.now()) {
    await supabase.from('otp_verifications').update({ invalidated: true }).eq('id', record.id);
    return { ok: false, status: 410, error: 'OTP has expired. Please request a new code.' };
  }

  // Check brute-force attempt limit & invalidate immediately
  if (record.attempts >= record.max_attempts) {
    await supabase.from('otp_verifications').update({ invalidated: true }).eq('id', record.id);
    return { ok: false, status: 429, error: 'Maximum verification attempts exceeded. Request a new OTP.' };
  }

  const isMatch = verifyOtpHash(cleanOtp, record.otp_hash);
  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    const lockOut = nextAttempts >= record.max_attempts;
    await supabase
      .from('otp_verifications')
      .update({ attempts: nextAttempts, invalidated: lockOut })
      .eq('id', record.id);
    return {
      ok: false,
      status: 401,
      error: lockOut
        ? 'Invalid OTP. Maximum attempts reached; code invalidated.'
        : `Invalid OTP code. ${record.max_attempts - nextAttempts} attempt(s) remaining.`,
    };
  }

  // Invalidate immediately upon successful verification (single-use guarantee)
  await supabase
    .from('otp_verifications')
    .update({ used_at: new Date().toISOString(), invalidated: true })
    .eq('id', record.id);

  // Optional: complete password reset directly via Supabase Admin API if requested
  if (cleanPurpose === 'password_reset' && newPassword) {
    if (String(newPassword).length < 6) {
      return { ok: false, status: 400, error: 'New password must be at least 6 characters.' };
    }
    const { data: userList, error: listErr } = await supabase.auth.admin.listUsers();
    if (!listErr && userList?.users) {
      const target = userList.users.find(u => normalizeEmail(u.email) === cleanEmail);
      if (target) {
        const { error: updErr } = await supabase.auth.admin.updateUserById(target.id, {
          password: String(newPassword),
        });
        if (updErr) {
          return { ok: false, status: 500, error: updErr.message || 'OTP verified, but password update failed.' };
        }
      }
    }
  }

  return {
    ok: true,
    status: 200,
    verified: true,
    message: cleanPurpose === 'password_reset' && newPassword
      ? 'OTP verified and password updated successfully.'
      : 'OTP verified successfully.',
  };
}
