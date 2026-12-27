import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../data/mockData';

export default function ManageProfile() {
  const { user, showToast } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', department: user?.department || '' });

  function handleSave(e) {
    e.preventDefault();
    setEditing(false);
    showToast('Profile updated!', 'success');
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">My Profile</div>          <div className="page-subtitle">Manage your account details</div>        </div>        <button className="btn btn-primary"onClick={() =>setEditing(p =>!p)}>{editing ? 'Cancel' : 'Edit'}</button>      </div>
      <div className="profile-card"style={{ marginBottom: 20 }}>        <div className="profile-avatar-lg">{user?.avatar}</div>        <div>          <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{user?.name}</div>          <div style={{ color: 'var(--col-mortar)', marginTop: 3 }}>{user?.roleLabel || ROLE_LABELS[user?.role] || user?.role}</div>          <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{user?.email}</div>        </div>      </div>
      <div className="card"style={{ maxWidth: 480 }}>        {!editing ? (
          <div>            {[['Name', user?.name], ['Email', user?.email], ['Role', user?.roleLabel || ROLE_LABELS[user?.role] || user?.role], ['Phone', user?.phone || 'Not set'], ['Department', user?.department || 'Not set']].map(([k, v]) =>(
              <div key={k} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.86rem' }}>                <span style={{ color: 'var(--text-on-dark-muted)', width: 100 }}>{k}</span>                <span style={{ fontWeight: 600 }}>{v}</span>              </div>            ))}
          </div>        ) : (
          <form onSubmit={handleSave}>            <div className="form-group">              <label className="form-label">Full Name</label>              <input className="form-control"value={form.name} onChange={e =>setForm(f =>({ ...f, name: e.target.value }))} />            </div>            <div className="form-group">              <label className="form-label">Phone</label>              <input className="form-control"value={form.phone} onChange={e =>setForm(f =>({ ...f, phone: e.target.value }))} />            </div>            <div className="form-group">              <label className="form-label">Department</label>              <input className="form-control"value={form.department} onChange={e =>setForm(f =>({ ...f, department: e.target.value }))} />            </div>            <div className="form-group">              <label className="form-label">Change Password</label>              <input className="form-control"type="password"placeholder="New password (leave blank to keep)" />            </div>            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>              <button type="button"className="btn btn-secondary"onClick={() =>setEditing(false)}>Cancel</button>              <button type="submit"className="btn btn-primary">Save</button>            </div>          </form>        )}
      </div>    </div>  );
}
