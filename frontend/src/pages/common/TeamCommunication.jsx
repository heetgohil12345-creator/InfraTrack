import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Send, Hash, Search, MessageSquare, Users, ShieldAlert,
  Wrench, Package, CheckCircle2, Sparkles, Circle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

const CHANNELS = [
  { id: 'general', name: 'general-site', desc: 'Company-wide announcements & site updates', icon: Hash },
  { id: 'engineering', name: 'engineering', desc: 'Civil inspections, drawings & slab pours', icon: Wrench },
  { id: 'safety', name: 'safety-alerts', desc: 'PPE compliance, audits & incident alerts', icon: ShieldAlert },
  { id: 'materials', name: 'materials-procurement', desc: 'Cement, steel, deliveries & inventory', icon: Package },
  { id: 'approvals', name: 'approvals-desk', desc: 'Live workflow updates & escalations', icon: CheckCircle2 },
];

const ROLE_LABELS = {
  admin: 'Admin',
  pm: 'PM',
  civil: 'Civil',
  safety: 'Safety',
  material: 'Material',
};

const ROLE_BADGE = {
  admin: 'badge-red',
  pm: 'badge-blue',
  civil: 'badge-cyan',
  safety: 'badge-amber',
  material: 'badge-purple',
};

const makeDmId = (a, b) => {
  const pair = [String(a || '').toLowerCase(), String(b || '').toLowerCase()].sort();
  return `dm:${pair[0]}::${pair[1]}`;
};

export default function TeamCommunication() {
  const { user, showToast } = useAuth();
  const { users, chatMessages, sendChatMessage } = useApp();

  const [activeId, setActiveId] = useState('general');
  const [text, setText] = useState('');
  const [priority, setPriority] = useState('normal');
  const [search, setSearch] = useState('');
  const [sidebarTab, setSidebarTab] = useState('channels');
  const endRef = useRef(null);

  const myEmail = String(user?.email || '').toLowerCase();

  // Team directory excluding clients and self
  const teammates = useMemo(() => {
    return (users || []).filter(u => {
      const r = String(u.role || '').toLowerCase();
      if (!['admin', 'pm', 'civil', 'safety', 'material'].includes(r)) return false;
      return String(u.email || '').toLowerCase() !== myEmail;
    });
  }, [users, myEmail]);

  const activeChannel = useMemo(() => {
    const ch = CHANNELS.find(c => c.id === activeId);
    if (ch) return { ...ch, isDm: false };
    const mate = teammates.find(t => makeDmId(myEmail, t.email) === activeId);
    return {
      id: activeId,
      name: mate?.name || 'Direct Message',
      desc: mate ? `${ROLE_LABELS[mate.role] || mate.role} · ${mate.email}` : 'Private team chat',
      isDm: true,
      mate,
    };
  }, [activeId, teammates, myEmail]);

  const threadMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (chatMessages || [])
      .filter(m => m.channelId === activeId)
      .filter(m => !q || String(m.text || '').toLowerCase().includes(q) || String(m.from || '').toLowerCase().includes(q));
  }, [chatMessages, activeId, search]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, activeId]);

  async function handleSend(e) {
    e?.preventDefault?.();
    if (!text.trim()) return;
    const res = await sendChatMessage({
      channelId: activeId,
      text,
      priority,
      tag: priority === 'urgent' ? 'Urgent' : priority === 'important' ? 'Important' : '',
    });
    if (!res?.ok) {
      showToast(res?.error || 'Message failed', 'error');
      return;
    }
    setText('');
    setPriority('normal');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MessageSquare size={22} />
            Team Communication
          </div>
          <div className="page-subtitle">
            Real-time cross-module messaging across Admin, Project Manager, Civil, Safety &amp; Material teams
          </div>
        </div>
        <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px' }}>
          <Circle size={8} fill="currentColor" /> {teammates.length + 1} Team Members Connected
        </span>
      </div>

      {/* Main Split Chat Container */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'minmax(230px, 280px) 1fr',
          minHeight: 580,
          maxHeight: '72vh',
        }}
      >
        {/* Left Sidebar: Channels & Direct Messages */}
        <div
          style={{
            borderRight: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(0,0,0,0.16)',
            minHeight: 0,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 10, gap: 6, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <button
              type="button"
              className={`btn btn-sm ${sidebarTab === 'channels' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSidebarTab('channels')}
            >
              Channels
            </button>
            <button
              type="button"
              className={`btn btn-sm ${sidebarTab === 'dms' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSidebarTab('dms')}
            >
              Direct ({teammates.length})
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {sidebarTab === 'channels' ? (
              CHANNELS.map(ch => {
                const Icon = ch.icon;
                const count = (chatMessages || []).filter(m => m.channelId === ch.id).length;
                const active = activeId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveId(ch.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '10px 11px',
                      borderRadius: 10,
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                      color: 'var(--text-on-dark)',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <Icon size={15} style={{ opacity: active ? 1 : 0.7, flexShrink: 0 }} />
                      <span style={{ fontWeight: active ? 700 : 500, fontSize: '0.84rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ch.name}
                      </span>
                    </span>
                    <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', opacity: 0.7 }}>{count}</span>
                  </button>
                );
              })
            ) : (
              teammates.length === 0 ? (
                <div style={{ padding: 16, fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>
                  No other staff accounts available yet.
                </div>
              ) : (
                teammates.map(mate => {
                  const dmId = makeDmId(myEmail, mate.email);
                  const active = activeId === dmId;
                  return (
                    <button
                      key={dmId}
                      type="button"
                      onClick={() => setActiveId(dmId)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '9px 10px',
                        borderRadius: 10,
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                        color: 'var(--text-on-dark)',
                      }}
                    >
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 8,
                          background: 'rgba(255,255,255,0.1)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {String(mate.name || 'U').slice(0, 1).toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {mate.name}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)' }}>
                          {ROLE_LABELS[mate.role] || mate.role}
                        </div>
                      </div>
                    </button>
                  );
                })
              )
            )}
          </div>
        </div>

        {/* Right Pane: Active Thread */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 }}>
          {/* Chat Header */}
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 7 }}>
                {activeChannel.isDm ? <Users size={16} /> : <Hash size={16} />}
                {activeChannel.name}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>{activeChannel.desc}</div>
            </div>
            <div className="search-bar" style={{ width: 210 }}>
              <Search size={14} color="var(--text-on-dark-muted)" />
              <input
                placeholder="Search messages..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Messages Stream */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {threadMessages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-on-dark-muted)', padding: 24 }}>
                <Sparkles size={26} style={{ opacity: 0.6, marginBottom: 8 }} />
                <div style={{ fontWeight: 700, marginBottom: 4 }}>No messages yet in {activeChannel.name}</div>
                <div style={{ fontSize: '0.8rem' }}>Start the conversation with your team below.</div>
              </div>
            ) : (
              threadMessages.map(m => {
                const isMine = String(m.fromEmail || '').toLowerCase() === myEmail && Boolean(myEmail);
                const timeStr = (() => {
                  try {
                    return new Date(m.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
                  } catch {
                    return '';
                  }
                })();
                return (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isMine ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '76%',
                        padding: '11px 14px',
                        borderRadius: isMine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                        background: isMine ? 'rgba(59,130,246,0.22)' : 'rgba(255,255,255,0.06)',
                        border: m.priority === 'urgent'
                          ? '1px solid rgba(239,68,68,0.55)'
                          : m.priority === 'important'
                            ? '1px solid rgba(245,158,11,0.45)'
                            : '1px solid rgba(255,255,255,0.09)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.8rem' }}>{isMine ? 'You' : m.from}</span>
                        <span className={`badge ${ROLE_BADGE[m.fromRole] || 'badge-slate'}`} style={{ fontSize: '0.64rem', padding: '1px 6px' }}>
                          {ROLE_LABELS[m.fromRole] || m.fromRole}
                        </span>
                        {m.tag && (
                          <span className={`badge ${m.priority === 'urgent' ? 'badge-red' : 'badge-amber'}`} style={{ fontSize: '0.62rem', padding: '1px 6px' }}>
                            {m.tag}
                          </span>
                        )}
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)', fontFamily: 'var(--font-mono)' }}>
                          {timeStr}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.86rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{m.text}</div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSend}
            style={{
              padding: 14,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              gap: 10,
              alignItems: 'center',
              flexWrap: 'wrap',
              background: 'rgba(0,0,0,0.12)',
            }}
          >
            <select
              className="form-control"
              style={{ width: 120 }}
              value={priority}
              onChange={e => setPriority(e.target.value)}
            >
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
            <input
              className="form-control"
              style={{ flex: 1, minWidth: 200 }}
              placeholder={`Message #${activeChannel.name}...`}
              value={text}
              onChange={e => setText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
