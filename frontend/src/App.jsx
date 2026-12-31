import { Component, useState, useEffect, useCallback } from 'react';
import { Home, Users, FileText, Building2, HardHat, Wallet, LayoutGrid, X } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { useIsMobile } from './hooks/useIsMobile';
import ProtectedRoute, { AccessDenied } from './components/auth/ProtectedRoute';
import {
  buildAppPath,
  canAccessPage,
  canAccessPortal,
  getDashboardPathForRole,
  isValidRole,
  parseAppPath,
} from './utils/rbac';
import { useSettings } from './context/SettingsContext';

import LoginPage from './pages/LoginPage';
import Navbar from './components/layout/Navbar';
import Sidebar, { NAV_BY_ROLE } from './components/layout/Sidebar';

// Admin
import AdminDashboard from './pages/admin/Dashboard';
import CompanyManagement from './pages/admin/CompanyManagement';
import AdminProjects from './pages/admin/ProjectManagement';
import CreateUser from './pages/admin/CreateUser';
import ManageInventory from './pages/admin/ManageInventory';
import ManageSalaries from './pages/admin/ManageSalaries';
import ManageEnquiries from './pages/admin/ManageEnquiries';
import ManageAppointments from './pages/admin/ManageAppointments';
import EquipmentStatus from './pages/admin/EquipmentStatus';
import AdminSafetyChecklist from './pages/admin/SafetyChecklist';
import ManageGalleries from './pages/admin/ManageGalleries';
import GenerateReports from './pages/admin/GenerateReports';
import SystemSettings from './pages/admin/SystemSettings';
import {
  ManageInfrastructure,
  PaymentDetails
} from './pages/admin/AdminModules';

// PM
import {
  PMDashboard, ProjectPlanningMonitoring,
} from './pages/pm/PMModules';

// Civil
import {
  CivilDashboard,
} from './pages/civil/CivilModules';

// Material Manager
import {
  MaterialDashboard, VendorFeedback
} from './pages/material/MaterialModules';
import PurchaseMaterial from './pages/common/PurchaseMaterial';

// Safety
import {
  SafetyDashboard, FireSafety, AccidentReport
} from './pages/safety/SafetyModules';

// Client
import {
  ClientDashboard, ClientProjectDetails, ClientGalleryAndDrawings,
  ClientChatbot, ClientEnquiry, BookAppointment, AIProjects
} from './pages/client/ClientModules';

// Shared
import ManageProfile from './pages/common/ManageProfile';
import ManageIssues from './pages/common/ManageIssues';
import TeamAttendance from './pages/common/TeamAttendance';
import ManageApprovals from './pages/common/ManageApprovals';
import TeamCommunication from './pages/common/TeamCommunication';
import AdvancedEstimation from './pages/common/AdvancedEstimation';
import SiteInspection from './pages/common/SiteInspection';
import WorkCompletion from './pages/common/WorkCompletion';
import MaterialConsumption from './pages/common/MaterialConsumption';
import ManageWorkers from './pages/common/ManageWorkers';

// ============================================================
// ADMIN PORTAL
// ============================================================
function AdminPortal({ active, onNav }) {
  const [staffTab, setStaffTab] = useState('staff');

  function handleDashboardNav(key, opts) {
    if (key === 'staff') {
      setStaffTab(opts?.tab || 'staff');
    }
    onNav?.(key);
  }

  const pages = {
    dashboard: <AdminDashboard onNav={handleDashboardNav} />,
    company: <CompanyManagement />,
    projects: <AdminProjects />,
    staff: <CreateUser initialTab={staffTab} />,
    inventory: <ManageInventory />,
    purchase: <PurchaseMaterial />,
    salaries: <ManageSalaries />,
    payments: <PaymentDetails />,
    reports: <GenerateReports />,
    estimation: <AdvancedEstimation initialTab="cost" />,
    equipment: <EquipmentStatus />,
    approvals: <ManageApprovals />,
    amenities: <ManageGalleries initialTab="amenities" key="amenities-tab" />,
    infrastructure: <ManageInfrastructure />,
    safety: <AdminSafetyChecklist />,
    inspection: <SiteInspection />,
    work: <WorkCompletion />,
    material: <MaterialConsumption />,
    workers: <ManageWorkers />,
    issues: <ManageIssues />,
    communication: <TeamCommunication />,
    gallery: <ManageGalleries initialTab="galleries" key="galleries-tab" />,
    enquiries: <ManageEnquiries />,
    appointments: <ManageAppointments initialTab="appointments" key="appointments-tab" />,
    slots: <ManageAppointments initialTab="slots" key="slots-tab" />,
    settings: <SystemSettings />,
    profile: <ManageProfile />,
  };
  return pages[active] || <AdminDashboard onNav={handleDashboardNav} />;
}

// ============================================================
// PM PORTAL
// ============================================================
function PMPortal({ active, onNav }) {
  const pages = {
    dashboard: <PMDashboard onNav={onNav} />,
    planning: <ProjectPlanningMonitoring initialTab="gantt" key="pm-planning-tab" />,
    monitoring: <ProjectPlanningMonitoring initialTab="monitoring" key="pm-monitoring-tab" />,
    inspection: <SiteInspection />,
    work: <WorkCompletion />,
    material: <MaterialConsumption />,
    purchase: <PurchaseMaterial />,
    workers: <ManageWorkers />,
    issues: <ManageIssues />,
    attendance: <TeamAttendance />,
    approvals: <ManageApprovals />,
    appointments: <ManageAppointments />,
    enquiries: <ManageEnquiries />,
    communication: <TeamCommunication />,
    estimation: <AdvancedEstimation initialTab="cost" key="est-hub" />,
    aicost: <AdvancedEstimation initialTab="cost" key="est-cost" />,
    aimaterial: <AdvancedEstimation initialTab="materials" key="est-mat" />,
    equipment: <EquipmentStatus readOnly />,
    profile: <ManageProfile />,
  };
  return pages[active] || <PMDashboard onNav={onNav} />;
}

// ============================================================
// CIVIL PORTAL
// ============================================================
function CivilPortal({ active, onNav }) {
  const pages = {
    dashboard: <CivilDashboard onNav={onNav} />,
    inspection: <SiteInspection />,
    work: <WorkCompletion />,
    material: <MaterialConsumption />,
    purchase: <PurchaseMaterial />,
    workers: <ManageWorkers />,
    issues: <ManageIssues />,
    approvals: <ManageApprovals />,
    communication: <TeamCommunication />,
    equipment: <EquipmentStatus readOnly />,
    profile: <ManageProfile />,
  };
  return pages[active] || <CivilDashboard onNav={onNav} />;
}

// ============================================================
// MATERIAL PORTAL
// ============================================================
function MaterialPortal({ active, onNav }) {
  const pages = {
    dashboard: <MaterialDashboard onNav={onNav} />,
    inventory: <ManageInventory />,
    purchase: <PurchaseMaterial />,
    equipment: <ManageInventory />,
    status: <EquipmentStatus />,
    feedback: <VendorFeedback />,
    issues: <ManageIssues />,
    approvals: <ManageApprovals />,
    communication: <TeamCommunication />,
    profile: <ManageProfile />,
  };
  return pages[active] || <MaterialDashboard onNav={onNav} />;
}

// ============================================================
// SAFETY PORTAL
// ============================================================
function SafetyPortal({ active }) {
  const pages = {
    dashboard: <SafetyDashboard />,
    checklist: <AdminSafetyChecklist />,
    fire: <FireSafety />,
    accident: <AccidentReport />,
    issues: <ManageIssues />,
    approvals: <ManageApprovals />,
    communication: <TeamCommunication />,
    profile: <ManageProfile />,
  };
  return pages[active] || <SafetyDashboard />;
}

// ============================================================
// CLIENT PORTAL
// ============================================================
function ClientPortal({ active }) {
  const pages = {
    dashboard: <ClientDashboard />,
    details: <ClientProjectDetails />,
    gallery: <ClientGalleryAndDrawings />,
    drawings: <ClientGalleryAndDrawings />,
    ai: <AIProjects />,
    chatbot: <ClientChatbot />,
    enquiry: <ClientEnquiry />,
    appointment: <BookAppointment />,
  };
  return pages[active] || <ClientDashboard />;
}

// ============================================================
// PORTAL SHELL (Layout wrapper)
// ============================================================
function PortalShell({ children, role, activeKey, onNav }) {
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const active = activeKey || 'dashboard';
  const setActive = onNav;

  const MOBILE_NAV_BY_ROLE = {
    admin: [
      { key: 'dashboard', label: 'Home', Icon: Home },
      { key: 'staff', label: 'Staff', Icon: Users },
      { key: 'salaries', label: 'Salary', Icon: Wallet },
      { key: 'reports', label: 'Reports', Icon: FileText },
    ],
    pm: [
      { key: 'dashboard', label: 'Home', Icon: Home },
      { key: 'planning', label: 'Plan', Icon: HardHat },
      { key: 'monitoring', label: 'Monitor', Icon: FileText },
      { key: 'issues', label: 'Issues', Icon: Building2 },
    ],
    civil: [
      { key: 'dashboard', label: 'Home', Icon: Home },
      { key: 'inspection', label: 'Inspect', Icon: Building2 },
      { key: 'work', label: 'Work', Icon: HardHat },
      { key: 'workers', label: 'Staff', Icon: Users },
    ],
    material: [
      { key: 'dashboard', label: 'Home', Icon: Home },
      { key: 'inventory', label: 'Stock', Icon: Building2 },
      { key: 'purchase', label: 'Buy', Icon: FileText },
      { key: 'status', label: 'Equip', Icon: HardHat },
    ],
    safety: [
      { key: 'dashboard', label: 'Home', Icon: Home },
      { key: 'checklist', label: 'Audit', Icon: Building2 },
      { key: 'fire', label: 'Fire', Icon: HardHat },
      { key: 'accident', label: 'Report', Icon: FileText },
    ],
    client: [
      { key: 'dashboard', label: 'Home', Icon: Home },
      { key: 'details', label: 'Project', Icon: HardHat },
      { key: 'gallery', label: 'Gallery', Icon: Building2 },
      { key: 'appointment', label: 'Visit', Icon: Users },
    ],
  };

  const mobileTabs = MOBILE_NAV_BY_ROLE[role] || MOBILE_NAV_BY_ROLE.admin;
  const allRoleNavItems = (NAV_BY_ROLE[role] || []).filter(item => !item.section);

  return (
    <div className="app-shell">
      <Navbar onMenuToggle={() => setSidebarOpen(p => !p)} onViewProfile={() => setActive('profile')} />
      <div className="app-body">
        <Sidebar
          activeKey={active}
          onNav={setActive}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <main className="page-content" style={{ marginLeft: 'var(--sidebar-w)' }}>
          {typeof children === 'function' ? children({ active, setActive }) : children}
        </main>
      </div>

      {/* Touch-Optimized Mobile Bottom Dock + Full Module Launcher */}
      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        {mobileTabs.map((item) => {
          const Icon = item.Icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              className={`mobile-bottom-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                setActive(item.key);
                setSidebarOpen(false);
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`mobile-bottom-btn ${mobileMenuOpen ? 'active' : ''}`}
          aria-label="Open all modules"
          onClick={() => setMobileMenuOpen(p => !p)}
        >
          <LayoutGrid size={17} />
          <span>Modules</span>
        </button>
      </nav>

      {isMobile && mobileMenuOpen && (
        <div className="mobile-sheet-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-sheet-drawer" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.05rem' }}>
                  {role?.toUpperCase()} Modules
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>
                  Tap any module to open
                </div>
              </div>
              <button type="button" className="btn-icon" onClick={() => setMobileMenuOpen(false)} aria-label="Close modules">
                <X size={16} />
              </button>
            </div>
            <div className="mobile-app-grid">
              {allRoleNavItems.map(item => {
                const Icon = item.icon;
                const isActive = active === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`mobile-app-tile ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setActive(item.key);
                      setMobileMenuOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <Icon size={20} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// TOAST
// ============================================================
function ToastRenderer() {
  const { toast } = useAuth();
  if (!toast) return null;
  return (
    <div className="toast-container">      <div className={`toast ${toast.type}`}>{toast.msg}</div>    </div>  );
}

// ============================================================
// ROOT APP WITH RBAC PROTECTED ROUTING & DYNAMIC REDIRECTS
// ============================================================
function AppInner() {
  const { user, authReady, passwordRecoveryMode } = useAuth();
  const { settings } = useSettings();
  const [pathname, setPathname] = useState(() => (typeof window !== 'undefined' ? window.location.pathname : '/'));

  const navigate = useCallback((nextPath, { replace = false } = {}) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== nextPath) {
      window.history[replace ? 'replaceState' : 'pushState']({}, '', nextPath);
    }
    setPathname(nextPath);
  }, []);

  // Sync browser Back / Forward buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Dynamic redirects based on auth state and assigned role
  useEffect(() => {
    if (!authReady || passwordRecoveryMode) return;
    const parsed = parseAppPath(pathname);

    if (!user) {
      // Unauthenticated visitors attempting protected URLs are redirected to /login
      if (!parsed.isLogin) {
        navigate('/login', { replace: true });
      }
      return;
    }

    if (!isValidRole(user.role)) return;

    // After login (from / or /login), dynamically redirect straight to assigned role dashboard
    if (parsed.isRoot || parsed.isLogin || parsed.unknown) {
      navigate(getDashboardPathForRole(user.role), { replace: true });
    }
  }, [authReady, passwordRecoveryMode, user, pathname, navigate]);

  if (!authReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-on-dark-muted)' }}>
        Verifying session and permissions...
      </div>
    );
  }

  if (passwordRecoveryMode) return <LoginPage key="recovery" initialMode="recovery" />;
  if (!user) return <LoginPage key="login" />;

  const parsed = parseAppPath(pathname);
  const requestedPortal = parsed.portalRole;
  const requestedPage = parsed.pageKey || 'dashboard';

  // If URL targets a specific portal (e.g. /admin, /pm, /client), enforce RBAC before rendering
  const targetPortal = requestedPortal || user.role;

  const PORTALS = {
    admin:    (active, onNav) => <AdminPortal active={active} onNav={onNav} />,
    pm:       (active, onNav) => <PMPortal active={active} onNav={onNav} />,
    civil:    (active, onNav) => <CivilPortal active={active} onNav={onNav} />,
    material: (active, onNav) => <MaterialPortal active={active} onNav={onNav} />,
    safety:   (active, onNav) => <SafetyPortal active={active} onNav={onNav} />,
    client:   (active, onNav) => <ClientPortal active={active} onNav={onNav} />,
  };

  const renderPortal = PORTALS[targetPortal];
  const handleNav = (pageKey) => {
    navigate(buildAppPath(user.role, pageKey));
  };

  // Block unauthorized cross-portal URL access (e.g., client typing /admin)
  if (!renderPortal || !canAccessPortal(user.role, targetPortal)) {
    return (
      <AccessDenied
        requiredRoles={requestedPortal && isValidRole(requestedPortal) ? [requestedPortal] : []}
        attemptedPath={pathname}
        onGoHome={(homePath) => navigate(homePath, { replace: true })}
        reason="You do not have permission to access this portal."
      />
    );
  }

  // Block unauthorized page keys within the portal (respecting live RBAC & feature flags)
  if (!canAccessPage(user.role, targetPortal, requestedPage, settings?.rbacOverrides, settings?.features)) {
    return (
      <PortalShell role={user.role} activeKey="dashboard" onNav={handleNav}>
        <AccessDenied
          requiredRoles={[targetPortal]}
          attemptedPath={pathname}
          onGoHome={(homePath) => navigate(homePath, { replace: true })}
          reason="This page is restricted or disabled in System Settings for your assigned role."
        />
      </PortalShell>
    );
  }

  return (
    <ProtectedRoute
      allowedRoles={[targetPortal]}
      attemptedPath={pathname}
      onGoHome={(homePath) => navigate(homePath, { replace: true })}
      fallback={<LoginPage />}
    >
      <PortalShell role={user.role} activeKey={requestedPage} onNav={handleNav}>
        {({ active, setActive }) => renderPortal(active, setActive)}
      </PortalShell>
    </ProtectedRoute>
  );
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div className="card" style={{ maxWidth: 480, textAlign: 'center' }}>
            <h2 style={{ marginBottom: 8 }}>Something went wrong</h2>
            <p className="text-sm text-muted" style={{ marginBottom: 16 }}>
              {this.state.error?.message || 'Unexpected rendering error.'}
            </p>
            <button
              className="btn btn-primary"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>      <AppInner />      <ToastRendererWrapper />    </AppProvider>
    </AppErrorBoundary>
  );
}

function ToastRendererWrapper() {
  return <ToastRenderer />;
}
