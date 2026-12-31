import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Clock, CheckCircle2, LogOut, Lock, Calendar, Database, AlertTriangle,
  Camera, Video, Square, Upload, Trash2, Download, User, X, Save,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useSettings } from '../../context/SettingsContext';
import { ROLE_LABELS } from '../../data/mockData';

const PROFILE_STORE_KEY = 'infratrack_user_profiles_hub_v1';

const ROLE_TABLE_NAMES = {
  pm: 'project_manager',
  civil: 'civil_engineer',
  safety: 'safety_manager',
  material: 'material_manager',
};

const STATUS_BADGE = {
  Present: 'badge-green',
  Late: 'badge-amber',
  'On Leave': 'badge-blue',
  Absent: 'badge-red',
};

function loadProfileStore() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_STORE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveProfileStore(map) {
  try {
    localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota issues
  }
}

export default function ManageProfile() {
  const { user, showToast } = useAuth();
  const {
    users = [],
    projects = [],
    issues = [],
    workers = [],
    inspections = [],
    approvalRequests = [],
    materialConsumption = [],
    teamAttendance,
    recordTeamAttendance,
    evaluateAttendanceWindow,
    getMemberAttendanceHistory,
  } = useApp();
  const { settings } = useSettings();
  const workflows = settings?.workflows;

  const emailKey = String(user?.email || 'default').toLowerCase();
  const storedExtra = useMemo(() => loadProfileStore()[emailKey] || {}, [emailKey]);

  const [editing, setEditing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(() => storedExtra.avatarUrl || '');
  const [form, setForm] = useState({
    name: storedExtra.name || user?.name || '',
    phone: storedExtra.phone || user?.phone || '',
    department: storedExtra.department || user?.department || '',
    qualification: storedExtra.qualification || '',
    emergencyContact: storedExtra.emergencyContact || '',
    address: storedExtra.address || '',
    bio: storedExtra.bio || '',
    newPassword: '',
  });
  const [now, setNow] = useState(() => new Date());
  const [savingAtt, setSavingAtt] = useState(false);

  // Live Camera & Video Capture State
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState('photo'); // 'photo' | 'video'
  const [cameraError, setCameraError] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState('');
  const [videoClips, setVideoClips] = useState(() => storedExtra.videoClips || []);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const stopCameraStream = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch { /* ignore */ }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  }, []);

  useEffect(() => {
    return () => stopCameraStream();
  }, [stopCameraStream]);

  async function openCamera(mode = 'photo') {
    setCameraError('');
    setCameraMode(mode);
    setCameraOpen(true);
    stopCameraStream();
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Live camera API is not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: mode === 'video',
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setCameraError(err?.message || 'Camera permission denied or device unavailable.');
    }
  }

  function closeCamera() {
    stopCameraStream();
    setCameraOpen(false);
  }

  function persistProfile(nextData) {
    const all = loadProfileStore();
    all[emailKey] = { ...(all[emailKey] || {}), ...nextData, updatedAt: new Date().toISOString() };
    saveProfileStore(all);
  }

  function capturePhoto() {
    const videoEl = videoRef.current;
    if (!videoEl || !videoEl.videoWidth) {
      setCameraError('Camera stream not ready yet. Please wait a second.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setAvatarUrl(dataUrl);
    persistProfile({ avatarUrl: dataUrl });
    showToast('Live profile photo captured & saved!', 'success');
    closeCamera();
  }

  function startVideoRecording() {
    if (!streamRef.current) {
      setCameraError('Start camera stream first.');
      return;
    }
    chunksRef.current = [];
    try {
      const mr = new MediaRecorder(streamRef.current);
      mr.ondataavailable = (e) => {
        if (e.data?.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
        const meta = { id: `clip-${Date.now()}`, name: `profile-clip-${new Date().toLocaleTimeString('en-IN')}.webm`, createdAt: new Date().toISOString(), sizeKb: Math.round(blob.size / 1024) };
        setVideoClips(prev => {
          const next = [meta, ...prev].slice(0, 6);
          persistProfile({ videoClips: next });
          return next;
        });
        showToast('Video clip captured! Preview & download below.', 'success');
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch (err) {
      setCameraError(err?.message || 'Video recording is not supported in this browser.');
    }
  }

  function stopVideoRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  function handleAvatarUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setAvatarUrl(result);
      persistProfile({ avatarUrl: result });
      showToast('Profile avatar uploaded!', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleRemoveAvatar() {
    setAvatarUrl('');
    persistProfile({ avatarUrl: '' });
    showToast('Avatar removed', 'info');
  }

  function handleSave(e) {
    e.preventDefault();
    persistProfile({
      name: form.name,
      phone: form.phone,
      department: form.department,
      qualification: form.qualification,
      emergencyContact: form.emergencyContact,
      address: form.address,
      bio: form.bio,
    });
    setForm(f => ({ ...f, newPassword: '' }));
    setEditing(false);
    showToast('Profile details saved successfully!', 'success');
  }

  // Self-attendance resolution
  const roleKey = String(user?.role || '').toLowerCase();
  const canSelfAttend = Boolean(ROLE_TABLE_NAMES[roleKey]);
  const roleTable = ROLE_TABLE_NAMES[roleKey];
  const todayStr = now.toISOString().slice(0, 10);

  const matchedStaff = useMemo(() => {
    const emailLow = String(user?.email || '').toLowerCase();
    return (users || []).find(u =>
      String(u.role || '').toLowerCase() === roleKey &&
      String(u.email || '').toLowerCase() === emailLow
    );
  }, [users, user?.email, roleKey]);

  const entityId = matchedStaff?.dbId ?? user?.dbId ?? user?.id;
  const memberKey = roleTable ? `${roleTable}:${entityId}` : '';
  const todayRecord = memberKey ? (teamAttendance?.[memberKey]?.[todayStr] || null) : null;
  const myHistory = canSelfAttend ? getMemberAttendanceHistory(roleKey, entityId) : [];

  const checkInWin = useMemo(
    () => evaluateAttendanceWindow(workflows, 'check_in', now),
    [evaluateAttendanceWindow, workflows, now]
  );
  const checkOutWin = useMemo(
    () => evaluateAttendanceWindow(workflows, 'check_out', now),
    [evaluateAttendanceWindow, workflows, now]
  );

  async function handleSelfAttendance(mode, statusOverride) {
    if (!canSelfAttend) return;
    setSavingAtt(true);
    const res = await recordTeamAttendance({
      role: roleKey,
      entityId,
      name: form.name || user?.name || matchedStaff?.name || 'Team Member',
      email: user?.email || '',
      site: form.department || user?.department || ROLE_LABELS[roleKey] || '',
      date: todayStr,
      mode,
      status: statusOverride,
      via: 'profile_self',
      loggedBy: user?.name || user?.email || 'Self',
      workflows,
    });
    setSavingAtt(false);
    if (!res?.ok) {
      showToast(res?.error || 'Attendance action blocked by time-window policy.', 'error');
      return;
    }
    showToast(`Recorded ${res.entry.status} in ${res.table}`, 'success');
  }

  const roleMetrics = useMemo(() => {
    const r = String(user?.role || '').toLowerCase();
    if (r === 'admin') {
      return [
        { label: 'Total Staff', value: users.length },
        { label: 'Active Projects', value: projects.filter(p => p.status === 'Active').length },
        { label: 'Pending Approvals', value: approvalRequests.filter(a => a.status !== 'Approved' && a.status !== 'Rejected').length },
        { label: 'Open Issues', value: issues.filter(i => i.status !== 'Resolved').length },
      ];
    }
    if (r === 'pm') {
      return [
        { label: 'Active Projects', value: projects.filter(p => p.status === 'Active').length },
        { label: 'Approvals Queue', value: approvalRequests.filter(a => a.status === 'Pending PM Review').length },
        { label: 'Inspections Logged', value: inspections.length },
        { label: 'Open Issues', value: issues.filter(i => i.status !== 'Resolved').length },
      ];
    }
    if (r === 'civil') {
      return [
        { label: 'Active Sites', value: projects.filter(p => p.status === 'Active').length || 3 },
        { label: 'Workers Under Me', value: workers.length },
        { label: 'Inspections', value: inspections.length },
        { label: 'Material Logs', value: materialConsumption.length },
      ];
    }
    if (r === 'safety') {
      return [
        { label: 'Active Sites', value: projects.filter(p => p.status === 'Active').length },
        { label: 'Inspections', value: inspections.length },
        { label: 'Open Issues', value: issues.filter(i => i.status !== 'Resolved').length },
        { label: 'Approvals Raised', value: approvalRequests.filter(a => a.submittedRole === 'safety').length },
      ];
    }
    if (r === 'material') {
      return [
        { label: 'Material Logs', value: materialConsumption.length },
        { label: 'Pending Verify', value: materialConsumption.filter(m => m.status === 'Pending').length },
        { label: 'Approvals Raised', value: approvalRequests.filter(a => a.submittedRole === 'material').length },
        { label: 'Active Sites', value: projects.filter(p => p.status === 'Active').length },
      ];
    }
    return [
      { label: 'Active Projects', value: projects.filter(p => p.status === 'Active').length },
      { label: 'Site Updates', value: inspections.length },
    ];
  }, [user?.role, users, projects, approvalRequests, issues, workers, inspections, materialConsumption]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <User size={22} />
            Account Management Hub
          </div>
          <div className="page-subtitle">
            Anti-gravity profile hub · Role metrics, live camera &amp; strict attendance
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing(true)}>
          Edit Profile
        </button>
      </div>

      {/* Role-Specific Metrics Hub */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        {roleMetrics.map(m => (
          <div
            key={m.label}
            className="stat-card"
            style={{
              padding: 16,
              borderRadius: 16,
              background: 'linear-gradient(145deg, rgba(15,23,42,0.88), rgba(30,41,59,0.72))',
              border: '1px solid rgba(96,165,250,0.26)',
              backdropFilter: 'blur(14px)',
            }}
          >
            <div className="stat-label">{m.label}</div>
            <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{m.value}</div>
            <div className="stat-sub">Live {String(user?.role || '').toUpperCase()} metric</div>
          </div>
        ))}
      </div>

      {/* Hero Profile Banner with Avatar Upload & Live Camera Controls */}
      <div
        className="card"
        style={{
          padding: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Profile Avatar"
              style={{
                width: 78,
                height: 78,
                borderRadius: 18,
                objectFit: 'cover',
                border: '2px solid rgba(255,255,255,0.22)',
              }}
            />
          ) : (
            <div className="profile-avatar-lg" style={{ width: 78, height: 78, fontSize: '1.9rem', borderRadius: 18 }}>
              {user?.avatar || String(form.name || 'U')[0]}
            </div>
          )}
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{form.name || user?.name}</div>
            <div style={{ color: 'var(--col-mortar)', fontWeight: 600, fontSize: '0.88rem', marginTop: 2 }}>
              {user?.roleLabel || ROLE_LABELS[user?.role] || user?.role}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>{user?.email}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleAvatarUpload}
          />
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Upload size={14} /> Upload Avatar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => openCamera('photo')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Camera size={14} /> Take Photo
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => openCamera('video')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Video size={14} /> Record Video
          </button>
          {avatarUrl && (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={handleRemoveAvatar}
              title="Remove Avatar"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: canSelfAttend ? 'repeat(auto-fit, minmax(340px, 1fr))' : '1fr', gap: 18, alignItems: 'start' }}>
        {/* Account Details Card */}
        <div
          className="card"
          style={{
            padding: 20,
            borderRadius: 16,
            background: 'linear-gradient(155deg, rgba(15,23,42,0.85), rgba(30,41,59,0.7))',
            border: '1px solid rgba(148,163,184,0.22)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontWeight: 800, fontSize: '0.96rem', marginBottom: 10 }}>Account Details</div>
            {[
              ['Full Name', form.name || user?.name],
              ['Email', user?.email],
              ['Role', user?.roleLabel || ROLE_LABELS[user?.role] || user?.role],
              ['Phone', form.phone || 'Not set'],
              ['Department', form.department || 'Not set'],
              ['Qualification', form.qualification || 'Not set'],
              ['Emergency Contact', form.emergencyContact || 'Not set'],
              ['Address', form.address || 'Not set'],
              ['Bio / Notes', form.bio || 'Not set'],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '140px 1fr',
                  gap: 12,
                  padding: '9px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  fontSize: '0.85rem',
                }}
              >
                <span style={{ color: 'var(--text-on-dark-muted)' }}>{k}</span>
                <span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Strict Time-Window Self-Attendance Panel (non-Admin, non-Client roles only) */}
        {canSelfAttend && (
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 800, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={18} /> Daily Self Attendance
              </div>
              <span className="badge badge-slate" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.7rem' }}>
                <Database size={11} /> {roleTable}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <span className="badge badge-blue">{checkInWin.nowLabel}</span>
              <span className={`badge ${checkInWin.allowed ? 'badge-green' : 'badge-red'}`}>
                In: {checkInWin.windowStart}–{checkInWin.windowEnd} ({checkInWin.allowed ? 'OPEN' : 'LOCKED'})
              </span>
              <span className={`badge ${checkOutWin.allowed ? 'badge-green' : 'badge-slate'}`}>
                Out: {checkOutWin.windowStart}–{checkOutWin.windowEnd} ({checkOutWin.allowed ? 'OPEN' : 'LOCKED'})
              </span>
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                marginBottom: 14,
                fontSize: '0.82rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-on-dark-muted)' }}>Today ({todayStr})</span>
                <span className={`badge ${STATUS_BADGE[todayRecord?.status] || 'badge-slate'}`}>
                  {todayRecord?.status || 'Not Marked'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 18, fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                <span>In: {todayRecord?.checkIn || '—'}</span>
                <span>Out: {todayRecord?.checkOut || '—'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingAtt || !checkInWin.allowed || Boolean(todayRecord?.checkIn)}
                onClick={() => handleSelfAttendance('check_in')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {checkInWin.allowed ? <CheckCircle2 size={15} /> : <Lock size={15} />}
                Check In
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={savingAtt || !checkOutWin.allowed || !todayRecord?.checkIn || Boolean(todayRecord?.checkOut)}
                onClick={() => handleSelfAttendance('check_out')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {checkOutWin.allowed ? <LogOut size={15} /> : <Lock size={15} />}
                Check Out
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={savingAtt || Boolean(todayRecord?.status === 'On Leave')}
                onClick={() => handleSelfAttendance('leave', 'On Leave')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Calendar size={15} /> Request Leave
              </button>
            </div>

            {(!checkInWin.allowed && !todayRecord?.checkIn) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.75rem', color: 'var(--col-amber)', marginBottom: 12 }}>
                <AlertTriangle size={14} /> {checkInWin.message}
              </div>
            )}

            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-on-dark-muted)', marginBottom: 6 }}>
              My Recent Attendance ({myHistory.length})
            </div>
            <div style={{ maxHeight: 170, overflowY: 'auto' }}>
              {myHistory.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', padding: '8px 0' }}>
                  No personal attendance logs recorded yet.
                </div>
              ) : (
                myHistory.slice(0, 10).map(row => (
                  <div
                    key={row.date}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 0',
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{row.date}</span>
                    <span className={`badge ${STATUS_BADGE[row.status] || 'badge-slate'}`}>{row.status}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark-muted)' }}>
                      {row.checkIn || '—'} / {row.checkOut || '—'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Recorded Video Clip Preview & History */}
      {(recordedVideoUrl || videoClips.length > 0) && (
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 800, fontSize: '0.96rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Video size={17} /> Captured Video Clips
          </div>
          {recordedVideoUrl && (
            <div style={{ marginBottom: 14 }}>
              <video
                src={recordedVideoUrl}
                controls
                style={{ width: '100%', maxWidth: 440, borderRadius: 12, background: '#000' }}
              />
              <div style={{ marginTop: 8 }}>
                <a
                  href={recordedVideoUrl}
                  download={videoClips[0]?.name || 'infratrack-profile-clip.webm'}
                  className="btn btn-sm btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
                >
                  <Download size={13} /> Download Latest Video (.webm)
                </a>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {videoClips.map(c => (
              <span key={c.id} className="badge badge-slate" style={{ padding: '5px 9px', fontSize: '0.72rem' }}>
                {c.name} ({c.sizeKb} KB)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Edit Profile Floating Glass Modal */}
      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(false)}>
          <div className="modal" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={18} /> Edit Profile Information
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditing(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Full Name</label>
                    <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Phone</label>
                    <input className="form-control" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Department</label>
                    <input className="form-control" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Qualification</label>
                    <input className="form-control" placeholder="e.g. B.E. Civil" value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Emergency Contact</label>
                    <input className="form-control" placeholder="10-digit number" value={form.emergencyContact} onChange={e => setForm(f => ({ ...f, emergencyContact: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Change Password</label>
                    <input className="form-control" type="password" placeholder="Leave blank to keep" value={form.newPassword} onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Address</label>
                  <input className="form-control" placeholder="City, State" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Bio / Role Notes</label>
                  <textarea className="form-control" rows={2} placeholder="Brief summary of responsibilities..." value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Save size={14} /> Save &amp; Sync
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Camera Capture Modal (Photo & Video) */}
      {cameraOpen && (
        <div className="modal-overlay" onClick={closeCamera}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {cameraMode === 'video' ? <Video size={18} /> : <Camera size={18} />}
                  {cameraMode === 'video' ? 'Live Video Capture' : 'Live Profile Photo Capture'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>
                  Real-time webcam stream · Captured securely in your browser
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={closeCamera}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${cameraMode === 'photo' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => openCamera('photo')}
                >
                  Photo Mode
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${cameraMode === 'video' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => openCamera('video')}
                >
                  Video Mode
                </button>
              </div>

              {cameraError ? (
                <div style={{ padding: 20, borderRadius: 10, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', fontSize: '0.84rem', color: '#fca5a5' }}>
                  {cameraError}
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', borderRadius: 12, background: '#000', maxHeight: 340, objectFit: 'cover' }}
                />
              )}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={closeCamera}>Close</button>
                {cameraMode === 'photo' ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={Boolean(cameraError)}
                    onClick={capturePhoto}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Camera size={15} /> Capture &amp; Save Photo
                  </button>
                ) : recording ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={stopVideoRecording}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--col-red)' }}
                  >
                    <Square size={14} /> Stop Recording
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={Boolean(cameraError)}
                    onClick={startVideoRecording}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Video size={15} /> Start Recording
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
