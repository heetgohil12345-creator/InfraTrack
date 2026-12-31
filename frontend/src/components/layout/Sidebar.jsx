import {
  LayoutDashboard, Building2, HardHat, Users, CreditCard, Wallet,
  FileText, Package, Truck, CheckCircle2, Landmark, ShieldCheck,
  Image, Mail, Calendar, ClipboardList, TrendingUp, AlertTriangle,
  MessageSquare, Calculator, User, Search, ShoppingCart, Wrench,
  Star, Flame, FileWarning, Settings
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { canAccessPage } from '../../utils/rbac';

const ADMIN_NAV = [
  { label: 'Home', icon: LayoutDashboard, key: 'dashboard' },
  { label: 'MANAGEMENT', section: true },
  { label: 'Staff Management', icon: Users, key: 'staff' },
  { label: 'Company Management', icon: Building2, key: 'company' },
  { label: 'Project Management', icon: HardHat, key: 'projects' },
  { label: 'FINANCE', section: true },
  { label: 'Manage Salary', icon: Wallet, key: 'salaries' },
  { label: 'Payment Details', icon: CreditCard, key: 'payments' },
  { label: 'Generate Reports', icon: FileText, key: 'reports' },
  { label: 'Advanced Estimation', icon: Calculator, key: 'estimation' },
  { label: 'OPERATIONS', section: true },
  { label: 'Manage Inventory', icon: Package, key: 'inventory' },
  { label: 'Purchase Orders', icon: ShoppingCart, key: 'purchase' },
  { label: 'Equipment Status', icon: Truck, key: 'equipment' },
  { label: 'Approval of Products', icon: CheckCircle2, key: 'approvals' },
  { label: 'Manage Infrastructure', icon: Landmark, key: 'infrastructure' },
  { label: 'SITE & SAFETY', section: true },
  { label: 'Safety Checklist', icon: ShieldCheck, key: 'safety' },
  { label: 'Site Inspections', icon: ClipboardList, key: 'inspection' },
  { label: 'Work Completion', icon: CheckCircle2, key: 'work' },
  { label: 'Material Usage', icon: Package, key: 'material' },
  { label: 'Purchase Orders', icon: ShoppingCart, key: 'purchase' },
  { label: 'Manage Workers', icon: Users, key: 'workers' },
  { label: 'Manage Issues', icon: AlertTriangle, key: 'issues' },
  { label: 'Team Chat', icon: MessageSquare, key: 'communication' },
  { label: 'Galleries & Amenities', icon: Image, key: 'gallery' },
  { label: 'CLIENT', section: true },
  { label: 'Manage Enquiries', icon: Mail, key: 'enquiries' },
  { label: 'Appointments & Slots', icon: Calendar, key: 'appointments' },
  { label: 'SYSTEM', section: true },
  { label: 'System Settings', icon: Settings, key: 'settings' },
];

const PM_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { label: 'PLANNING', section: true },
  { label: 'Planning & Monitoring', icon: ClipboardList, key: 'planning' },
  { label: 'Site Inspections', icon: Search, key: 'inspection' },
  { label: 'Work Completion', icon: CheckCircle2, key: 'work' },
  { label: 'Material Usage', icon: Package, key: 'material' },
  { label: 'Purchase Orders', icon: ShoppingCart, key: 'purchase' },
  { label: 'Manage Workers', icon: Users, key: 'workers' },
  { label: 'Manage Issues', icon: AlertTriangle, key: 'issues' },
  { label: 'TEAM', section: true },
  { label: 'Team Attendance', icon: CheckCircle2, key: 'attendance' },
  { label: 'Approvals', icon: FileText, key: 'approvals' },
  { label: 'Client Appointments', icon: Calendar, key: 'appointments' },
  { label: 'Client Enquiries', icon: Mail, key: 'enquiries' },
  { label: 'Communication', icon: MessageSquare, key: 'communication' },
  { label: 'ESTIMATION', section: true },
  { label: 'Advanced Estimation', icon: Calculator, key: 'estimation' },
  { label: 'EQUIPMENT', section: true },
  { label: 'Equipment Status', icon: Truck, key: 'equipment' },
  { label: 'Profile', icon: User, key: 'profile' },
];

const CIVIL_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { label: 'SITE WORK', section: true },
  { label: 'Site Inspection', icon: Search, key: 'inspection' },
  { label: 'Work Completion', icon: CheckCircle2, key: 'work' },
  { label: 'Material Consumption', icon: Package, key: 'material' },
  { label: 'Issue Reporting', icon: AlertTriangle, key: 'issues' },
  { label: 'Approvals', icon: FileText, key: 'approvals' },
  { label: 'Team Chat', icon: MessageSquare, key: 'communication' },
  { label: 'WORKFORCE', section: true },
  { label: 'Manage Workers', icon: Users, key: 'workers' },
  { label: 'RESOURCES', section: true },
  { label: 'Equipment Requests', icon: Truck, key: 'equipment' },
  { label: 'Profile', icon: User, key: 'profile' },
];

const MATERIAL_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { label: 'INVENTORY', section: true },
  { label: 'Manage Inventory', icon: Package, key: 'inventory' },
  { label: 'Purchase Material', icon: ShoppingCart, key: 'purchase' },
  { label: 'EQUIPMENT', section: true },
  { label: 'Manage Equipment', icon: Wrench, key: 'equipment' },
  { label: 'Equipment Status', icon: Truck, key: 'status' },
  { label: 'VENDOR', section: true },
  { label: 'Feedback', icon: Star, key: 'feedback' },
  { label: 'OTHER', section: true },
  { label: 'Manage Issues', icon: AlertTriangle, key: 'issues' },
  { label: 'Approvals', icon: FileText, key: 'approvals' },
  { label: 'Team Chat', icon: MessageSquare, key: 'communication' },
  { label: 'Profile', icon: User, key: 'profile' },
];

const SAFETY_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { label: 'SAFETY', section: true },
  { label: 'Safety Checklist', icon: ShieldCheck, key: 'checklist' },
  { label: 'Fire Safety', icon: Flame, key: 'fire' },
  { label: 'REPORTS', section: true },
  { label: 'Accident & Compliance', icon: FileWarning, key: 'accident' },
  { label: 'OTHER', section: true },
  { label: 'Manage Issues', icon: AlertTriangle, key: 'issues' },
  { label: 'Approvals', icon: FileText, key: 'approvals' },
  { label: 'Team Chat', icon: MessageSquare, key: 'communication' },
  { label: 'Profile', icon: User, key: 'profile' },
];

const CLIENT_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { label: 'PROJECT', section: true },
  { label: 'Project Details', icon: HardHat, key: 'details' },
  { label: 'Gallery & Drawings', icon: Image, key: 'gallery' },
  { label: 'ASSISTANCE', section: true },
  { label: 'Project Insights', icon: TrendingUp, key: 'ai' },
  { label: 'Support Chat', icon: MessageSquare, key: 'chatbot' },
  { label: 'CONTACT', section: true },
  { label: 'Enquire for Project', icon: Mail, key: 'enquiry' },
  { label: 'Appointments & Slots', icon: Calendar, key: 'appointment' },
];

export const NAV_BY_ROLE = { admin: ADMIN_NAV, pm: PM_NAV, civil: CIVIL_NAV, material: MATERIAL_NAV, safety: SAFETY_NAV, client: CLIENT_NAV };

export default function Sidebar({ activeKey, onNav, isOpen, onClose }) {
  const { user } = useAuth();
  const { settings } = useSettings();
  const rawNavItems = NAV_BY_ROLE[user?.role] || [];
  const permittedItems = rawNavItems.filter(item =>
    item.section || canAccessPage(user?.role, user?.role, item.key, settings?.rbacOverrides, settings?.features)
  );
  // Hide section headers that have zero visible items beneath them
  const navItems = permittedItems.filter((item, idx) => {
    if (!item.section) return true;
    const nextItem = permittedItems[idx + 1];
    return Boolean(nextItem && !nextItem.section);
  });

  return (
    <>      <div className={`sidebar-overlay ${isOpen ? 'open' : ''}`} onClick={onClose} />      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>        <div className="sidebar-header">          <div className="sidebar-role-badge">            {user?.role?.toUpperCase()} PORTAL
          </div>          <div style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--text-on-dark-muted)' }}>            {user?.name}
          </div>        </div>
        <nav className="sidebar-nav">          {navItems.map((item, i) =>{
            if (item.section) {
              return <div key={i} className="sidebar-section-label">{item.label}</div>;
            }
            const Icon = item.icon;
            return (
              <button
                key={i}
                className={`nav-item ${activeKey === item.key ? 'active' : ''}`}
                onClick={() =>{ onNav(item.key); onClose(); }}
              >                <span className="nav-icon"style={{ display: 'inline-flex', alignItems: 'center' }}>                  <Icon size={16} />                </span>                {item.label}
              </button>            );
          })}
        </nav>
        <div className="sidebar-footer">          <div style={{ fontSize: '0.7rem', color: '#777', textAlign: 'center' }}>            {settings?.brandName || 'INFRATRACK'} CSMS v1.0
          </div>        </div>      </aside>    </>  );
}
