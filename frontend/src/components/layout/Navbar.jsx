import { useState } from 'react';
import { Menu, Building2, ChevronDown, LogOut, Sun, Moon, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { AboutModal, ContactModal, LegalModal } from './LegalModals';

export default function Navbar({ onMenuToggle, onViewProfile }) {
  const { user, logout } = useAuth();
  const { settings, setThemeMode } = useSettings();
  const theme = settings.themeMode || 'navy';
  const [modal, setModal] = useState(null); // 'about' | 'contact' | 'privacy' | 'terms' | null
  const [showUserMenu, setShowUserMenu] = useState(false);

  const toggleTheme = () => {
    const next = theme === 'navy' ? 'white-yellow' : theme === 'white-yellow' ? 'glass-light' : 'navy';
    setThemeMode(next);
  };

  const ROLE_COLORS = {
    admin: '#B4182D', pm: '#37415C', civil: '#54162B',
    material: '#242E49', safety: '#FDA481', client: '#181A2F',
  };

  return (
    <>      <nav className="navbar">        <div className="navbar-brand">          {user && (
            <button className="hamburger"onClick={onMenuToggle} aria-label="Toggle menu">              <Menu size={20} />            </button>          )}
          <div className="navbar-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.brandName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Building2 size={20} color={theme === 'white-yellow' ? '#000000' : '#fff'} />
            )}
          </div>
          <div>
            <div className="navbar-title">
              {(settings.brandName || 'INFRATRACK') === 'INFRATRACK' ? (
                <>INFRA<span>TRACK</span></>
              ) : (
                settings.brandName
              )}
            </div>
            <div className="navbar-subtitle">{settings.brandSubtitle || 'Construction Site Management'}</div>
          </div>        </div>
        <div className="navbar-right">          <div className="navbar-links">            <button className="navbar-link"onClick={() =>setModal('about')}>About</button>            <button className="navbar-link"onClick={() =>setModal('contact')}>Contact</button>            <button className="navbar-link"onClick={() =>setModal('privacy')}>Privacy Policy</button>            <button className="navbar-link"onClick={() =>setModal('terms')}>Terms</button>          </div>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={toggleTheme}
            title="Switch Theme Mode"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', fontSize: '0.74rem' }}
          >
            {theme === 'navy' ? <Sun size={14} /> : <Moon size={14} />}
            <span className="navbar-theme-label">{theme === 'glass-light' ? 'Glass Light' : theme === 'white-yellow' ? 'White & Yellow' : 'Navy Theme'}</span>
          </button>
          {user && (
            <div className="navbar-user"onClick={() =>setShowUserMenu(p =>!p)} style={{ position: 'relative' }}>              <div className="navbar-avatar"style={{ background: ROLE_COLORS[user.role] || '#8b4513' }}>                {user.avatar}
              </div>              <div style={{ lineHeight: 1.3 }}>                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{user.name}</div>                <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)' }}>{(user.roleLabel || user.role)?.toUpperCase()}</div>              </div>              <ChevronDown size={14} color="var(--text-on-dark-muted)" />
              {showUserMenu && (
                <div className="navbar-dropdown" style={{
                  position: 'absolute', top: '110%', right: 0, minWidth: 160,
                  background: theme === 'navy' ? '#181A2F' : '#FFFFFF',
                  border: theme === 'white-yellow' ? '1px solid #EAB308' : theme === 'glass-light' ? '1px solid rgba(99,102,241,0.22)' : '1px solid #37415C',
                  borderRadius: 10, boxShadow: '0 10px 28px rgba(15,23,42,0.16)',
                  zIndex: 9999, overflow: 'hidden',
                }}>                  <div style={{ padding: '8px 14px', borderBottom: '1px solid rgba(255,255,255,0.07)', fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>                    {user.email}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setShowUserMenu(false); onViewProfile?.(); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                      padding: '10px 14px', background: 'none', border: 'none',
                      borderBottom: '1px solid rgba(255,255,255,0.07)',
                      color: theme === 'navy' ? '#e2e8f0' : '#0f172a',
                      fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer', textAlign: 'left',
                    }}
                  >
                    <User size={15} /> View Profile
                  </button>
                  <button onClick={(e) =>{ e.stopPropagation(); setShowUserMenu(false); logout(); }} style={{
                    display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                    padding: '10px 14px', background: 'none', border: 'none',
                    color: '#e88', fontSize: '0.84rem', cursor: 'pointer', textAlign: 'left',
                  }}>                    <LogOut size={15} />Logout
                  </button>                </div>              )}
            </div>          )}
        </div>      </nav>
      {modal === 'about' && <AboutModal onClose={() =>setModal(null)} />}
      {modal === 'contact' && <ContactModal onClose={() =>setModal(null)} />}
      {(modal === 'privacy' || modal === 'terms') && (
        <LegalModal initialTab={modal} onClose={() =>setModal(null)} />      )}
    </>  );
}
