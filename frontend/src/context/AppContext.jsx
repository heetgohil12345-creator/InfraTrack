import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase, createEphemeralAuthClient } from '@backend/supabaseClient';
import { useAuth } from './AuthContext';
import { sanitizeObject, sanitizeText, isGmailAddress, isAlphabeticalName, isValidIndianPhone, GMAIL_ONLY_ERROR, PHONE_FORMAT_ERROR, ALPHA_NAME_ERROR } from '../utils/sanitize';
import { isPrimaryAdminEmail, normalizeRole, ROLES, getRoleConfig, isValidRole, loadCustomRoleTypes, saveCustomRoleTypes, saveUserCustomRoleForEmail, buildCustomRoleKey, buildCustomEmailTag, resolveRoleSelection, getAllRoleOptions, applyCustomRoleMetadata } from '../utils/rbac';
import { getActiveBranchNames } from '../utils/locations';
import {
  PROJECTS, INVENTORY, EQUIPMENT, ATTENDANCE, SAFETY_CHECKLIST,
  ENQUIRIES, APPOINTMENTS, ISSUES, WORKERS, SALARIES, USERS, GANTT_DATA, COMPANY
} from '../data/mockData';

const AppContext = createContext(null);

const USER_HISTORY_KEY = 'infratrack_user_history';
const USER_AUDIT_LOG_KEY = 'infratrack_user_audit_log';
const SALARY_PROFILES_KEY = 'infratrack_salary_profiles';
const SALARIES_STORAGE_KEY = 'infratrack_salaries_store';
const SALARY_AUDIT_LOG_KEY = 'infratrack_salary_audit_log';
const GALLERY_STORAGE_KEY = 'infratrack_gallery_items_v3';
const APPOINTMENTS_STORAGE_KEY = 'infratrack_appointments_v1';
const SLOTS_STORAGE_KEY = 'infratrack_slots_v2';
const ENQUIRIES_STORAGE_KEY = 'infratrack_enquiries_v1';
const PAYMENTS_STORAGE_KEY = 'infratrack_payments_v1';
const PROJECT_TYPES_STORAGE_KEY = 'infratrack_project_types_v1';
const PROJECT_TASKS_STORAGE_KEY = 'infratrack_project_tasks_v1';
const ISSUES_STORAGE_KEY = 'infratrack_issues_v2';
const ISSUE_NOTIFS_STORAGE_KEY = 'infratrack_issue_notifications_v1';
const EQUIPMENT_TYPES_STORAGE_KEY = 'infratrack_equipment_types_v1';
const SAFETY_AUDIT_LOGS_STORAGE_KEY = 'infratrack_safety_audit_logs_v1';
const TEAM_ATTENDANCE_STORAGE_KEY = 'infratrack_team_attendance_v2';
const APPROVAL_REQUESTS_STORAGE_KEY = 'infratrack_approvals_v2';
const CHAT_MESSAGES_STORAGE_KEY = 'infratrack_team_chat_v2';
const INSPECTIONS_STORAGE_KEY = 'infratrack_inspections_v1';
const INSPECTION_ZONES_STORAGE_KEY = 'infratrack_inspection_zones_v1';
const PROJECT_UPDATES_STORAGE_KEY = 'infratrack_project_updates_v1';
const WORK_COMPLETION_STORAGE_KEY = 'infratrack_work_completion_v1';
const MATERIAL_CONSUMPTION_STORAGE_KEY = 'infratrack_material_consumption_v1';
const WORKER_LOGS_STORAGE_KEY = 'infratrack_worker_logs_v1';
const WORKERS_STORAGE_KEY = 'infratrack_workers_store_v1';
const PURCHASE_ORDERS_STORAGE_KEY = 'infratrack_purchase_orders_v1';

const INITIAL_PURCHASE_ORDERS = [
  { id: 1, po_number: 'PO-2026-201', project_id: 1, projectName: 'Skyline Tower Phase-1', material_name: 'OPC 53 Cement (Ambuja)', category: 'Material', quantity: 500, unit: 'Bags', unit_price: 395, gst_rate: 18, total_amount: 233050, supplier_name: 'Ambuja Cement', order_date: '2026-12-28', status: 'Delivered', created_by: 'Sneha Mehta' },
  { id: 2, po_number: 'PO-2026-202', project_id: 2, projectName: 'Metro Bridge East', material_name: 'TMT Steel Rebar 16mm', category: 'Material', quantity: 10, unit: 'MT', unit_price: 62000, gst_rate: 18, total_amount: 731600, supplier_name: 'Tata Steel', order_date: '2026-12-29', status: 'In Transit', created_by: 'Sneha Mehta' },
  { id: 3, po_number: 'PO-2026-203', project_id: 3, projectName: 'Highway Extension NH-48', material_name: 'Hydraulic Vibrator Roller', category: 'Equipment', quantity: 2, unit: 'Units', unit_price: 145000, gst_rate: 18, total_amount: 342200, supplier_name: 'Apex Heavy Rentals', order_date: '2026-12-30', status: 'Ordered', created_by: 'Sneha Mehta' },
];

const calcHoursAndWage = (punchIn, punchOut, dailyRate) => {
  const rate = Math.max(0, Number(dailyRate) || 650);
  if (!punchIn || !punchOut) return { hours: 0, wage: 0 };
  const toMin = (t) => {
    const m = String(t).match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const a = toMin(punchIn);
  const b = toMin(punchOut);
  if (a === null || b === null || b <= a) return { hours: 8, wage: Math.round(rate) };
  const hours = Math.round(((b - a) / 60) * 100) / 100;
  const wage = Math.round((hours / 8) * rate);
  return { hours, wage };
};

const INITIAL_WORKER_LOGS = [
  { id: 'wl-1', worker_id: 1, workerName: 'Ram Singh', trade: 'Mason', log_date: '2026-12-30', punch_in: '08:00', punch_out: '16:30', hours_worked: 8.5, daily_rate_snapshot: 750, generated_wage: 797, status: 'Present', logged_by: 'Ravi Kumar' },
  { id: 'wl-2', worker_id: 2, workerName: 'Mohan Patel', trade: 'Carpenter', log_date: '2026-12-30', punch_in: '08:15', punch_out: '16:15', hours_worked: 8, daily_rate_snapshot: 800, generated_wage: 800, status: 'Present', logged_by: 'Ravi Kumar' },
];

const INITIAL_MATERIAL_CONSUMPTION = [
  { id: 1, project_id: 1, projectName: 'Skyline Tower Phase-1', material_name: 'OPC 53 Cement (Ambuja)', quantity: 45, unit: 'Bags', vendor_name: 'Ambuja Cement', purpose: 'Column casting Block A', log_date: '2026-12-30', status: 'Verified', entered_by: 'Ravi Kumar', entered_role: 'civil', verified_by: 'Heet Gohil' },
  { id: 2, project_id: 1, projectName: 'Skyline Tower Phase-1', material_name: 'TMT Steel Rebar 16mm', quantity: 1.2, unit: 'MT', vendor_name: 'Tata Steel', purpose: 'Roof slab reinforcement', log_date: '2026-12-30', status: 'Pending', entered_by: 'Ravi Kumar', entered_role: 'civil', verified_by: '' },
  { id: 3, project_id: 2, projectName: 'Metro Bridge East', material_name: 'River Sand', quantity: 12, unit: 'Cu.M', vendor_name: 'Stone Quarry', purpose: 'Masonry mortar mix', log_date: '2026-12-29', status: 'Verified', entered_by: 'Ravi Kumar', entered_role: 'civil', verified_by: 'Project Manager' },
];

const INITIAL_WORK_COMPLETION = [
  {
    id: 1,
    project_id: 1,
    projectName: 'Skyline Tower Phase-1',
    phase: 'RCC',
    activity: 'RCC Column Casting — C3, C4, C5',
    unit: 'Cu.M',
    planned: 12,
    achieved: 10,
    date: '2026-12-30',
    completed: false,
    remarks: 'Curing scheduled tomorrow morning',
    proofUrls: [],
    inspectorId: 'CE-001',
    inspectorName: 'Ravi Kumar',
    geoStamp: '23.0225° N, 72.5714° E',
    updatedAt: '2026-12-30T09:15:00.000Z',
  },
  {
    id: 2,
    project_id: 2,
    projectName: 'Metro Bridge East',
    phase: 'Brickwork',
    activity: 'Parapet & Retaining Wall Masonry',
    unit: 'Sq.M',
    planned: 80,
    achieved: 80,
    date: '2026-12-30',
    completed: true,
    remarks: 'Completed & verified by Civil Lead',
    proofUrls: [],
    inspectorId: 'CE-001',
    inspectorName: 'Ravi Kumar',
    geoStamp: '23.2156° N, 72.6369° E',
    updatedAt: '2026-12-30T11:30:00.000Z',
  },
  {
    id: 3,
    project_id: 3,
    projectName: 'Highway Extension NH-48',
    phase: 'Plastering',
    activity: 'Service Duct External Plastering',
    unit: 'Sq.M',
    planned: 120,
    achieved: 95,
    date: '2026-12-29',
    completed: false,
    remarks: 'Awaiting 25 sq.m cement allocation',
    proofUrls: [],
    inspectorId: 'CE-001',
    inspectorName: 'Ravi Kumar',
    geoStamp: '21.1702° N, 72.8311° E',
    updatedAt: '2026-12-29T16:40:00.000Z',
  },
];

const INITIAL_INSPECTION_ZONES = [
  'Block A - Foundation',
  'Block B - Columns',
  'Metro Pier Cap',
  'RCC Superstructure',
  'MEP & Electrical',
  'Site General',
];

const INITIAL_INSPECTIONS = [
  { id: 1, project_id: 1, projectName: 'Skyline Tower Phase-1', section_name: 'Block A - Foundation', item_name: 'Rebar cover maintained (50mm)', severity: 'Critical', status: 'Pass', inspector_notes: 'Verified with laser level prior to pour', inspector_name: 'Ravi Kumar', inspector_role: 'civil', timestamp: '2026-12-30T08:15:00.000Z' },
  { id: 2, project_id: 1, projectName: 'Skyline Tower Phase-1', section_name: 'Block A - Foundation', item_name: 'Shuttering properly fixed & braced', severity: 'High', status: 'Pass', inspector_notes: 'Tie rods torqued cleanly', inspector_name: 'Ravi Kumar', inspector_role: 'civil', timestamp: '2026-12-30T08:30:00.000Z' },
  { id: 3, project_id: 1, projectName: 'Skyline Tower Phase-1', section_name: 'Block B - Columns', item_name: 'Column verticality & plumb checked', severity: 'Critical', status: 'Fail', inspector_notes: '3mm drift noted on C-4; realignment scheduled', inspector_name: 'Ravi Kumar', inspector_role: 'civil', timestamp: '2026-12-30T09:10:00.000Z' },
  { id: 4, project_id: 2, projectName: 'Metro Bridge East', section_name: 'Metro Pier Cap', item_name: 'Concrete cover blocks adequate', severity: 'High', status: 'Pass', inspector_notes: 'Spacer blocks verified every 1m', inspector_name: 'Ravi Kumar', inspector_role: 'civil', timestamp: '2026-12-30T10:00:00.000Z' },
  { id: 5, project_id: 3, projectName: 'Highway Extension NH-48', section_name: 'Site General', item_name: 'Site perimeter clean and debris-free', severity: 'Low', status: 'Pass', inspector_notes: 'Clear haulage path confirmed', inspector_name: 'Ravi Kumar', inspector_role: 'civil', timestamp: '2026-12-30T10:45:00.000Z' },
  { id: 6, project_id: 3, projectName: 'Highway Extension NH-48', section_name: 'Site General', item_name: 'Safety warning signage in place', severity: 'Medium', status: 'Pending', inspector_notes: 'Waiting on extra reflective boards', inspector_name: 'Ravi Kumar', inspector_role: 'civil', timestamp: '2026-12-30T11:15:00.000Z' },
];

const INITIAL_PROJECT_UPDATES = [
  { id: 'upd-1', project_id: 1, source_module: 'inspection', record_id: '3', summary: 'Flagged Column verticality & plumb checked as Fail (Critical) — Skyline Tower Phase-1', status: 'Fail', severity: 'Critical', actor_name: 'Ravi Kumar', actor_role: 'civil', created_at: '2026-12-30T09:10:00.000Z' },
  { id: 'upd-2', project_id: 2, source_module: 'inspection', record_id: '4', summary: 'Verified Concrete cover blocks adequate — Pass', status: 'Pass', severity: 'High', actor_name: 'Ravi Kumar', actor_role: 'civil', created_at: '2026-12-30T10:00:00.000Z' },
];

const INITIAL_APPROVAL_REQUESTS = [
  {
    id: 'APR-2026-101',
    title: 'Extra OPC 53 Cement — 250 Bags',
    category: 'Material',
    description: 'Additional cement required for Block A Level 3 slab casting due to increased column cross-section.',
    project: 'Skyline Tower Phase-1',
    location: 'Ahmedabad',
    vendor: 'Ambuja Cement',
    qty: 250,
    unitPrice: 395,
    estimatedCost: 98750,
    priority: 'High',
    submittedBy: 'Ravi Kumar',
    submittedRole: 'civil',
    submittedEmail: 'ravi@civil.infratrack.in',
    targetTier: 'PM',
    status: 'Pending PM Review',
    createdAt: '2026-12-28T08:15:00.000Z',
    updatedAt: '2026-12-28T08:15:00.000Z',
    auditTrail: [{ action: 'Submitted to PM & Admin', by: 'Ravi Kumar', role: 'civil', at: '2026-12-28T08:15:00.000Z', note: 'Urgent pour schedule tomorrow morning.' }],
  },
  {
    id: 'APR-2026-102',
    title: 'Fall Arrest Harness & Netting Kit',
    category: 'Safety',
    description: 'Replacement safety harnesses and perimeter netting for upper floor scaffolding zone.',
    project: 'Skyline Tower Phase-1',
    location: 'Ahmedabad',
    vendor: 'SafeGuard India',
    qty: 40,
    unitPrice: 1850,
    estimatedCost: 74000,
    priority: 'Critical',
    submittedBy: 'Yash Sharma',
    submittedRole: 'safety',
    submittedEmail: 'yash@safety.infratrack.in',
    targetTier: 'Admin',
    status: 'Escalated to Admin',
    pmDecisionBy: 'Heet Gohil',
    pmDecisionNote: 'Escalated for expedited executive safety budget clearance.',
    createdAt: '2026-12-27T14:20:00.000Z',
    updatedAt: '2026-12-28T09:00:00.000Z',
    auditTrail: [
      { action: 'Submitted to PM & Admin', by: 'Yash Sharma', role: 'safety', at: '2026-12-27T14:20:00.000Z', note: 'Weekly safety audit flagged worn harnesses.' },
      { action: 'Escalated to Admin', by: 'Project Manager', role: 'pm', at: '2026-12-28T09:00:00.000Z', note: 'Exceeds standard site safety threshold; needs Admin sign-off.' },
    ],
  },
  {
    id: 'APR-2026-103',
    title: 'TMT Steel Rebar 16mm — 12 MT',
    category: 'Material',
    description: 'Restocking structural steel inventory for commercial wing foundation beams.',
    project: 'Tech Park Complex',
    location: 'Gandhinagar',
    vendor: 'Tata Steel',
    qty: 12,
    unitPrice: 62000,
    estimatedCost: 744000,
    priority: 'Medium',
    submittedBy: 'Sneha Mehta',
    submittedRole: 'material',
    submittedEmail: 'sneha@material.infratrack.in',
    targetTier: 'PM',
    status: 'Pending PM Review',
    createdAt: '2026-12-27T11:30:00.000Z',
    updatedAt: '2026-12-27T11:30:00.000Z',
    auditTrail: [{ action: 'Submitted to PM & Admin', by: 'Sneha Mehta', role: 'material', at: '2026-12-27T11:30:00.000Z', note: 'Supplier holding rate until Friday.' }],
  },
  {
    id: 'APR-2026-104',
    title: 'Tower Crane Rental Extension (15 Days)',
    category: 'Equipment',
    description: 'Extending TC-02 lease to finish rooftop HVAC hoisting.',
    project: 'Tech Park Complex',
    location: 'Gandhinagar',
    vendor: 'Apex Heavy Rentals',
    qty: 1,
    unitPrice: 185000,
    estimatedCost: 185000,
    priority: 'High',
    submittedBy: 'Ravi Kumar',
    submittedRole: 'civil',
    submittedEmail: 'ravi@civil.infratrack.in',
    targetTier: 'Admin',
    status: 'Approved',
    adminDecisionBy: 'Heet Gohil',
    adminDecisionNote: 'Approved for Q1 handover schedule.',
    createdAt: '2026-12-25T10:00:00.000Z',
    updatedAt: '2026-12-26T16:15:00.000Z',
    auditTrail: [
      { action: 'Submitted to PM & Admin', by: 'Ravi Kumar', role: 'civil', at: '2026-12-25T10:00:00.000Z', note: '' },
      { action: 'Approved by Admin', by: 'Heet Gohil', role: 'admin', at: '2026-12-26T16:15:00.000Z', note: 'Approved for Q1 handover schedule.' },
    ],
  },
];

const INITIAL_CHAT_MESSAGES = [
  {
    id: 'msg-101',
    channelId: 'general',
    from: 'Heet Gohil',
    fromEmail: 'heetgohil12345@gmail.com',
    fromRole: 'admin',
    text: 'Good morning team! Please ensure self check-in is completed via My Profile before 09:30 AM to avoid late flags.',
    priority: 'important',
    tag: 'Policy',
    sentAt: '2026-12-28T07:45:00.000Z',
  },
  {
    id: 'msg-102',
    channelId: 'engineering',
    from: 'Ravi Kumar',
    fromEmail: 'ravi@civil.infratrack.in',
    fromRole: 'civil',
    text: 'Foundation curing on Block A is complete. Rebar tying for Level 3 columns starts at 10 AM.',
    priority: 'normal',
    tag: 'Progress',
    sentAt: '2026-12-28T08:20:00.000Z',
  },
  {
    id: 'msg-103',
    channelId: 'safety',
    from: 'Yash Sharma',
    fromEmail: 'yash@safety.infratrack.in',
    fromRole: 'safety',
    text: 'Morning PPE walkthrough finished. Raised approval APR-2026-102 for replacement fall-arrest harnesses on Tower North.',
    priority: 'urgent',
    tag: 'Safety',
    sentAt: '2026-12-28T08:50:00.000Z',
  },
  {
    id: 'msg-104',
    channelId: 'materials',
    from: 'Sneha Mehta',
    fromEmail: 'sneha@material.infratrack.in',
    fromRole: 'material',
    text: 'Ambuja Cement truck arrives at Gate 2 around 2:30 PM. Requested 12 MT TMT rebar approval for Tech Park.',
    priority: 'normal',
    tag: 'Delivery',
    sentAt: '2026-12-28T09:10:00.000Z',
  },
  {
    id: 'msg-105',
    channelId: 'approvals',
    from: 'Heet Gohil',
    fromEmail: 'heetgohil12345@gmail.com',
    fromRole: 'admin',
    text: 'Escalated safety harness request APR-2026-102 is in the Admin queue for review today.',
    priority: 'important',
    tag: 'Approval',
    sentAt: '2026-12-28T09:22:00.000Z',
  },
];

const TEAM_ATTENDANCE_TABLE_MAP = {
  pm: { table: 'project_manager', idCol: 'pm_id', recordsCol: 'attendance_records', label: 'Project Manager' },
  civil: { table: 'civil_engineer', idCol: 'ce_id', recordsCol: 'attendance_records', label: 'Civil Engineer' },
  safety: { table: 'safety_manager', idCol: 'sm_id', recordsCol: 'attendance_records', label: 'Safety Manager' },
  material: { table: 'material_manager', idCol: 'mm_id', recordsCol: 'attendance_records', label: 'Material Manager' },
  worker: { table: 'worker', idCol: 'worker_id', recordsCol: 'attendance_records', label: 'Worker' },
  operator: { table: 'equipment_status', idCol: 'equipment_id', recordsCol: 'operator_attendance_records', label: 'Equipment Operator' },
};

const DEFAULT_ATTENDANCE_WINDOW = {
  enforceAttendanceTimeWindow: true,
  attendanceCheckInStart: '07:00',
  attendanceCheckInEnd: '11:00',
  attendanceLateAfter: '09:30',
  attendanceCheckOutStart: '16:00',
  attendanceCheckOutEnd: '21:00',
};

const parseHHMM = (value, fallback) => {
  const raw = String(value || fallback || '00:00').trim();
  const m = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return parseHHMM(fallback || '00:00', '00:00');
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return h * 60 + min;
};

const formatTime12 = (dateObj) => {
  try {
    return dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return dateObj.toTimeString().slice(0, 5);
  }
};

export function getLiveAttendanceWindowConfig() {
  try {
    const raw = localStorage.getItem('infratrack_system_settings_v1');
    if (!raw) return DEFAULT_ATTENDANCE_WINDOW;
    const parsed = JSON.parse(raw);
    const wf = parsed?.workflows || {};
    return {
      enforceAttendanceTimeWindow: wf.enforceAttendanceTimeWindow !== false,
      attendanceCheckInStart: wf.attendanceCheckInStart || DEFAULT_ATTENDANCE_WINDOW.attendanceCheckInStart,
      attendanceCheckInEnd: wf.attendanceCheckInEnd || DEFAULT_ATTENDANCE_WINDOW.attendanceCheckInEnd,
      attendanceLateAfter: wf.attendanceLateAfter || DEFAULT_ATTENDANCE_WINDOW.attendanceLateAfter,
      attendanceCheckOutStart: wf.attendanceCheckOutStart || DEFAULT_ATTENDANCE_WINDOW.attendanceCheckOutStart,
      attendanceCheckOutEnd: wf.attendanceCheckOutEnd || DEFAULT_ATTENDANCE_WINDOW.attendanceCheckOutEnd,
    };
  } catch {
    return DEFAULT_ATTENDANCE_WINDOW;
  }
}

export function evaluateAttendanceWindow(workflowsOverride, mode = 'check_in', nowDate = new Date()) {
  const cfg = {
    ...DEFAULT_ATTENDANCE_WINDOW,
    ...(workflowsOverride || getLiveAttendanceWindowConfig()),
  };
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const nowHHMM = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;
  const nowLabel = formatTime12(nowDate);
  const isOut = mode === 'check_out';
  const startStr = isOut ? cfg.attendanceCheckOutStart : cfg.attendanceCheckInStart;
  const endStr = isOut ? cfg.attendanceCheckOutEnd : cfg.attendanceCheckInEnd;
  const startMin = parseHHMM(startStr, isOut ? '16:00' : '07:00');
  const endMin = parseHHMM(endStr, isOut ? '21:00' : '11:00');
  const lateMin = parseHHMM(cfg.attendanceLateAfter, '09:30');
  const inWindow = nowMinutes >= startMin && nowMinutes <= endMin;
  const allowed = cfg.enforceAttendanceTimeWindow === false ? true : inWindow;
  const isLate = !isOut && nowMinutes > lateMin;
  const label = isOut ? 'Check-Out' : 'Check-In';
  const message = allowed
    ? `${label} window open (${startStr} – ${endStr})`
    : `${label} restricted: permitted only between ${startStr} and ${endStr} (current time ${nowHHMM}).`;

  return {
    enforced: cfg.enforceAttendanceTimeWindow !== false,
    mode,
    nowHHMM,
    nowLabel,
    allowed,
    inWindow,
    isLate,
    windowStart: startStr,
    windowEnd: endStr,
    lateAfter: cfg.attendanceLateAfter,
    message,
  };
}

const INITIAL_SAFETY_AUDIT_LOGS = [
  {
    id: 'audit-2026-12-w3',
    auditDate: '2026-12-18',
    submittedBy: 'Yash Sharma',
    submittedRole: 'safety',
    totalRules: 12,
    checkedCount: 11,
    scorePct: 92,
    notes: 'Weekly tower perimeter and PPE walkthrough completed cleanly',
  },
  {
    id: 'audit-2026-11-w4',
    auditDate: '2026-11-24',
    submittedBy: 'Yash Sharma',
    submittedRole: 'safety',
    totalRules: 12,
    checkedCount: 10,
    scorePct: 83,
    notes: 'Scaffolding boards re secured after wind advisory',
  },
];

const INITIAL_EQUIPMENT_TYPES = [
  { id: 1, name: 'Crane', description: 'Tower cranes, mobile cranes, and heavy vertical hoisting systems', isActive: true },
  { id: 2, name: 'Excavator', description: 'Hydraulic crawler excavators and foundation earthmoving machines', isActive: true },
  { id: 3, name: 'Mixer', description: 'Transit concrete mixers and batching yard mixing drums', isActive: true },
  { id: 4, name: 'Transport', description: 'Dump trucks, tippers, and heavy material haulage vehicles', isActive: true },
  { id: 5, name: 'Bulldozer', description: 'Tracked earthmoving dozers and heavy site grading equipment', isActive: true },
  { id: 6, name: 'Workshop', description: 'Rebar cutting, bar bending, and fabrication bay machinery', isActive: true },
  { id: 7, name: 'Generator', description: 'Diesel power backup generators and site electrical sets', isActive: true },
  { id: 8, name: 'Loader', description: 'Wheel loaders, skid steers, and aggregate handling units', isActive: true },
];

const INITIAL_PROJECT_TYPES = [
  { id: 1, name: 'Residential', description: 'High-rise apartments, villas, and residential townships', isActive: true },
  { id: 2, name: 'Commercial', description: 'Office complexes, IT parks, retail malls, and plazas', isActive: true },
  { id: 3, name: 'Industrial', description: 'Warehouses, manufacturing plants, and logistics hubs', isActive: true },
  { id: 4, name: 'Infrastructure', description: 'Bridges, highways, transit corridors, and civic utilities', isActive: true },
  { id: 5, name: 'Healthcare', description: 'Hospitals, clinics, and diagnostic medical centers', isActive: true },
  { id: 6, name: 'Educational', description: 'Universities, schools, and institutional campuses', isActive: true },
];

const INITIAL_PAYMENTS = [
  { id: 1, invoice: 'INV-2026-001', party: 'JSW Steel', location: 'Ahmedabad', amount: 1160000, date: '2026-11-15', mode: 'NEFT', status: 'Paid' },
  { id: 2, invoice: 'INV-2026-002', party: 'Stone Quarry', location: 'Surat', amount: 266000, date: '2026-11-20', mode: 'RTGS', status: 'Paid' },
  { id: 3, invoice: 'INV-2026-003', party: 'Brick Factory', location: 'Rajkot', amount: 336000, date: '2026-12-01', mode: 'Cheque', status: 'Pending' },
];

const INITIAL_APPROVALS = [
  { id: 1, product: 'OPC 53 Cement (Ambuja)', vendor: 'Ambuja Cement', qty: 500, price: 395, category: 'Cement', status: 'Approved' },
  { id: 2, product: 'TMT Steel 16mm', vendor: 'Tata Steel', qty: 20, price: 62000, category: 'Steel', status: 'Pending' },
  { id: 3, product: 'Ceramic Tiles 2x2', vendor: 'Kajaria Tiles', qty: 800, price: 180, category: 'Other', status: 'Pending' },
];

const INITIAL_AMENITIES = [
  { id: 1, name: 'Site Canteen', location: 'Ahmedabad', type: 'Canteen', capacity: 80, status: 'Operational' },
  { id: 2, name: 'First Aid Post', location: 'Gandhinagar', type: 'Medical', capacity: 10, status: 'Operational' },
  { id: 3, name: 'Portable Toilets', location: 'Rajkot', type: 'Restroom', capacity: 30, status: 'Operational' },
];

const INITIAL_INFRASTRUCTURE = [
  { id: 1, name: 'Approach Road', site: 'Ahmedabad', type: 'Road', status: 'Active', contractor: 'RoadCon Ltd.' },
  { id: 2, name: 'Water Supply Line', site: 'Gandhinagar', type: 'Water Supply', status: 'Under Construction', contractor: 'AquaPipe Co.' },
  { id: 3, name: 'HT Power Line', site: 'Rajkot', type: 'Electrical', status: 'Active', contractor: 'ElecServ Inc.' },
];

const INITIAL_SLOTS = [
  { id: 1, date: '2026-12-28', timeFrom: '09:00', timeTo: '10:00', capacity: 3, type: 'Site Visit', project: 'Skyline Tower Phase-1', requestedBy: '', requestedEmail: '', notes: 'Morning site inspection & walkthrough window', status: 'Approved' },
  { id: 2, date: '2026-12-29', timeFrom: '11:00', timeTo: '12:00', capacity: 2, type: 'Consultation', project: 'Tech Park Complex', requestedBy: '', requestedEmail: '', notes: 'Architecture & specification briefing', status: 'Approved' },
  { id: 3, date: '2026-12-30', timeFrom: '14:00', timeTo: '15:00', capacity: 4, type: 'Meeting', project: 'Metro Bridge East', requestedBy: '', requestedEmail: '', notes: 'Progress milestone & client review session', status: 'Approved' },
];

const INITIAL_BRANCHES = [
  { id: 1, companyId: 1, name: 'Ahmedabad HQ', type: 'Headquarters', address: 'GIDC Industrial Estate, Ahmedabad - 382445', head: 'Kavya Joshi', phone: '9825001234', email: 'ahm.infratrack@gmail.com' },
  { id: 2, companyId: 1, name: 'Surat Branch', type: 'Branch Office', address: 'Ring Road, Surat - 395003', head: 'Kavya Joshi', phone: '9825009001', email: 'surat.infratrack@gmail.com' },
  { id: 3, companyId: 1, name: 'Vadodara Branch', type: 'Branch Office', address: 'Alkapuri, Vadodara - 390007', head: 'Heet Gohil', phone: '9825008001', email: 'vadodara.infratrack@gmail.com' },
];

const INITIAL_VENDORS = [
  { id: 1, name: 'Ultratech Cement Distributors', category: 'Cement & Binding', contactPerson: 'Rakesh Shah', phone: '9825012345', email: 'orders@ultratech-guj.in', gst: '24AAACU1234A1Z5', site: 'Ahmedabad', status: 'Preferred' },
  { id: 2, name: 'JSW Steel Structural Supply', category: 'Metal & Rebar', contactPerson: 'Vikram Mehta', phone: '9898076543', email: 'dispatch@jsw-west.in', gst: '24AAACJ5678B1Z9', site: 'Gandhinagar', status: 'Active' },
  { id: 3, name: 'Stone Quarry Aggregates', category: 'Aggregate & Sand', contactPerson: 'Mahesh Patel', phone: '9724098765', email: 'sales@stonequarry.co.in', gst: '24AABCS9012C1Z2', site: 'Surat', status: 'Active' },
];

const INITIAL_SYSTEM_ALERTS = [
  { id: 1, title: 'Email Notifications', description: 'Receive alerts for critical project and admin updates', category: 'General', serviceType: 'Email Notification', severity: 'Medium', targetRole: 'admin', enabled: true },
  { id: 2, title: 'Low Stock Threshold Alert', description: 'Trigger automated warning when inventory falls below min quantity', category: 'Inventory', serviceType: 'Push Alert', severity: 'High', targetRole: 'material', enabled: true },
  { id: 3, title: 'Safety Audit Compliance Reminder', description: 'Weekly site safety checklist and PPE inspection reminder', category: 'Safety', serviceType: 'Audit Trigger', severity: 'High', targetRole: 'safety', enabled: true },
  { id: 4, title: 'Auto Monthly Report Schedule', description: 'Prepare executive report summary every month', category: 'Finance', serviceType: 'Email Notification', severity: 'Medium', targetRole: 'admin', enabled: true },
];

const INITIAL_GALLERY = [
  {
    id: 1,
    title: 'Skyline Tower — 2 & 3 BHK Architectural Floor Plans',
    project: 'Skyline Tower Phase-1',
    tag: 'Floor Plans',
    price: '₹78L (2 BHK) | ₹1.18 Cr (3 BHK)',
    area: '1,250 Sq.Ft. / 1,850 Sq.Ft.',
    amenities: 'Master Bedroom, Modular Kitchen, 2–3 Bathrooms, Private Balcony',
    description: 'Dimensioned 2 BHK and 3 BHK tower floor plans showing living, dining, bedrooms, and balcony layouts for Skyline Tower Phase-1 in Ahmedabad.',
    imageUrl: '/gallery/floor-plan.jpg',
    imageUrls: ['/gallery/floor-plan.jpg', '/gallery/residences-brochure.webp'],
    date: '2026-12-22',
  },
  {
    id: 2,
    title: 'Skyline Tower — Modern Residence Interior Views',
    project: 'Skyline Tower Phase-1',
    tag: 'Interior Views',
    price: '₹78 Lakhs – ₹1.18 Cr',
    area: '1,850 Sq.Ft. Sample Flat',
    amenities: 'Fluted Timber Paneling, Italian Marble, Cove Lighting, Smart Home Controls',
    description: 'High-resolution interior views of the sample residence living lounge, dining suite, and balcony city vista.',
    imageUrl: '/gallery/interior-living.jpg',
    imageUrls: ['/gallery/interior-living.jpg', '/gallery/residences-brochure.webp'],
    date: '2026-12-24',
  },
  {
    id: 3,
    title: 'Skyline Tower — Rooftop Lounge & Tower Elevation',
    project: 'Skyline Tower Phase-1',
    tag: 'Rooftop Views',
    price: 'Included Resident Amenity',
    area: '4,200 Sq.Ft. Sky Deck',
    amenities: 'Outdoor Lounge Seating, Landscaped Terrace Deck, Panoramic City Views',
    description: 'Upper-level rooftop terrace views paired with the 10-storey facade elevation and active tower crane progress.',
    imageUrl: '/gallery/rooftop-lounge.jpg',
    imageUrls: ['/gallery/rooftop-lounge.jpg', '/gallery/front-elevation.jpg', '/equipment/crane-1.jpg'],
    date: '2026-12-26',
  },
  {
    id: 4,
    title: 'Metro Bridge East — Viaduct Piers & Earthwork Infrastructure',
    project: 'Metro Bridge East',
    tag: 'Infrastructure',
    price: '₹80.0L Civic Package',
    area: '2.4 km Elevated Corridor',
    amenities: 'Deep Pile Foundations, Box Girder Spans, Heavy Crawler Fleet',
    description: 'Foundation excavation, pier sector earthworks, and tower crane hoisting operations at Metro Bridge East in Gandhinagar.',
    imageUrl: '/equipment/excavator-1.jpg',
    imageUrls: ['/equipment/excavator-1.jpg', '/equipment/excavator-2.jpg', '/equipment/crane-2.jpg'],
    date: '2026-12-23',
  },
  {
    id: 5,
    title: 'Metro Bridge East — Service Corridor & Haulage Road Views',
    project: 'Metro Bridge East',
    tag: 'Road Views',
    price: 'Civic Corridor Infrastructure',
    area: '4-Lane Service Road',
    amenities: 'LED Street Lighting, Drainage Culverts, Heavy Tipper Access Lane',
    description: 'Asphalt approach roadway and material transport corridor supporting Pier Sector 4 bridge works.',
    imageUrl: '/gallery/highway-road.jpg',
    imageUrls: ['/gallery/highway-road.jpg', '/equipment/dump-truck-1.jpg'],
    date: '2026-12-25',
  },
  {
    id: 6,
    title: 'Tech Park Complex — Commercial Tower & Rebar Infrastructure',
    project: 'Tech Park Complex',
    tag: 'Infrastructure',
    price: '₹62.0L Structural Phase',
    area: '1,20,000 Sq.Ft. Campus',
    amenities: 'Batching Yard B, Rebar Fabrication Bay, Double-Height Atrium Lobby',
    description: 'Batching yard concrete transit mixers, steel bending bay, and structural facade views for Tech Park Complex in Surat.',
    imageUrl: '/equipment/mixer-1.jpg',
    imageUrls: ['/equipment/mixer-1.jpg', '/equipment/mixer-2.jpg', '/equipment/rebar-bender-1.jpg'],
    date: '2026-12-21',
  },
  {
    id: 7,
    title: 'Tech Park Complex — Glass Facade & Office Interior Suites',
    project: 'Tech Park Complex',
    tag: 'Interior Views',
    price: 'Commercial Leasing Suites',
    area: '8,500 Sq.Ft. Floor Plates',
    amenities: 'Curtain Glass Elevation, Executive Suites, Covered Visitor Parking',
    description: 'Finished interior fit-out concepts and main building elevation perspectives for corporate tenants.',
    imageUrl: '/gallery/front-elevation.jpg',
    imageUrls: ['/gallery/front-elevation.jpg', '/gallery/interior-living.jpg'],
    date: '2026-12-20',
  },
  {
    id: 8,
    title: 'Riverside Residency — Completed Floor Plans & Unit Interiors',
    project: 'Riverside Residency',
    tag: 'Floor Plans',
    price: 'Handover Ready Units',
    area: '1,250 – 1,850 Sq.Ft.',
    amenities: 'Clubhouse, Riverfront Promenade, 24/7 Gated Security',
    description: 'Approved residential floor plans alongside completed model flat interior photography in Vadodara.',
    imageUrl: '/gallery/floor-plan.jpg',
    imageUrls: ['/gallery/floor-plan.jpg', '/gallery/interior-living.jpg', '/gallery/rooftop-lounge.jpg'],
    date: '2026-12-18',
  },
  {
    id: 9,
    title: 'Riverside Residency — Rooftop Terrace & Lifestyle Views',
    project: 'Riverside Residency',
    tag: 'Rooftop Views',
    price: 'Included Amenity',
    area: '3,600 Sq.Ft. Terrace Club',
    amenities: 'Landscaped Terrace Seating, Pergola Walkways, Pergola Lounge',
    description: 'Completed rooftop lounge deck and project brochure highlights for Riverside Residency.',
    imageUrl: '/gallery/rooftop-lounge.jpg',
    imageUrls: ['/gallery/rooftop-lounge.jpg', '/gallery/residences-brochure.webp'],
    date: '2026-12-19',
  },
  {
    id: 10,
    title: 'Highway Extension NH-48 — Main Alignment & Road Views',
    project: 'Highway Extension NH-48',
    tag: 'Road Views',
    price: '₹120.0L Highway Package',
    area: '18.5 km Four-Lane Stretch',
    amenities: 'Divided Median Barriers, Asphalt Wearing Course, High-Mast Lighting',
    description: 'Multi-angle highway corridor road views, bulldozer subgrade grading, and loaded dump truck haulage along NH-48 in Rajkot.',
    imageUrl: '/gallery/highway-road.jpg',
    imageUrls: ['/gallery/highway-road.jpg', '/equipment/bulldozer-1.jpg', '/equipment/dump-truck-1.jpg'],
    date: '2026-12-27',
  },
  {
    id: 11,
    title: 'Highway Extension NH-48 — Culvert & Concrete Batch Infrastructure',
    project: 'Highway Extension NH-48',
    tag: 'Infrastructure',
    price: 'Bridge & Culvert Works',
    area: 'Chainage Km 12–18',
    amenities: 'Stormwater Box Culverts, Excavator Fleet, Ready-Mix Supply',
    description: 'Active drainage culvert trenching and concrete delivery fleet supporting Highway Extension NH-48.',
    imageUrl: '/equipment/excavator-2.jpg',
    imageUrls: ['/equipment/excavator-2.jpg', '/equipment/mixer-1.jpg'],
    date: '2026-12-26',
  },
];

function loadJson(key, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(fallback)) return Array.isArray(raw) && raw.length > 0 ? raw : fallback;
    return raw && typeof raw === 'object' ? raw : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function isMissingRelationError(err) {
  const code = err?.code || '';
  const msg = String(err?.message || '').toLowerCase();
  return code === '42P01' || msg.includes('does not exist') || msg.includes('schema cache');
}

function saveUserCreatedTimestamp(email, isoString) {
  if (!email) return;
  const hist = loadJson(USER_HISTORY_KEY, {});
  if (!hist[email.toLowerCase()]) {
    hist[email.toLowerCase()] = isoString;
    saveJson(USER_HISTORY_KEY, hist);
  }
}

// Strict bidirectional DB mappers
const mapProjectTypeFromDb = (row) => ({
  id: row.type_id,
  name: row.type_name,
  description: row.description || '',
  isActive: row.is_active !== false,
  createdAt: row.created_at || '',
});

const mapProjectFromDb = (row) => {
  const budget = Number(row.total_budget) || 0;
  const spent = Number(row.spent_amount) || 0;
  return {
    id: row.project_id,
    companyId: row.company_id || 1,
    name: row.title,
    type: row.project_type || 'Residential',
    status: row.project_status || 'Planning',
    site: row.site_location || 'Ahmedabad',
    progress: Number(row.progress_percent) || 0,
    pm: row.project_manager || 'Heet Gohil',
    startDate: row.start_date || '',
    endDate: row.end_date || '',
    budget,
    spent,
    client: row.client_name || '-',
  };
};

const mapProjectTaskFromDb = (row) => ({
  id: row.task_id,
  projectId: row.project_id,
  name: row.task_name,
  phase: row.phase || 'Execution',
  assignee: row.assignee || 'Unassigned',
  startDate: row.start_date || '',
  endDate: row.end_date || '',
  progress: Number(row.progress_percent) || 0,
  status: row.task_status || 'Pending',
  priority: row.priority || 'Medium',
  dependency: row.dependency_task || '',
  notes: row.notes || '',
  updatedAt: row.updated_at || '',
});

const normalizeIssueItem = (i) => ({
  ...i,
  description: i.description || '',
  category: i.category || 'Structural',
  severity: i.severity || 'Medium',
  status: i.status || 'Open',
  project: i.project || 'General',
  location: i.location || '',
  reporter: i.reporter || 'Staff',
  reporterRole: i.reporterRole || 'civil',
  assignedDept: i.assignedDept || (i.category === 'Safety' ? 'safety' : i.category === 'Equipment' || i.category === 'Material' ? 'material' : 'civil'),
  assignedTo: i.assignedTo || 'Unassigned',
  dueDate: i.dueDate || '',
  resolutionNote: i.resolutionNote || '',
  date: i.date || new Date().toISOString().split('T')[0],
  auditLogs: Array.isArray(i.auditLogs) && i.auditLogs.length > 0
    ? i.auditLogs
    : [{
        id: `init-${i.id}`,
        action: 'Reported',
        summary: `Issue logged as ${i.severity || 'Medium'} severity`,
        performedBy: i.reporter || 'System',
        role: i.reporterRole || 'civil',
        timestamp: i.date ? `${i.date}T09:00:00.000Z` : new Date().toISOString(),
      }],
});

const mapIssueFromDb = (row) => normalizeIssueItem({
  id: row.issue_id,
  title: row.title,
  description: row.description || '',
  category: row.category || 'Structural',
  severity: row.severity || 'Medium',
  status: row.issue_status || 'Open',
  project: row.project_name || 'General',
  location: row.site_location || '',
  reporter: row.reporter_name || 'Staff',
  reporterRole: row.reporter_role || 'pm',
  assignedDept: row.assigned_department || 'civil',
  assignedTo: row.assigned_to || 'Unassigned',
  dueDate: row.due_date || '',
  resolutionNote: row.resolution_note || '',
  auditLogs: Array.isArray(row.audit_logs) ? row.audit_logs : [],
  date: row.reported_date || new Date().toISOString().split('T')[0],
  updatedAt: row.updated_at || '',
});

const mapInventoryFromDb = (row) => ({
  id: row.inventory_id,
  name: row.material_name,
  category: row.category || 'Other',
  unit: row.unit || 'Units',
  qty: Number(row.quantity) || 0,
  minQty: Number(row.min_quantity) || 0,
  price: Number(row.unit_price) || 0,
  supplier: row.supplier || '-',
  location: row.site_location || 'Central Store',
  updatedAt: row.updated_at || '',
});

const mapEquipmentTypeFromDb = (row) => ({
  id: row.type_id,
  name: row.type_name,
  description: row.description || '',
  isActive: row.is_active !== false,
  createdAt: row.created_at || '',
});

const sanitizeImageUrl = (raw) => {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || /^javascript:/i.test(trimmed)) return '';
  return trimmed;
};

const normalizeEquipmentImages = (imageUrlsInput, legacyImageUrl = '') => {
  const collected = [];
  const pushVal = (val) => {
    if (Array.isArray(val)) {
      val.forEach(pushVal);
      return;
    }
    if (typeof val !== 'string') return;
    const trimmed = val.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          parsed.forEach(pushVal);
          return;
        }
      } catch { /* treat as plain string */ }
    }
    const clean = sanitizeImageUrl(trimmed);
    if (clean && !collected.includes(clean)) {
      collected.push(clean);
    }
  };
  pushVal(imageUrlsInput);
  pushVal(legacyImageUrl);
  return {
    imageUrls: collected,
    imageUrl: collected[0] || '',
  };
};

const mapEquipmentFromDb = (row) => {
  const name = row.equipment_name;
  const type = row.equipment_type || 'Machinery';
  const physicalLocation = row.physical_location || 'Central Yard';
  const status = row.operational_status || 'Operational';
  const { imageUrls, imageUrl } = normalizeEquipmentImages(row.image_urls, row.image_url);
  return {
    id: row.equipment_id,
    name,
    type,
    physicalLocation,
    status,
    project: row.assigned_project || '-',
    operator: row.operator_name || '-',
    lastService: row.last_service_date || '',
    imageUrl,
    imageUrls,
    updatedAt: row.updated_at || '',
  };
};

const mapChecklistFromDb = (row) => ({
  id: row.checklist_id,
  category: row.category,
  item: row.rule_name,
  description: row.description || '',
  critical: Boolean(row.critical),
  checked: row.compliance_status === 'Complied',
  complianceStatus: row.compliance_status,
  auditDate: row.audit_date || (row.updated_at ? String(row.updated_at).slice(0, 10) : new Date().toISOString().split('T')[0]),
  createdByName: row.created_by_name || 'System',
  createdByRole: row.created_by_role || 'safety',
  createdByEmail: row.created_by_email || '',
  updatedAt: row.updated_at || '',
});

const mapWorkerFromDb = (row) => ({
  id: row.worker_id,
  name: row.name,
  trade: row.fild,
  address: row.address,
  phone: row.contact_no,
  daily: 700,
  status: 'Active',
  supervisor: 'Nishchay Patel',
  attendance: 22,
});

const mapPaymentFromDb = (row) => ({
  id: row.payment_id,
  invoice: row.invoice_no,
  party: row.party_name,
  location: row.project_location || 'Central Office',
  amount: Number(row.amount) || 0,
  date: row.payment_date,
  mode: row.payment_mode,
  status: row.payment_status,
});

const mapApprovalFromDb = (row) => ({
  id: row.approval_id,
  product: row.product_name,
  vendor: row.vendor_name,
  category: row.category,
  qty: Number(row.quantity) || 0,
  price: Number(row.unit_price) || 0,
  equipment: row.linked_equipment || '',
  status: row.approval_status || 'Pending',
  requestedAt: row.requested_at || '',
});

const mapAmenityFromDb = (row) => ({
  id: row.amenity_id,
  name: row.amenity_name,
  location: row.site_location,
  type: row.amenity_type,
  capacity: Number(row.capacity) || 0,
  status: row.amenity_status,
});

const mapInfraFromDb = (row) => ({
  id: row.infra_id,
  name: row.infra_name,
  site: row.site_location,
  type: row.infra_type,
  contractor: row.contractor,
  status: row.infra_status,
});

const mapSlotFromDb = (row) => ({
  id: row.slot_id,
  date: row.slot_date,
  timeFrom: row.time_from,
  timeTo: row.time_to,
  capacity: Number(row.capacity) || 1,
  type: row.slot_type || 'Site Visit',
  project: row.project_name || 'General',
  requestedBy: row.requested_by || '',
  requestedEmail: row.requested_email || '',
  notes: row.notes || '',
  status: row.slot_status || 'Approved',
});

const mapGalleryFromDb = (row) => {
  const { imageUrls, imageUrl } = normalizeEquipmentImages(row.image_urls, row.image_url || '/gallery/front-elevation.jpg');
  return {
    id: row.media_id,
    title: row.title || 'Project Photo',
    project: row.project_name || 'Skyline Tower Phase-1',
    tag: row.media_tag || 'Infrastructure',
    price: row.price_label || '',
    area: row.area_label || '',
    amenities: row.amenities_text || '',
    description: row.description || '',
    imageUrl: imageUrl || '/gallery/front-elevation.jpg',
    imageUrls: imageUrls.length > 0 ? imageUrls : ['/gallery/front-elevation.jpg'],
    date: row.uploaded_date ? String(row.uploaded_date).slice(0, 10) : '2026-12-09',
  };
};

const mapEnquiryFromDb = (row) => ({
  id: row.enquiry_id,
  name: row.client_name,
  email: row.email,
  phone: row.phone,
  type: row.enquiry_type,
  project: row.project_name || '-',
  budget: row.budget_range || '-',
  msg: row.message,
  date: row.enquiry_date,
  status: row.enquiry_status || 'New',
  seen: Boolean(row.is_seen || ['Seen', 'Contacted', 'Resent', 'Closed'].includes(row.enquiry_status)),
  seenAt: row.seen_at || null,
  resentCount: Number(row.resent_count) || 0,
  lastResentAt: row.last_resent_at || null,
  updatedAt: row.updated_at || null,
});

const mapAppointmentFromDb = (row) => ({
  id: row.appointment_id,
  name: row.client_name || 'Client',
  email: row.client_email || '',
  slotId: row.slot_id || null,
  project: row.project_name || '-',
  date: row.appointment_date,
  time: row.slot_time || '10:00 AM',
  type: row.appointment_type || 'Site Visit',
  notes: row.notes || '',
  decisionNote: row.decision_note || '',
  status: row.appointment_status || 'Pending',
  updatedAt: row.updated_at || null,
});

const mapSalaryFromDb = (row) => applyCustomRoleMetadata({
  id: row.salary_id,
  name: row.employee_name,
  email: row.email || '',
  role: row.role || 'civil',
  month: row.salary_month,
  base: Number(row.base_salary) || 0,
  allowance: Number(row.bonus_allowance) || 0,
  deduction: Number(row.deduction) || 0,
  status: row.payment_status || 'Pending',
  autoGenerated: Boolean(row.auto_generated),
});

const mapCompanyFromDb = (row) => ({
  company_id: row.company_id,
  id: row.company_id,
  name: row.company_name,
  tagline: row.tagline || '',
  registration_no: row.registration_no,
  email: row.email,
  phone: row.contact_no,
  address: row.address,
  website: row.website || '',
  gst: row.gst_no || row.registration_no || '',
  pan: row.pan_no || '',
  founded: row.founded_year || '2026',
});

const mapBranchFromDb = (row) => ({
  id: row.branch_id,
  companyId: row.company_id || 1,
  name: row.branch_name,
  type: row.branch_type || 'Branch Office',
  address: row.address,
  head: row.branch_head,
  phone: row.phone,
  email: row.email || '',
});

const mapVendorFromDb = (row) => ({
  id: row.vendor_id,
  name: row.vendor_name,
  category: row.category || 'Material',
  contactPerson: row.contact_person,
  phone: row.phone,
  email: row.email,
  gst: row.gst_no || '',
  site: row.site_location || 'Ahmedabad',
  status: row.vendor_status || 'Active',
});

const mapAlertFromDb = (row) => ({
  id: row.alert_id,
  title: row.alert_title,
  description: row.alert_description,
  category: row.category || 'General',
  serviceType: row.service_type || 'Email Notification',
  severity: row.severity || 'Medium',
  targetRole: row.target_role || 'admin',
  enabled: Boolean(row.is_enabled),
});

export function AppProvider({ children }) {
  const syncedTablesRef = useRef({});
  const { user, showToast } = useAuth();
  const [projects, setProjects] = useState(PROJECTS);
  const [projectTypes, setProjectTypes] = useState(() => loadJson(PROJECT_TYPES_STORAGE_KEY, INITIAL_PROJECT_TYPES));
  const [equipmentTypes, setEquipmentTypes] = useState(() => loadJson(EQUIPMENT_TYPES_STORAGE_KEY, INITIAL_EQUIPMENT_TYPES));
  const [inventory, setInventory] = useState(INVENTORY);
  const [equipment, setEquipment] = useState(() =>
    EQUIPMENT.map(e => {
      const { imageUrls, imageUrl } = normalizeEquipmentImages(e.imageUrls, e.imageUrl);
      return { ...e, imageUrl, imageUrls };
    })
  );
  const [attendance, setAttendance] = useState(ATTENDANCE);
  const [teamAttendance, setTeamAttendance] = useState(() => loadJson(TEAM_ATTENDANCE_STORAGE_KEY, {}));
  const [approvalRequests, setApprovalRequests] = useState(() => loadJson(APPROVAL_REQUESTS_STORAGE_KEY, INITIAL_APPROVAL_REQUESTS));
  const [chatMessages, setChatMessages] = useState(() => loadJson(CHAT_MESSAGES_STORAGE_KEY, INITIAL_CHAT_MESSAGES));
  const [inspections, setInspections] = useState(() => loadJson(INSPECTIONS_STORAGE_KEY, INITIAL_INSPECTIONS));
  const [inspectionZones, setInspectionZones] = useState(() => loadJson(INSPECTION_ZONES_STORAGE_KEY, INITIAL_INSPECTION_ZONES));
  const [projectUpdates, setProjectUpdates] = useState(() => loadJson(PROJECT_UPDATES_STORAGE_KEY, INITIAL_PROJECT_UPDATES));
  const [checklist, setChecklist] = useState(() => {
    const seedDates = ['2026-12-27', '2026-12-26', '2026-12-23', '2026-12-18', '2026-12-15', '2026-12-11', '2026-12-09', '2026-12-04', '2026-12-02', '2026-11-25', '2026-11-18', '2026-11-10'];
    return SAFETY_CHECKLIST.map((i, idx) => ({
      ...i,
      description: i.description || 'Mandatory site compliance verification guideline',
      checked: idx < 9,
      complianceStatus: idx < 9 ? 'Complied' : 'Under Review',
      auditDate: seedDates[idx % seedDates.length],
      createdByName: idx % 3 === 0 ? 'Heet Gohil' : 'Yash Sharma',
      createdByRole: idx % 3 === 0 ? 'admin' : 'safety',
      createdByEmail: idx % 3 === 0 ? 'heetgohil12345@gmail.com' : 'yash@safety.infratrack.in',
    }));
  });
  const [safetyAuditLogs, setSafetyAuditLogs] = useState(() => loadJson(SAFETY_AUDIT_LOGS_STORAGE_KEY, INITIAL_SAFETY_AUDIT_LOGS));
  const [enquiries, setEnquiries] = useState(() => loadJson(ENQUIRIES_STORAGE_KEY, ENQUIRIES));
  const [appointments, setAppointments] = useState(() => loadJson(APPOINTMENTS_STORAGE_KEY, APPOINTMENTS));
  const [issues, setIssues] = useState(() => loadJson(ISSUES_STORAGE_KEY, ISSUES).map(normalizeIssueItem));
  const [issueNotifications, setIssueNotifications] = useState(() => loadJson(ISSUE_NOTIFS_STORAGE_KEY, []));
  const [workers, setWorkers] = useState(() => loadJson(WORKERS_STORAGE_KEY, WORKERS));
  const [workerLogs, setWorkerLogs] = useState(() => loadJson(WORKER_LOGS_STORAGE_KEY, INITIAL_WORKER_LOGS));
  const [purchaseOrders, setPurchaseOrders] = useState(() => loadJson(PURCHASE_ORDERS_STORAGE_KEY, INITIAL_PURCHASE_ORDERS));
  const [salaries, setSalaries] = useState(() => loadJson(SALARIES_STORAGE_KEY, SALARIES));
  const [salaryHistory, setSalaryHistory] = useState(() => loadJson(SALARY_AUDIT_LOG_KEY, []));
  const [users, setUsers] = useState(USERS);
  const [customRoles, setCustomRoles] = useState(() => loadCustomRoleTypes());
  const [userHistory, setUserHistory] = useState(() => loadJson(USER_AUDIT_LOG_KEY, []));
  const [galleries, setGalleries] = useState(() =>
    loadJson(GALLERY_STORAGE_KEY, INITIAL_GALLERY).map(g => {
      const { imageUrls, imageUrl } = normalizeEquipmentImages(g.imageUrls, g.imageUrl);
      return { ...g, imageUrl: imageUrl || g.imageUrl || '/gallery/front-elevation.jpg', imageUrls: imageUrls.length > 0 ? imageUrls : [g.imageUrl || '/gallery/front-elevation.jpg'] };
    })
  );
  const [payments, setPayments] = useState(() => loadJson(PAYMENTS_STORAGE_KEY, INITIAL_PAYMENTS));
  const [productApprovals, setProductApprovals] = useState(INITIAL_APPROVALS);
  const [amenities, setAmenities] = useState(INITIAL_AMENITIES);
  const [infrastructure, setInfrastructure] = useState(INITIAL_INFRASTRUCTURE);
  const [slots, setSlots] = useState(() => loadJson(SLOTS_STORAGE_KEY, INITIAL_SLOTS));
  const [reportLogs, setReportLogs] = useState([]);
  const [workCompletion, setWorkCompletion] = useState(() => loadJson(WORK_COMPLETION_STORAGE_KEY, INITIAL_WORK_COMPLETION));
  const [materialConsumption, setMaterialConsumption] = useState(() => loadJson(MATERIAL_CONSUMPTION_STORAGE_KEY, INITIAL_MATERIAL_CONSUMPTION));
  const [communication, setCommunication] = useState([]);
  const [companies, setCompanies] = useState([{ id: 1, company_id: 1, ...COMPANY }]);
  const [branches, setBranches] = useState(INITIAL_BRANCHES);
  const activeBranchNames = useMemo(() => getActiveBranchNames(branches), [branches]);
  const [vendors, setVendors] = useState(INITIAL_VENDORS);
  const [systemAlerts, setSystemAlerts] = useState(INITIAL_SYSTEM_ALERTS);
  const [projectTasks, setProjectTasks] = useState(() => loadJson(PROJECT_TASKS_STORAGE_KEY, []));
  const [gantt] = useState(GANTT_DATA);
  const [loadingData, setLoadingData] = useState(false);

  const companyInfo = companies[0] || { id: 1, company_id: 1, ...COMPANY };

  const refreshAll = useCallback(async () => {
    if (!supabase || !user) return;
    setLoadingData(true);
    try {
      const [
        admRes, cliRes, cliProfRes, pmRes, mmRes, smRes, ceRes,
        wrkRes, cmpRes, projRes, galRes, wcRes,
        attRes, invRes, eqRes, chkRes, aptRes,
        commRes, payRes, salRes, appRes, ameRes, infRes, slotRes, enqRes, repRes,
        brRes, venRes, alrRes, ptRes, etRes, taskRes, issRes,
      ] = await Promise.all([
        supabase.from('admin').select('admin_id, name, email, contact_no'),
        supabase.from('client').select('client_id, name, email, contact_no, address'),
        supabase.from('profiles').select('id, name, email, contact_no, role, is_active').eq('role', 'client'),
        supabase.from('project_manager').select('*'),
        supabase.from('material_manager').select('*'),
        supabase.from('safety_manager').select('*'),
        supabase.from('civil_engineer').select('*'),
        supabase.from('worker').select('*').order('worker_id'),
        supabase.from('company_management').select('*').order('company_id'),
        supabase.from('project_management').select('*').order('project_id'),
        supabase.from('manage_galleries').select('*').order('media_id', { ascending: false }),
        supabase.from('work_completion').select('*').order('completion_id'),
        supabase.from('attendance').select('*').order('attendance_date'),
        supabase.from('manage_inventory').select('*').order('inventory_id'),
        supabase.from('equipment_status').select('*').order('equipment_id'),
        supabase.from('safety_checklist').select('*').order('checklist_id'),
        supabase.from('manage_appointments').select('*').order('appointment_id', { ascending: false }),
        supabase.from('communication').select('*').order('sent_at'),
        supabase.from('payment_details').select('*').order('payment_id', { ascending: false }),
        supabase.from('manage_salaries').select('*').order('salary_id', { ascending: false }),
        supabase.from('approval_of_products').select('*').order('approval_id', { ascending: false }),
        supabase.from('manage_amenities').select('*').order('amenity_id'),
        supabase.from('manage_infrastructure').select('*').order('infra_id'),
        supabase.from('manage_slots').select('*').order('slot_id'),
        supabase.from('manage_enquiries').select('*').order('enquiry_id', { ascending: false }),
        supabase.from('generate_reports').select('*').order('report_id', { ascending: false }).limit(25),
        supabase.from('company_branches').select('*').order('branch_id'),
        supabase.from('company_vendors').select('*').order('vendor_id'),
        supabase.from('system_alerts').select('*').order('alert_id'),
        supabase.from('project_types').select('*').order('type_id'),
        supabase.from('equipment_types').select('*').order('type_id'),
        supabase.from('project_tasks').select('*').order('start_date'),
        supabase.from('manage_issues').select('*').order('issue_id', { ascending: false }),
      ]);

      const userHistoryMap = loadJson(USER_HISTORY_KEY, {});
      const nowIso = new Date().toISOString();
      const withCreated = (u) => {
        const key = u.email?.toLowerCase();
        if (key && !userHistoryMap[key]) {
          userHistoryMap[key] = nowIso;
          saveUserCreatedTimestamp(key, nowIso);
        }
        return { ...u, createdAt: (key && userHistoryMap[key]) || nowIso };
      };

      const clientRows = cliRes.data || [];
      const seenClientEmails = new Set(clientRows.map(c => String(c.email || '').toLowerCase()).filter(Boolean));
      const extraProfileClients = (cliProfRes.data || [])
        .filter(p => p.is_active !== false && p.email && !seenClientEmails.has(String(p.email).toLowerCase()))
        .map(p => withCreated({
          id: `profile-client-${p.id}`,
          dbId: p.id,
          name: p.name || p.email.split('@')[0],
          email: p.email,
          role: 'client',
          avatar: (p.name?.[0] || p.email?.[0] || 'C').toUpperCase(),
          phone: p.contact_no || '',
          department: 'Client',
        }));

      const nextTeamFromDb = {};
      const mergeDbRecords = (rows, tableName, idCol, roleKey, recordsCol = 'attendance_records', nameCol = 'name') => {
        (rows || []).forEach(row => {
          const rid = row[idCol];
          if (rid == null) return;
          const mKey = `${tableName}:${rid}`;
          const recs = Array.isArray(row[recordsCol]) ? row[recordsCol] : [];
          recs.forEach(r => {
            if (!r?.date) return;
            if (!nextTeamFromDb[mKey]) nextTeamFromDb[mKey] = {};
            nextTeamFromDb[mKey][r.date] = {
              ...r,
              role: r.role || roleKey,
              entityTable: tableName,
              entityId: rid,
              name: r.name || row[nameCol] || '',
              email: r.email || row.email || '',
            };
          });
          if (row.last_attendance_date) {
            if (!nextTeamFromDb[mKey]) nextTeamFromDb[mKey] = {};
            if (!nextTeamFromDb[mKey][row.last_attendance_date]) {
              nextTeamFromDb[mKey][row.last_attendance_date] = {
                date: row.last_attendance_date,
                status: row.last_attendance_status || 'Present',
                checkIn: row.last_check_in || null,
                checkOut: row.last_check_out || null,
                role: roleKey,
                entityTable: tableName,
                entityId: rid,
                name: row[nameCol] || '',
                email: row.email || '',
                via: 'database',
              };
            }
          }
        });
      };
      mergeDbRecords(pmRes.data, 'project_manager', 'pm_id', 'pm', 'attendance_records', 'name');
      mergeDbRecords(ceRes.data, 'civil_engineer', 'ce_id', 'civil', 'attendance_records', 'name');
      mergeDbRecords(mmRes.data, 'material_manager', 'mm_id', 'material', 'attendance_records', 'name');
      mergeDbRecords(smRes.data, 'safety_manager', 'sm_id', 'safety', 'attendance_records', 'name');
      mergeDbRecords(wrkRes.data, 'worker', 'worker_id', 'worker', 'attendance_records', 'name');
      mergeDbRecords(eqRes.data, 'equipment_status', 'equipment_id', 'operator', 'operator_attendance_records', 'operator_name');

      if (Object.keys(nextTeamFromDb).length > 0) {
        setTeamAttendance(prev => {
          const merged = { ...prev };
          Object.entries(nextTeamFromDb).forEach(([k, dateMap]) => {
            merged[k] = { ...(merged[k] || {}), ...dateMap };
          });
          saveJson(TEAM_ATTENDANCE_STORAGE_KEY, merged);
          return merged;
        });
      }

      const allUsers = [
        ...(admRes.data || []).map(u => withCreated({ id: `admin-${u.admin_id}`, dbId: u.admin_id, name: u.name, email: u.email, role: 'admin', avatar: u.name?.[0] || 'A', phone: u.contact_no, department: 'Administration' })),
        ...(pmRes.data || []).map(u => withCreated({ id: `pm-${u.pm_id}`, dbId: u.pm_id, name: u.name, email: u.email, role: 'pm', avatar: u.name?.[0] || 'P', phone: u.contact_no, department: 'Project Management' })),
        ...(ceRes.data || []).map(u => withCreated({ id: `ce-${u.ce_id}`, dbId: u.ce_id, name: u.name, email: u.email, role: 'civil', avatar: u.name?.[0] || 'C', phone: u.contact_no, department: 'Civil Engineering' })),
        ...(mmRes.data || []).map(u => withCreated({ id: `mm-${u.mm_id}`, dbId: u.mm_id, name: u.name, email: u.email, role: 'material', avatar: u.name?.[0] || 'M', phone: u.contact_no, department: 'Material & Equipment' })),
        ...(smRes.data || []).map(u => withCreated({ id: `sm-${u.sm_id}`, dbId: u.sm_id, name: u.name, email: u.email, role: 'safety', avatar: u.name?.[0] || 'S', phone: u.contact_no, department: 'Safety Management' })),
        ...clientRows.map(u => withCreated({ id: `client-${u.client_id}`, dbId: u.client_id, name: u.name, email: u.email, role: 'client', avatar: u.name?.[0] || 'L', phone: u.contact_no, department: 'Client' })),
        ...extraProfileClients,
      ].map(applyCustomRoleMetadata);
      if (allUsers.length > 0) {
        setUsers(allUsers);
        setUserHistory(prev => {
          const existingEmails = new Set(prev.map(h => h.email?.toLowerCase()));
          const missing = allUsers
            .filter(u => u.email && !existingEmails.has(u.email.toLowerCase()))
            .map(u => ({
              id: `sync-${u.id}`,
              action: 'Created',
              name: u.name,
              email: u.email,
              role: u.role,
              performedBy: 'Supabase Auth',
              timestamp: u.createdAt || nowIso,
            }));
          if (missing.length === 0) return prev;
          const next = [...missing, ...prev].slice(0, 200);
          saveJson(USER_AUDIT_LOG_KEY, next);
          return next;
        });
      }

      const applySync = (key, res, mapper, setter) => {
        if (res.error || !Array.isArray(res.data)) return;
        if (res.data.length > 0 || syncedTablesRef.current[key]) {
          syncedTablesRef.current[key] = true;
          setter(res.data.map(mapper));
        }
      };

      applySync('companies', cmpRes, mapCompanyFromDb, setCompanies);
      applySync('branches', brRes, mapBranchFromDb, setBranches);
      applySync('vendors', venRes, mapVendorFromDb, setVendors);
      applySync('systemAlerts', alrRes, mapAlertFromDb, setSystemAlerts);
      applySync('projectTypes', ptRes, mapProjectTypeFromDb, (list) => {
        setProjectTypes(list);
        saveJson(PROJECT_TYPES_STORAGE_KEY, list);
      });
      applySync('equipmentTypes', etRes, mapEquipmentTypeFromDb, (list) => {
        setEquipmentTypes(list);
        saveJson(EQUIPMENT_TYPES_STORAGE_KEY, list);
      });
      applySync('projects', projRes, mapProjectFromDb, setProjects);
      applySync('projectTasks', taskRes, mapProjectTaskFromDb, (list) => {
        setProjectTasks(list);
        saveJson(PROJECT_TASKS_STORAGE_KEY, list);
      });
      applySync('issues', issRes, mapIssueFromDb, (list) => {
        setIssues(list);
        saveJson(ISSUES_STORAGE_KEY, list);
      });
      applySync('inventory', invRes, mapInventoryFromDb, setInventory);
      applySync('equipment', eqRes, mapEquipmentFromDb, setEquipment);
      applySync('checklist', chkRes, mapChecklistFromDb, setChecklist);
      applySync('payments', payRes, mapPaymentFromDb, (list) => {
        setPayments(list);
        saveJson(PAYMENTS_STORAGE_KEY, list);
      });
      applySync('salaries', salRes, mapSalaryFromDb, (list) => {
        setSalaries(list);
        saveJson(SALARIES_STORAGE_KEY, list);
      });
      applySync('approvals', appRes, mapApprovalFromDb, setProductApprovals);
      applySync('amenities', ameRes, mapAmenityFromDb, setAmenities);
      applySync('infrastructure', infRes, mapInfraFromDb, setInfrastructure);
      applySync('slots', slotRes, mapSlotFromDb, (list) => {
        setSlots(list);
        saveJson(SLOTS_STORAGE_KEY, list);
      });
      if (!repRes.error && repRes.data) setReportLogs(repRes.data);
      if (!wcRes.error && wcRes.data?.length) setWorkCompletion(wcRes.data);
      if (!commRes.error && commRes.data?.length) setCommunication(commRes.data);
      if (!wrkRes.error && wrkRes.data?.length) setWorkers(wrkRes.data.map(mapWorkerFromDb));

      if (!galRes.error && galRes.data?.length) {
        const mapped = galRes.data.map(mapGalleryFromDb);
        setGalleries(mapped);
        saveJson(GALLERY_STORAGE_KEY, mapped);
      }

      if (!enqRes.error && enqRes.data?.length) {
        const mapped = enqRes.data.map(mapEnquiryFromDb);
        setEnquiries(mapped);
        saveJson(ENQUIRIES_STORAGE_KEY, mapped);
      }

      if (!aptRes.error && aptRes.data?.length) {
        const mapped = aptRes.data.map(mapAppointmentFromDb);
        setAppointments(mapped);
        saveJson(APPOINTMENTS_STORAGE_KEY, mapped);
      }

      if (!attRes.error && attRes.data?.length) {
        setAttendance(attRes.data.map(a => ({
          id: a.attendance_id,
          date: a.attendance_date,
          present: a.status ? 1 : 0,
          absent: a.status ? 0 : 1,
          late: a.half_day ? 1 : 0,
          total: 1,
          ...a,
        })));
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to load cloud data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (user && supabase) {
      refreshAll();
    }
  }, [user, refreshAll]);

  // Bidirectional Supabase Realtime listeners across core modules
  useEffect(() => {
    if (!supabase || !user) return;
    const channel = supabase
      .channel('infratrack-core-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_types' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'equipment_types' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_management' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_tasks' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_issues' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_inventory' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'equipment_status' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_details' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_salaries' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_management' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_branches' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_vendors' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'system_alerts' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_galleries' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_enquiries' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_appointments' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manage_slots' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'staff_management' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_manager' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'civil_engineer' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'material_manager' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'safety_manager' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'client' }, () => refreshAll())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refreshAll]);

  const appendSalaryAudit = useCallback((action, s) => {
    const base = Number(s.base) || 0;
    const bonus = Number(s.allowance ?? s.bonus) || 0;
    const deduction = Number(s.deduction) || 0;
    const entry = {
      id: `${action}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      name: s.name || 'Employee',
      role: s.role || 'civil',
      roleLabel: s.roleLabel || '',
      month: s.month || '',
      base,
      bonus,
      deduction,
      netPay: base + bonus - deduction,
      performedBy: user?.name || 'Admin',
      timestamp: new Date().toISOString(),
    };
    setSalaryHistory(prev => {
      const next = [entry, ...prev].slice(0, 200);
      saveJson(SALARY_AUDIT_LOG_KEY, next);
      return next;
    });
  }, [user]);

  const clearSalaryHistory = () => {
    setSalaryHistory([]);
    saveJson(SALARY_AUDIT_LOG_KEY, []);
  };

  const runMonthlyAutoSalary = useCallback((staffList = users, forceRun = false) => {
    const now = new Date();
    let payrollEnabled = true;
    let payrollDay = 7;
    try {
      const savedSettings = JSON.parse(localStorage.getItem('infratrack_system_settings_v1') || 'null');
      if (savedSettings?.workflows) {
        if (savedSettings.workflows.autoPayrollEnabled === false) payrollEnabled = false;
        const d = Number(savedSettings.workflows.autoPayrollDay);
        if (Number.isFinite(d) && d >= 1 && d <= 28) payrollDay = d;
      }
    } catch { /* fallback to defaults */ }

    if (!forceRun && (!payrollEnabled || now.getDate() < payrollDay)) return 0;

    const currentMonth = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const profiles = loadJson(SALARY_PROFILES_KEY, {});
    const defaultBaseByRole = { admin: 75000, pm: 65000, civil: 52000, material: 48000, safety: 45000 };

    let addedCount = 0;
    const createdEntries = [];
    setSalaries(prev => {
      const next = [...prev];
      staffList
        .filter(u => u.role && u.role !== 'client')
        .forEach(u => {
          const prof = profiles[u.email?.toLowerCase()] || {};
          if (prof.autoSalary === false) return;
          const alreadyExists = next.some(
            s => s.name?.toLowerCase() === u.name?.toLowerCase() && s.month === currentMonth
          );
          if (!alreadyExists) {
            addedCount += 1;
            const rec = {
              id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: u.name,
              email: u.email,
              role: u.role,
              customRole: u.customRole || '',
              roleLabel: u.roleLabel || getRoleConfig(u.role).label,
              base: Number(prof.base) || defaultBaseByRole[u.role] || 45000,
              allowance: Number(prof.bonus ?? prof.allowance) || 5000,
              deduction: Number(prof.deduction) || 1500,
              month: currentMonth,
              status: 'Paid',
              autoGenerated: true,
            };
            next.unshift(rec);
            createdEntries.push(rec);
          }
        });
      saveJson(SALARIES_STORAGE_KEY, next);
      return next;
    });
    createdEntries.forEach(rec => appendSalaryAudit('Auto-Credited (7th)', rec));
    return addedCount;
  }, [users, appendSalaryAudit]);

  useEffect(() => {
    if (users.length > 0) {
      runMonthlyAutoSalary(users, false);
    }
  }, [users, runMonthlyAutoSalary]);

  const ROLE_TABLE_MAP = {
    admin: { table: 'admin', idCol: 'admin_id' },
    pm: { table: 'project_manager', idCol: 'pm_id' },
    civil: { table: 'civil_engineer', idCol: 'ce_id' },
    material: { table: 'material_manager', idCol: 'mm_id' },
    safety: { table: 'safety_manager', idCol: 'sm_id' },
    client: { table: 'client', idCol: 'client_id' },
  };

  const appendUserAudit = (action, targetUser) => {
    const entry = {
      id: `${action}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      name: targetUser.name || 'User',
      email: targetUser.email || '',
      role: targetUser.role || 'client',
      roleLabel: targetUser.roleLabel || '',
      performedBy: user?.name || 'Admin',
      timestamp: new Date().toISOString(),
    };
    setUserHistory(prev => {
      const next = [entry, ...prev].slice(0, 200);
      saveJson(USER_AUDIT_LOG_KEY, next);
      return next;
    });
  };

  const clearUserHistory = () => {
    setUserHistory([]);
    saveJson(USER_AUDIT_LOG_KEY, []);
  };

  const addCustomRoleType = ({ label, portalRole = 'civil', department = '' }) => {
    if (user?.role !== 'admin') {
      showToast?.('Only the Administrator can define custom role types.', 'error');
      return { ok: false, error: 'Admin permission required.' };
    }
    const cleanLabel = String(label || '').trim().replace(/\s+/g, ' ');
    if (!isAlphabeticalName(cleanLabel) || cleanLabel.length < 2) {
      const msg = 'Custom Role Name must be at least 2 alphabetical characters (A–Z and spaces only).';
      showToast?.(msg, 'error');
      return { ok: false, error: msg };
    }
    if (!isValidRole(portalRole)) {
      const msg = 'Please select a valid portal access level for this custom role.';
      showToast?.(msg, 'error');
      return { ok: false, error: msg };
    }
    const cleanDept = String(department || cleanLabel).trim().replace(/\s+/g, ' ');
    if (!isAlphabeticalName(cleanDept)) {
      const msg = 'Department must contain alphabetical characters only (A–Z and spaces).';
      showToast?.(msg, 'error');
      return { ok: false, error: msg };
    }
    const key = buildCustomRoleKey(cleanLabel);
    const allExisting = getAllRoleOptions(customRoles);
    if (allExisting.some(r => r.key === key || r.label.toLowerCase() === cleanLabel.toLowerCase())) {
      const msg = `Role "${cleanLabel}" already exists.`;
      showToast?.(msg, 'error');
      return { ok: false, error: msg };
    }
    const newRole = {
      key,
      label: cleanLabel,
      portalRole,
      department: cleanDept,
      emailTag: buildCustomEmailTag(cleanLabel) || portalRole,
      isCustom: true,
    };
    const next = [...customRoles, newRole];
    setCustomRoles(next);
    saveCustomRoleTypes(next);
    return { ok: true, role: newRole };
  };

  const deleteCustomRoleType = (roleKey) => {
    if (user?.role !== 'admin') {
      showToast?.('Only the Administrator can remove custom role types.', 'error');
      return;
    }
    const next = customRoles.filter(r => r.key !== roleKey);
    setCustomRoles(next);
    saveCustomRoleTypes(next);
    setUsers(prev => prev.map(u => {
      if (u.customRole !== roleKey) return u;
      saveUserCustomRoleForEmail(u.email, null);
      return { ...u, customRole: '', roleLabel: getRoleConfig(u.role).label };
    }));
  };

  // Staff / User RBAC CRUD (Admin only)
  const addUser = async (u) => {
    if (user?.role !== 'admin') {
      showToast?.('Only the Administrator can add users or grant access.', 'error');
      return { ok: false, error: 'Admin permission required.' };
    }
    const clean = sanitizeObject(u);
    const emailLower = (clean.email || '').trim().toLowerCase();
    const roleInfo = resolveRoleSelection(clean.customRole || clean.role, customRoles);
    if (!isAlphabeticalName(clean.name || '')) {
      showToast?.(ALPHA_NAME_ERROR, 'error');
      return { ok: false, error: ALPHA_NAME_ERROR };
    }
    if (!roleInfo) {
      showToast?.('Please select a valid user role.', 'error');
      return { ok: false, error: 'Invalid user role.' };
    }
    if (!isGmailAddress(emailLower)) {
      showToast?.(GMAIL_ONLY_ERROR, 'error');
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (clean.password !== undefined && (typeof clean.password !== 'string' || clean.password.length < 6)) {
      showToast?.('Password must be at least 6 characters.', 'error');
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (!isValidIndianPhone(clean.phone || '')) {
      showToast?.(PHONE_FORMAT_ERROR, 'error');
      return { ok: false, error: PHONE_FORMAT_ERROR };
    }
    const finalDept = (clean.department || roleInfo.department || '').trim();
    if (!isAlphabeticalName(finalDept)) {
      showToast?.(`Department: ${ALPHA_NAME_ERROR}`, 'error');
      return { ok: false, error: ALPHA_NAME_ERROR };
    }

    const assignedRole = roleInfo.portalRole;
    if (assignedRole !== 'client') {
      const baseNum = Number(u.baseSalary);
      const bonusNum = Number(u.bonus);
      const dedNum = Number(u.deduction);
      if (![baseNum, bonusNum, dedNum].every(n => Number.isFinite(n) && n >= 0)) {
        showToast?.('Salary Base, Bonus, and Deduction must be valid non-negative numbers.', 'error');
        return { ok: false, error: 'Invalid salary values.' };
      }
    }

    saveUserCustomRoleForEmail(emailLower, roleInfo.isCustom ? { ...roleInfo, department: finalDept } : null);
    const createdAt = new Date().toISOString();
    saveUserCreatedTimestamp(emailLower, createdAt);
    appendUserAudit('Created', { name: clean.name, email: emailLower, role: assignedRole, roleLabel: roleInfo.label });

    if (assignedRole !== 'client') {
      const salaryProfile = {
        base: Number(u.baseSalary) || 45000,
        bonus: Number(u.bonus) || 5000,
        deduction: Number(u.deduction) || 1500,
        autoSalary: u.autoSalary !== false,
      };
      const allProfiles = loadJson(SALARY_PROFILES_KEY, {});
      allProfiles[emailLower] = salaryProfile;
      saveJson(SALARY_PROFILES_KEY, allProfiles);

      const currentMonth = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
      setSalaries(prev => {
        const next = [
          {
            id: `sal-${Date.now()}`,
            name: clean.name,
            email: emailLower,
            role: assignedRole,
            customRole: roleInfo.isCustom ? roleInfo.key : '',
            roleLabel: roleInfo.label,
            base: salaryProfile.base,
            allowance: salaryProfile.bonus,
            deduction: salaryProfile.deduction,
            month: currentMonth,
            status: salaryProfile.autoSalary && new Date().getDate() >= 7 ? 'Paid' : 'Pending',
            autoGenerated: salaryProfile.autoSalary,
          },
          ...prev,
        ];
        saveJson(SALARIES_STORAGE_KEY, next);
        return next;
      });
    }

    const localUser = {
      id: `local-${Date.now()}`,
      name: clean.name,
      email: emailLower,
      role: assignedRole,
      customRole: roleInfo.isCustom ? roleInfo.key : '',
      roleLabel: roleInfo.label,
      avatar: (clean.name?.[0] || 'U').toUpperCase(),
      phone: clean.phone,
      department: finalDept,
      createdAt,
    };

    if (!supabase) {
      setUsers(prev => [...prev, localUser]);
      return { ok: true };
    }

    if (assignedRole !== 'client') {
      await supabase.from('staff_role_allowlist').upsert({ email: emailLower, role: assignedRole }, { onConflict: 'email' });
    }

    await supabase.from('staff_management').upsert({
      full_name: clean.name,
      email: emailLower,
      role: assignedRole,
      department: finalDept || getRoleConfig(assignedRole).department,
      contact_no: clean.phone || '0000000000',
      base_salary: Number(u.baseSalary) || 0,
      bonus: Number(u.bonus) || 0,
      deduction: Number(u.deduction) || 0,
    }, { onConflict: 'email' });

    const { data: existingProfile } = await supabase.from('profiles').select('id').eq('email', emailLower).maybeSingle();
    if (existingProfile?.id) {
      await supabase.from('profiles').update({
        name: clean.name,
        role: assignedRole,
        contact_no: clean.phone || '0000000000',
        department: finalDept,
        is_active: true,
        updated_at: new Date().toISOString(),
      }).eq('id', existingProfile.id);
    }

    const cfg = ROLE_TABLE_MAP[assignedRole] || ROLE_TABLE_MAP.client;
    const { error } = await supabase.from(cfg.table).upsert({
      ...(existingProfile?.id ? { auth_uid: existingProfile.id } : {}),
      name: clean.name,
      email: emailLower,
      contact_no: clean.phone || '0000000000',
    }, { onConflict: 'email' });

    if (error) {
      showToast?.(error.message, 'error');
      setUsers(prev => [...prev, localUser]);
      return { ok: false, error: error.message };
    }

    let authNote = '';
    if (clean.password) {
      const authRes = await provisionAuthAccount({
        name: clean.name,
        email: emailLower,
        password: clean.password,
        phone: clean.phone || '0000000000',
        roleTableCfg: cfg,
      });
      if (authRes.status === 'error') {
        showToast?.(`Directory saved, but Auth login failed: ${authRes.error}`, 'error');
        await refreshAll();
        return { ok: false, error: authRes.error };
      }
      if (authRes.note) authNote = authRes.note;
    }

    await refreshAll();
    return { ok: true, authNote };
  };

  async function provisionAuthAccount({ name, email, password, phone = '0000000000', roleTableCfg = null }) {
    const ephemeral = createEphemeralAuthClient();
    if (!ephemeral || !supabase) {
      return { status: 'error', error: 'Supabase Auth client unavailable.' };
    }
    const emailLower = (email || '').trim().toLowerCase();
    const { data, error } = await ephemeral.auth.signUp({
      email: emailLower,
      password,
      options: {
        data: { name, phone },
      },
    });

    if (error) {
      const msg = error.message || '';
      if (/already registered|already exists/i.test(msg)) {
        try {
          await supabase.rpc('confirm_staff_auth_email', { target_email: emailLower });
        } catch {
          // Ignore missing RPC
        }
        return {
          status: 'already_registered',
          note: 'Role synced. This Gmail already exists in Supabase Auth (user can sign in with their existing password, Google Sign-In, or Forgot Password).',
        };
      }
      return { status: 'error', error: msg || 'Failed to provision Supabase Auth login.' };
    }

    const authUid = data?.user?.id || null;
    if (authUid && roleTableCfg?.table) {
      await supabase.from(roleTableCfg.table).update({ auth_uid: authUid }).eq('email', emailLower);
    }

    if (data?.user && !data?.session) {
      const { error: rpcErr } = await supabase.rpc('confirm_staff_auth_email', { target_email: emailLower });
      if (rpcErr) {
        return {
          status: 'pending_confirmation',
          authUid,
          note: 'User created in Auth, but email confirmation is enabled in Supabase. Confirm via Gmail link or run schema.sql confirm_staff_auth_email().',
        };
      }
    }

    return { status: 'created', authUid };
  }

  const provisionUserAuth = async ({ name, email, password, role, phone }) => {
    if (user?.role !== 'admin') {
      showToast?.('Only the Administrator can activate user logins.', 'error');
      return { ok: false, error: 'Admin permission required.' };
    }
    const clean = sanitizeObject({ name, email, password, role, phone });
    const emailLower = (clean.email || '').trim().toLowerCase();
    if (!isGmailAddress(emailLower)) {
      showToast?.(GMAIL_ONLY_ERROR, 'error');
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (typeof clean.password !== 'string' || clean.password.length < 6) {
      showToast?.('Password must be at least 6 characters.', 'error');
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    const assignedRole = clean.role || 'client';
    if (assignedRole !== 'client') {
      await supabase.from('staff_role_allowlist').upsert({ email: emailLower, role: assignedRole }, { onConflict: 'email' });
    }
    const cfg = ROLE_TABLE_MAP[assignedRole] || ROLE_TABLE_MAP.client;
    const authRes = await provisionAuthAccount({
      name: clean.name || emailLower.split('@')[0],
      email: emailLower,
      password: clean.password,
      phone: clean.phone || '0000000000',
      roleTableCfg: cfg,
    });
    if (authRes.status === 'error') {
      showToast?.(authRes.error, 'error');
      return { ok: false, error: authRes.error };
    }
    await refreshAll();
    return { ok: true, authNote: authRes.note || '' };
  };

  const updateUser = async (id, patch) => {
    if (user?.role !== 'admin') {
      showToast?.('Only the Administrator can modify user roles or access.', 'error');
      return;
    }
    const clean = sanitizeObject(patch);
    const target = users.find(u => u.id === id);
    if (!target) return;

    const targetEmail = (target.email || '').trim().toLowerCase();
    const roleInfo = clean.role !== undefined
      ? resolveRoleSelection(clean.role, customRoles)
      : resolveRoleSelection(target.customRole || target.role, customRoles);
    const nextRole = roleInfo?.portalRole || target.role;
    if (isPrimaryAdminEmail(targetEmail) && nextRole !== 'admin') {
      showToast?.('Primary Admin account cannot be demoted.', 'error');
      return;
    }

    const nextCustomKey = roleInfo?.isCustom ? roleInfo.key : '';
    const nextRoleLabel = roleInfo?.label || getRoleConfig(nextRole).label;
    const nextName = clean.name || target.name;
    const nameChanged = Boolean(clean.name && clean.name !== target.name);
    const portalChanged = nextRole !== target.role;
    const roleChanged = portalChanged || nextCustomKey !== (target.customRole || '');
    const nextDept = roleChanged
      ? (clean.department || roleInfo?.department || getRoleConfig(nextRole).department)
      : (clean.department || target.department);

    if (clean.name !== undefined && !isAlphabeticalName(clean.name)) {
      showToast?.(ALPHA_NAME_ERROR, 'error');
      return;
    }
    if (clean.phone !== undefined && clean.phone !== '' && !isValidIndianPhone(clean.phone)) {
      showToast?.(PHONE_FORMAT_ERROR, 'error');
      return;
    }
    if (clean.department !== undefined && clean.department !== '' && !isAlphabeticalName(clean.department)) {
      showToast?.(`Department: ${ALPHA_NAME_ERROR}`, 'error');
      return;
    }

    saveUserCustomRoleForEmail(
      targetEmail,
      roleInfo?.isCustom ? { ...roleInfo, department: nextDept } : null
    );

    if (roleChanged || nameChanged) {
      setSalaries(prev => {
        const next = prev.map(s => {
          const matchesEmail = targetEmail && s.email?.toLowerCase() === targetEmail;
          const matchesName = !s.email && s.name?.toLowerCase() === target.name?.toLowerCase();
          if (!matchesEmail && !matchesName) return s;
          return {
            ...s,
            name: nextName,
            email: s.email || targetEmail,
            role: nextRole,
            customRole: nextCustomKey,
            roleLabel: nextRoleLabel,
          };
        });
        saveJson(SALARIES_STORAGE_KEY, next);
        return next;
      });
    }

    if (nameChanged) {
      setProjects(prev => prev.map(p => (p.pm === target.name ? { ...p, pm: nextName } : p)));
      setBranches(prev => prev.map(b => (b.head === target.name ? { ...b, head: nextName } : b)));
    }

    if (!supabase || !target?.dbId) {
      setUsers(prev => prev.map(u => (
        u.id === id
          ? { ...u, ...clean, name: nextName, role: nextRole, customRole: nextCustomKey, roleLabel: nextRoleLabel, department: nextDept }
          : u
      )));
      if (roleChanged) appendUserAudit('Role Changed', { name: nextName, email: target.email, role: nextRole, roleLabel: nextRoleLabel });
      return;
    }

    const oldCfg = ROLE_TABLE_MAP[target.role];
    const newCfg = ROLE_TABLE_MAP[nextRole];
    if (!oldCfg || !newCfg) return;

    if (portalChanged) {
      const { data: existingProfile } = await supabase.from('profiles').select('id').eq('email', targetEmail).maybeSingle();
      const { error: upsertErr } = await supabase.from(newCfg.table).upsert({
        ...(existingProfile?.id ? { auth_uid: existingProfile.id } : {}),
        name: clean.name || target.name,
        email: targetEmail,
        contact_no: clean.phone || target.phone || '0000000000',
      }, { onConflict: 'email' });
      if (upsertErr) { showToast?.(upsertErr.message, 'error'); return; }
      await supabase.from(oldCfg.table).delete().eq(oldCfg.idCol, target.dbId);
    } else {
      const { error } = await supabase.from(oldCfg.table).update({
        ...(clean.name ? { name: clean.name } : {}),
        ...(clean.phone ? { contact_no: clean.phone } : {}),
      }).eq(oldCfg.idCol, target.dbId);
      if (error) { showToast?.(error.message, 'error'); return; }
    }
    if (roleChanged) {
      appendUserAudit('Role Changed', { name: clean.name || target.name, email: targetEmail, role: nextRole, roleLabel: nextRoleLabel });
    }

    if (targetEmail) {
      await supabase.from('staff_management').update({
        ...(clean.name ? { full_name: clean.name } : {}),
        ...(clean.phone ? { contact_no: clean.phone } : {}),
        ...(roleChanged || clean.department ? { role: nextRole, department: nextDept } : {}),
      }).eq('email', targetEmail);

      await supabase.from('profiles').update({
        ...(clean.name ? { name: clean.name } : {}),
        ...(clean.phone ? { contact_no: clean.phone } : {}),
        ...(roleChanged || clean.department ? { role: nextRole, department: nextDept } : {}),
        updated_at: new Date().toISOString(),
      }).eq('email', targetEmail);

      if (portalChanged && nextRole !== 'client') {
        await supabase.from('staff_role_allowlist').upsert({ email: targetEmail, role: nextRole }, { onConflict: 'email' });
      } else if (portalChanged && nextRole === 'client') {
        await supabase.from('staff_role_allowlist').delete().eq('email', targetEmail);
      }

      if (roleChanged || nameChanged) {
        await supabase.from('manage_salaries').update({
          ...(nameChanged ? { employee_name: nextName } : {}),
          ...(portalChanged ? { role: nextRole } : {}),
          updated_at: new Date().toISOString(),
        }).eq('email', targetEmail);
      }
    }
    if (nameChanged) {
      await supabase.from('project_management').update({ project_manager: nextName }).eq('project_manager', target.name);
      await supabase.from('company_branches').update({ branch_head: nextName }).eq('branch_head', target.name);
    }
    await refreshAll();
  };

  const deleteUser = async (id) => {
    if (user?.role !== 'admin') {
      showToast?.('Only the Administrator can remove users.', 'error');
      return;
    }
    const target = users.find(u => u.id === id);
    const targetEmail = (target?.email || '').trim().toLowerCase();
    if (isPrimaryAdminEmail(targetEmail)) {
      showToast?.('Primary Admin account cannot be deleted.', 'error');
      return;
    }
    saveUserCustomRoleForEmail(targetEmail, null);
    if (!supabase || !target?.dbId) {
      if (target) appendUserAudit('Deleted', target);
      setUsers(prev => prev.filter(u => u.id !== id));
      return;
    }
    const cfg = ROLE_TABLE_MAP[target.role];
    if (!cfg) return;
    const { error } = await supabase.from(cfg.table).delete().eq(cfg.idCol, target.dbId);
    if (error) { showToast?.(error.message, 'error'); return; }

    if (targetEmail) {
      await supabase.from('staff_role_allowlist').delete().eq('email', targetEmail);
      await supabase.from('staff_management').delete().eq('email', targetEmail);
      await supabase.from('profiles').update({ is_active: false, updated_at: new Date().toISOString() }).eq('email', targetEmail);
    }
    appendUserAudit('Deleted', target);
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  // Company, Sub-Branches, Vendors & System Alerts Bidirectional CRUD
  function validateCompanyFields(c, isPartialPatch = false) {
    if (!isPartialPatch || c.name !== undefined) {
      if (!isAlphabeticalName(c.name || '')) {
        return 'Company Name must contain alphabets only.';
      }
    }
    if (!isPartialPatch || c.email !== undefined) {
      if (!isGmailAddress(c.email || '')) {
        return GMAIL_ONLY_ERROR;
      }
    }
    if (!isPartialPatch || c.phone !== undefined) {
      if (!isValidIndianPhone(c.phone || '')) {
        return 'Phone number must be exactly 10 digits starting with 6, 7, 8, or 9.';
      }
    }
    if (!isPartialPatch || c.website !== undefined) {
      if (!String(c.website || '').trim()) {
        return 'Website is required.';
      }
    }
    if (!isPartialPatch || c.gst !== undefined) {
      if (!String(c.gst || '').trim()) {
        return 'GST number is required.';
      }
    }
    if (!isPartialPatch || c.pan !== undefined) {
      if (!String(c.pan || '').trim()) {
        return 'PAN number is required.';
      }
    }
    if (!isPartialPatch || c.address !== undefined) {
      if (!String(c.address || '').trim()) {
        return 'Registered Address is required.';
      }
    }
    return null;
  }

  const addCompany = async (c) => {
    const clean = sanitizeObject(c);
    const validationError = validateCompanyFields(clean, false);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    const localRec = { id: Date.now(), company_id: Date.now(), ...clean };
    if (!supabase) { setCompanies(prev => [...prev, localRec]); return { ok: true }; }
    const { data, error } = await supabase.from('company_management').insert({
      company_name: clean.name,
      tagline: clean.tagline || '',
      registration_no: clean.gst || clean.registration_no || 'REG-2026',
      email: clean.email,
      contact_no: clean.phone,
      address: clean.address,
      website: clean.website,
      gst_no: clean.gst,
      pan_no: clean.pan,
      founded_year: clean.founded || '2026',
    }).select().single();
    if (error) {
      if (isMissingRelationError(error)) { setCompanies(prev => [...prev, localRec]); return { ok: true }; }
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }
    if (data) setCompanies(prev => [...prev, mapCompanyFromDb(data)]);
    return { ok: true };
  };

  const updateCompany = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const validationError = validateCompanyFields(clean, true);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    setCompanies(prev => prev.map(c => (c.id === id || c.company_id === id) ? { ...c, ...clean } : c));
    if (!supabase) return { ok: true };
    const dbPatch = {};
    if (clean.name !== undefined) dbPatch.company_name = clean.name;
    if (clean.tagline !== undefined) dbPatch.tagline = clean.tagline;
    if (clean.email !== undefined) dbPatch.email = clean.email;
    if (clean.phone !== undefined) dbPatch.contact_no = clean.phone;
    if (clean.address !== undefined) dbPatch.address = clean.address;
    if (clean.website !== undefined) dbPatch.website = clean.website;
    if (clean.gst !== undefined) { dbPatch.gst_no = clean.gst; dbPatch.registration_no = clean.gst || 'REG-2026'; }
    if (clean.pan !== undefined) dbPatch.pan_no = clean.pan;
    if (clean.founded !== undefined) dbPatch.founded_year = clean.founded;
    const { data, error } = await supabase.from('company_management').update(dbPatch).eq('company_id', id).select().single();
    if (error && !isMissingRelationError(error)) { showToast?.(error.message, 'error'); return { ok: false, error: error.message }; }
    if (data) setCompanies(prev => prev.map(c => (c.id === id || c.company_id === id) ? mapCompanyFromDb(data) : c));
    return { ok: true };
  };

  const deleteCompany = async (id) => {
    setCompanies(prev => prev.filter(c => c.id !== id && c.company_id !== id));
    if (!supabase) return;
    const { error } = await supabase.from('company_management').delete().eq('company_id', id);
    if (error && !isMissingRelationError(error)) showToast?.(error.message, 'error');
  };

  const updateCompanyInfo = async (patch) => updateCompany(companyInfo?.company_id || 1, patch);

  function validateBranchFields(b, isPartialPatch = false) {
    if (!isPartialPatch || b.name !== undefined) {
      if (!String(b.name || '').trim()) return 'Branch Name is required.';
    }
    if (!isPartialPatch || b.address !== undefined) {
      if (!String(b.address || '').trim()) return 'Branch Address is required.';
    }
    if (!isPartialPatch || b.phone !== undefined) {
      if (!isValidIndianPhone(b.phone || '')) {
        return 'Branch phone number must be exactly 10 digits starting with 6, 7, 8, or 9.';
      }
    }
    if (!isPartialPatch || b.head !== undefined) {
      if (!String(b.head || '').trim()) return 'Branch Head (Project Manager) is required.';
    }
    if (!isPartialPatch || b.type !== undefined) {
      if (!String(b.type || '').trim()) return 'Branch Type is required.';
    }
    return null;
  }

  const addBranch = async (b) => {
    const clean = sanitizeObject(b);
    const validationError = validateBranchFields(clean, false);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    const localRec = { id: Date.now(), companyId: Number(clean.companyId) || 1, ...clean };
    if (!supabase) { setBranches(prev => [...prev, localRec]); return { ok: true }; }
    const { data, error } = await supabase.from('company_branches').insert({
      company_id: localRec.companyId,
      branch_name: clean.name,
      branch_type: clean.type || 'Branch Office',
      address: clean.address,
      branch_head: clean.head,
      phone: clean.phone,
      email: clean.email || '',
    }).select().single();
    if (error) {
      if (isMissingRelationError(error)) { setBranches(prev => [...prev, localRec]); return { ok: true }; }
      showToast?.(error.message, 'error'); return { ok: false, error: error.message };
    }
    if (data) setBranches(prev => [...prev, mapBranchFromDb(data)]);
    return { ok: true };
  };

  const updateBranch = async (id, patch) => {
    const target = branches.find(b => b.id === id);
    const clean = sanitizeObject(patch);
    const validationError = validateBranchFields(clean, true);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    const oldName = String(target?.name || '').trim();
    const newName = String(clean.name || oldName).trim();
    const nameChanged = Boolean(oldName && newName && oldName !== newName);

    setBranches(prev => prev.map(b => b.id === id ? { ...b, ...clean } : b));

    if (nameChanged) {
      const replaceLoc = (val) => (String(val || '').trim().toLowerCase() === oldName.toLowerCase() ? newName : val);
      setProjects(prev => prev.map(p => (
        String(p.site || '').trim().toLowerCase() === oldName.toLowerCase() ? { ...p, site: newName } : p
      )));
      setInventory(prev => prev.map(i => (
        String(i.location || '').trim().toLowerCase() === oldName.toLowerCase() ? { ...i, location: newName } : i
      )));
      setPayments(prev => {
        const next = prev.map(p => (
          String(p.location || '').trim().toLowerCase() === oldName.toLowerCase() ? { ...p, location: newName } : p
        ));
        saveJson(PAYMENTS_STORAGE_KEY, next);
        return next;
      });
      setVendors(prev => prev.map(v => (
        String(v.site || '').trim().toLowerCase() === oldName.toLowerCase() ? { ...v, site: newName } : v
      )));
      setAmenities(prev => prev.map(a => (
        String(a.location || '').trim().toLowerCase() === oldName.toLowerCase() ? { ...a, location: newName } : a
      )));
      setInfrastructure(prev => prev.map(inf => (
        String(inf.site || '').trim().toLowerCase() === oldName.toLowerCase() ? { ...inf, site: newName } : inf
      )));
      setEquipment(prev => prev.map(eq => (
        String(eq.physicalLocation || '').trim().toLowerCase() === oldName.toLowerCase()
          ? { ...eq, physicalLocation: replaceLoc(eq.physicalLocation) }
          : eq
      )));
    }

    if (!supabase) return { ok: true };
    const { data, error } = await supabase.from('company_branches').update({
      ...(clean.name !== undefined ? { branch_name: clean.name } : {}),
      ...(clean.type !== undefined ? { branch_type: clean.type } : {}),
      ...(clean.address !== undefined ? { address: clean.address } : {}),
      ...(clean.head !== undefined ? { branch_head: clean.head } : {}),
      ...(clean.phone !== undefined ? { phone: clean.phone } : {}),
      ...(clean.email !== undefined ? { email: clean.email } : {}),
    }).eq('branch_id', id).select().single();
    if (error && !isMissingRelationError(error)) { showToast?.(error.message, 'error'); return { ok: false, error: error.message }; }
    if (data) setBranches(prev => prev.map(b => b.id === id ? mapBranchFromDb(data) : b));

    if (nameChanged) {
      await Promise.allSettled([
        supabase.from('project_management').update({ site_location: newName }).eq('site_location', oldName),
        supabase.from('manage_inventory').update({ site_location: newName }).eq('site_location', oldName),
        supabase.from('payment_details').update({ project_location: newName }).eq('project_location', oldName),
        supabase.from('company_vendors').update({ site_location: newName }).eq('site_location', oldName),
        supabase.from('manage_amenities').update({ site_location: newName }).eq('site_location', oldName),
        supabase.from('manage_infrastructure').update({ site_location: newName }).eq('site_location', oldName),
        supabase.from('equipment_status').update({ physical_location: newName }).eq('physical_location', oldName),
      ]);
    }
    return { ok: true };
  };

  const deleteBranch = async (id) => {
    setBranches(prev => prev.filter(b => b.id !== id));
    if (!supabase) return;
    await supabase.from('company_branches').delete().eq('branch_id', id);
  };

  function validateVendorFields(v, isPartialPatch = false) {
    if (!isPartialPatch || v.name !== undefined) {
      if (!String(v.name || '').trim()) return 'Vendor Name is required.';
    }
    if (!isPartialPatch || v.category !== undefined) {
      if (!String(v.category || '').trim()) return 'Vendor Category is required.';
    }
    if (!isPartialPatch || v.contactPerson !== undefined) {
      if (!String(v.contactPerson || '').trim()) return 'Contact Person Name is required.';
    }
    if (!isPartialPatch || v.phone !== undefined) {
      if (!isValidIndianPhone(v.phone || '')) {
        return 'Vendor phone number must be exactly 10 digits starting with 6, 7, 8, or 9.';
      }
    }
    if (!isPartialPatch || v.email !== undefined) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v.email || '').trim())) {
        return 'Valid Vendor Email is required.';
      }
    }
    if (!isPartialPatch || v.gst !== undefined) {
      if (!String(v.gst || '').trim()) return 'Vendor GST Number is required.';
    }
    if (!isPartialPatch || v.status !== undefined) {
      if (!String(v.status || '').trim()) return 'Vendor Active Status is required.';
    }
    return null;
  }

  const addVendor = async (v) => {
    const clean = sanitizeObject(v);
    const validationError = validateVendorFields(clean, false);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    const localRec = { id: Date.now(), ...clean, status: clean.status || 'Active' };
    if (!supabase) { setVendors(prev => [localRec, ...prev]); return { ok: true }; }
    const { data, error } = await supabase.from('company_vendors').insert({
      vendor_name: clean.name,
      category: clean.category,
      contact_person: clean.contactPerson,
      phone: clean.phone,
      email: clean.email,
      gst_no: clean.gst,
      site_location: clean.site || 'Ahmedabad',
      vendor_status: localRec.status,
    }).select().single();
    if (error) {
      if (isMissingRelationError(error)) { setVendors(prev => [localRec, ...prev]); return { ok: true }; }
      showToast?.(error.message, 'error'); return { ok: false, error: error.message };
    }
    if (data) setVendors(prev => [mapVendorFromDb(data), ...prev]);
    return { ok: true };
  };

  const updateVendor = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const validationError = validateVendorFields(clean, true);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    setVendors(prev => prev.map(v => v.id === id ? { ...v, ...clean } : v));
    if (!supabase) return { ok: true };
    const { data, error } = await supabase.from('company_vendors').update({
      ...(clean.name !== undefined ? { vendor_name: clean.name } : {}),
      ...(clean.category !== undefined ? { category: clean.category } : {}),
      ...(clean.contactPerson !== undefined ? { contact_person: clean.contactPerson } : {}),
      ...(clean.phone !== undefined ? { phone: clean.phone } : {}),
      ...(clean.email !== undefined ? { email: clean.email } : {}),
      ...(clean.gst !== undefined ? { gst_no: clean.gst } : {}),
      ...(clean.site !== undefined ? { site_location: clean.site } : {}),
      ...(clean.status !== undefined ? { vendor_status: clean.status } : {}),
    }).eq('vendor_id', id).select().single();
    if (error && !isMissingRelationError(error)) { showToast?.(error.message, 'error'); return { ok: false, error: error.message }; }
    if (data) setVendors(prev => prev.map(v => v.id === id ? mapVendorFromDb(data) : v));
    return { ok: true };
  };

  const deleteVendor = async (id) => {
    setVendors(prev => prev.filter(v => v.id !== id));
    if (!supabase) return;
    await supabase.from('company_vendors').delete().eq('vendor_id', id);
  };

  function validateSystemAlertFields(a, isPartialPatch = false) {
    if (!isPartialPatch || a.title !== undefined) {
      if (!isAlphabeticalName(a.title || '')) {
        return 'Alert Title is required and must contain alphabetical characters only (no numbers or special characters).';
      }
    }
    if (!isPartialPatch || a.description !== undefined) {
      if (!isAlphabeticalName(a.description || '')) {
        return 'Rule Description is required and must contain alphabetical characters only (no numbers or special characters).';
      }
    }
    if (!isPartialPatch || a.category !== undefined) {
      if (!String(a.category || '').trim()) return 'Alert Category is required.';
    }
    if (!isPartialPatch || a.serviceType !== undefined) {
      if (!String(a.serviceType || '').trim()) return 'Service Type is required.';
    }
    if (!isPartialPatch || a.targetRole !== undefined) {
      if (!isAlphabeticalName(a.targetRole || '')) {
        return 'Target Role is required and must contain alphabetical characters only.';
      }
    }
    if (!isPartialPatch || a.severity !== undefined) {
      if (!String(a.severity || '').trim()) return 'Severity is required.';
    }
    return null;
  }

  const addSystemAlert = async (a) => {
    const clean = sanitizeObject(a);
    const validationError = validateSystemAlertFields(clean, false);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    const localRec = { id: Date.now(), ...clean, enabled: clean.enabled !== false };
    if (!supabase) { setSystemAlerts(prev => [localRec, ...prev]); return { ok: true }; }
    const { data, error } = await supabase.from('system_alerts').insert({
      alert_title: clean.title,
      alert_description: clean.description,
      category: clean.category,
      service_type: clean.serviceType,
      severity: clean.severity || 'Medium',
      target_role: clean.targetRole,
      is_enabled: localRec.enabled,
    }).select().single();
    if (error) {
      if (isMissingRelationError(error)) { setSystemAlerts(prev => [localRec, ...prev]); return { ok: true }; }
      showToast?.(error.message, 'error'); return { ok: false, error: error.message };
    }
    if (data) setSystemAlerts(prev => [mapAlertFromDb(data), ...prev]);
    return { ok: true };
  };

  const updateSystemAlert = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const validationError = validateSystemAlertFields(clean, true);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    setSystemAlerts(prev => prev.map(a => a.id === id ? { ...a, ...clean } : a));
    if (!supabase) return { ok: true };
    const { data, error } = await supabase.from('system_alerts').update({
      ...(clean.title !== undefined ? { alert_title: clean.title } : {}),
      ...(clean.description !== undefined ? { alert_description: clean.description } : {}),
      ...(clean.category !== undefined ? { category: clean.category } : {}),
      ...(clean.serviceType !== undefined ? { service_type: clean.serviceType } : {}),
      ...(clean.severity !== undefined ? { severity: clean.severity } : {}),
      ...(clean.targetRole !== undefined ? { target_role: clean.targetRole } : {}),
      ...(clean.enabled !== undefined ? { is_enabled: Boolean(clean.enabled) } : {}),
    }).eq('alert_id', id).select().single();
    if (error && !isMissingRelationError(error)) { showToast?.(error.message, 'error'); return { ok: false, error: error.message }; }
    if (data) setSystemAlerts(prev => prev.map(a => a.id === id ? mapAlertFromDb(data) : a));
    return { ok: true };
  };

  const deleteSystemAlert = async (id) => {
    setSystemAlerts(prev => prev.filter(a => a.id !== id));
    if (!supabase) return;
    await supabase.from('system_alerts').delete().eq('alert_id', id);
  };

  // Project Types CRUD (Bidirectional)
  const addProjectType = async ({ name, description = '', isActive = true }) => {
    const clean = sanitizeObject({ name, description });
    const typeName = (clean.name || '').trim();
    if (!typeName) {
      showToast?.('Project type name is required.', 'error');
      return { ok: false, error: 'Project type name is required.' };
    }
    if (projectTypes.some(t => t.name.toLowerCase() === typeName.toLowerCase())) {
      showToast?.(`"${typeName}" category already exists.`, 'error');
      return { ok: false, error: 'Category already exists.' };
    }

    const localEntry = {
      id: Date.now(),
      name: typeName,
      description: (clean.description || '').trim(),
      isActive: Boolean(isActive),
      createdAt: new Date().toISOString(),
    };

    if (!supabase) {
      setProjectTypes(prev => {
        const next = [...prev, localEntry];
        saveJson(PROJECT_TYPES_STORAGE_KEY, next);
        return next;
      });
      return { ok: true, data: localEntry };
    }

    const { data, error } = await supabase.from('project_types').insert({
      type_name: localEntry.name,
      description: localEntry.description,
      is_active: localEntry.isActive,
    }).select().single();

    if (error) {
      if (isMissingRelationError(error)) {
        setProjectTypes(prev => {
          const next = [...prev, localEntry];
          saveJson(PROJECT_TYPES_STORAGE_KEY, next);
          return next;
        });
        return { ok: true, data: localEntry };
      }
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }

    const mapped = mapProjectTypeFromDb(data);
    setProjectTypes(prev => {
      const next = [...prev, mapped];
      saveJson(PROJECT_TYPES_STORAGE_KEY, next);
      return next;
    });
    return { ok: true, data: mapped };
  };

  const updateProjectType = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const prevType = projectTypes.find(t => t.id === id);
    const nextName = clean.name !== undefined ? clean.name.trim() : prevType?.name;
    if (clean.name !== undefined && !nextName) {
      showToast?.('Project type name is required.', 'error');
      return { ok: false, error: 'Project type name is required.' };
    }
    if (
      clean.name !== undefined &&
      projectTypes.some(t => t.id !== id && t.name.toLowerCase() === nextName.toLowerCase())
    ) {
      showToast?.(`"${nextName}" category already exists.`, 'error');
      return { ok: false, error: 'Category already exists.' };
    }

    setProjectTypes(prev => {
      const next = prev.map(t => (t.id === id ? {
        ...t,
        ...(clean.name !== undefined ? { name: nextName } : {}),
        ...(clean.description !== undefined ? { description: clean.description.trim() } : {}),
        ...(patch.isActive !== undefined ? { isActive: Boolean(patch.isActive) } : {}),
      } : t));
      saveJson(PROJECT_TYPES_STORAGE_KEY, next);
      return next;
    });

    if (prevType && nextName && prevType.name !== nextName) {
      setProjects(prev => prev.map(p => (p.type === prevType.name ? { ...p, type: nextName } : p)));
    }

    if (!supabase) return { ok: true };

    const dbPatch = {};
    if (clean.name !== undefined) dbPatch.type_name = nextName;
    if (clean.description !== undefined) dbPatch.description = clean.description.trim();
    if (patch.isActive !== undefined) dbPatch.is_active = Boolean(patch.isActive);

    const { data, error } = await supabase
      .from('project_types')
      .update(dbPatch)
      .eq('type_id', id)
      .select()
      .single();

    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }

    if (prevType && nextName && prevType.name !== nextName) {
      await supabase
        .from('project_management')
        .update({ project_type: nextName })
        .eq('project_type', prevType.name);
    }

    if (data) {
      const mapped = mapProjectTypeFromDb(data);
      setProjectTypes(prev => {
        const next = prev.map(t => (t.id === id ? mapped : t));
        saveJson(PROJECT_TYPES_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: true };
  };

  const deleteProjectType = async (id) => {
    setProjectTypes(prev => {
      const next = prev.filter(t => t.id !== id);
      saveJson(PROJECT_TYPES_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    const { error } = await supabase.from('project_types').delete().eq('type_id', id);
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  // Project Management CRUD (Bidirectional)
  function validateProjectFields(p, isPartialPatch = false) {
    if (!isPartialPatch || p.name !== undefined) {
      if (!String(p.name || '').trim()) return 'Project Name is required.';
    }
    if (!isPartialPatch || p.type !== undefined) {
      if (!String(p.type || '').trim()) return 'Project Type is required.';
    }
    if (!isPartialPatch || p.status !== undefined) {
      if (!String(p.status || '').trim()) return 'Project Status is required.';
    }
    if (!isPartialPatch || p.site !== undefined) {
      if (!String(p.site || '').trim()) return 'Site Location is required.';
    }
    if (!isPartialPatch || p.pm !== undefined) {
      if (!String(p.pm || '').trim()) return 'Project Manager is required.';
    }
    if (!isPartialPatch || p.client !== undefined) {
      if (!String(p.client || '').trim()) return 'Client Name is required.';
    }
    if (!isPartialPatch || p.progress !== undefined) {
      const progRaw = p.progress;
      const progNum = Number(progRaw);
      if (progRaw === '' || progRaw === null || progRaw === undefined || Number.isNaN(progNum) || progNum < 0 || progNum > 100) {
        return 'Progress percentage is required and must be between 0 and 100.';
      }
    }
    if (!isPartialPatch || p.budget !== undefined) {
      const budRaw = p.budget;
      const budNum = Number(budRaw);
      if (budRaw === '' || budRaw === null || budRaw === undefined || Number.isNaN(budNum) || budNum < 0) {
        return 'Budget value is required and must be 0 or greater.';
      }
    }
    if (!isPartialPatch || p.spent !== undefined) {
      const spRaw = p.spent;
      const spNum = Number(spRaw);
      if (spRaw === '' || spRaw === null || spRaw === undefined || Number.isNaN(spNum) || spNum < 0) {
        return 'Spent amount is required and must be 0 or greater.';
      }
    }
    if (!isPartialPatch || p.startDate !== undefined) {
      if (!String(p.startDate || '').trim()) return 'Start Date is required.';
    }
    if (!isPartialPatch || p.endDate !== undefined) {
      if (!String(p.endDate || '').trim()) return 'End Date is required.';
      if (p.startDate && p.endDate < p.startDate) return 'End Date cannot be earlier than Start Date.';
    }
    return null;
  }

  const addProject = async (p) => {
    const clean = sanitizeObject(p);
    const validationError = validateProjectFields(clean, false);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    const startDate = clean.startDate;
    const endDate = clean.endDate;
    const localProj = {
      id: Date.now(),
      name: clean.name,
      type: clean.type,
      status: clean.status,
      site: clean.site,
      pm: clean.pm,
      client: clean.client,
      budget: Number(clean.budget),
      spent: Number(clean.spent),
      progress: Math.min(100, Math.max(0, Number(clean.progress))),
      startDate,
      endDate,
    };

    if (!supabase) {
      setProjects(prev => [...prev, localProj]);
      return { ok: true };
    }

    const { data, error } = await supabase.from('project_management').insert({
      company_id: companyInfo?.company_id || 1,
      title: localProj.name,
      project_type: localProj.type,
      site_location: localProj.site,
      project_manager: localProj.pm,
      client_name: localProj.client,
      total_budget: localProj.budget,
      spent_amount: localProj.spent,
      progress_percent: localProj.progress,
      start_date: localProj.startDate,
      end_date: localProj.endDate,
      project_status: localProj.status,
    }).select().single();

    if (error) {
      if (isMissingRelationError(error)) {
        setProjects(prev => [...prev, localProj]);
        return { ok: true };
      }
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }
    if (data) setProjects(prev => [...prev, mapProjectFromDb(data)]);
    return { ok: true };
  };

  const updateProject = async (id, patch, opts = {}) => {
    const clean = sanitizeObject(patch);
    const validationError = validateProjectFields(clean, opts?.full !== true);
    if (validationError) {
      showToast?.(validationError, 'error');
      return { ok: false, error: validationError };
    }
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...clean } : p));
    if (!supabase) return { ok: true };

    const dbPatch = {};
    if (clean.name !== undefined) dbPatch.title = clean.name;
    if (clean.type !== undefined) dbPatch.project_type = clean.type;
    if (clean.status !== undefined) dbPatch.project_status = clean.status;
    if (clean.site !== undefined) dbPatch.site_location = clean.site;
    if (clean.pm !== undefined) dbPatch.project_manager = clean.pm;
    if (clean.client !== undefined) dbPatch.client_name = clean.client;
    if (clean.budget !== undefined) dbPatch.total_budget = Number(clean.budget) || 0;
    if (clean.spent !== undefined) dbPatch.spent_amount = Number(clean.spent) || 0;
    if (clean.progress !== undefined) dbPatch.progress_percent = Math.min(100, Math.max(0, Number(clean.progress) || 0));
    if (clean.startDate !== undefined) dbPatch.start_date = clean.startDate;
    if (clean.endDate !== undefined) dbPatch.end_date = clean.endDate;

    const { data, error } = await supabase.from('project_management').update(dbPatch).eq('project_id', id).select().single();
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }
    if (data) setProjects(prev => prev.map(p => p.id === id ? mapProjectFromDb(data) : p));
    return { ok: true };
  };

  const deleteProject = async (id) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    setProjectTasks(prev => {
      const next = prev.filter(t => String(t.projectId) !== String(id));
      saveJson(PROJECT_TASKS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return;
    const { error } = await supabase.from('project_management').delete().eq('project_id', id);
    if (error && !isMissingRelationError(error)) showToast?.(error.message, 'error');
  };

  // Unified Project Planning & Monitoring Tasks (strict sync with project_management.progress_percent)
  const syncParentProjectProgress = async (projectId, nextTasksList) => {
    const related = nextTasksList.filter(t => String(t.projectId) === String(projectId));
    if (related.length === 0) return;
    const avgProgress = Math.round(
      related.reduce((sum, t) => sum + Math.min(100, Math.max(0, Number(t.progress) || 0)), 0) / related.length
    );
    await updateProject(Number(projectId) || projectId, { progress: avgProgress });
  };

  const addProjectTask = async (task) => {
    const clean = sanitizeObject(task);
    const projectId = Number(task.projectId) || task.projectId;
    if (!projectId || !clean.name?.trim()) {
      showToast?.('Project and task name are required.', 'error');
      return { ok: false };
    }
    const startDate = clean.startDate || new Date().toISOString().split('T')[0];
    const endDate = clean.endDate && clean.endDate >= startDate ? clean.endDate : startDate;
    const progress = Math.min(100, Math.max(0, Number(clean.progress) || 0));
    const status = clean.status || (progress === 100 ? 'Completed' : progress > 0 ? 'Active' : 'Pending');

    const localTask = {
      id: Date.now(),
      projectId,
      name: clean.name.trim(),
      phase: clean.phase || 'Execution',
      assignee: clean.assignee || 'Unassigned',
      startDate,
      endDate,
      progress,
      status,
      priority: clean.priority || 'Medium',
      dependency: clean.dependency || '',
      notes: clean.notes || '',
      updatedAt: new Date().toISOString(),
    };

    const nextTasks = [...projectTasks, localTask];
    setProjectTasks(nextTasks);
    saveJson(PROJECT_TASKS_STORAGE_KEY, nextTasks);

    if (supabase) {
      const { data, error } = await supabase.from('project_tasks').insert({
        project_id: projectId,
        task_name: localTask.name,
        phase: localTask.phase,
        assignee: localTask.assignee,
        start_date: localTask.startDate,
        end_date: localTask.endDate,
        progress_percent: localTask.progress,
        task_status: localTask.status,
        priority: localTask.priority,
        dependency_task: localTask.dependency,
        notes: localTask.notes,
        updated_at: localTask.updatedAt,
      }).select().single();
      if (!error && data) {
        const mapped = mapProjectTaskFromDb(data);
        setProjectTasks(prev => {
          const synced = prev.map(t => t.id === localTask.id ? mapped : t);
          saveJson(PROJECT_TASKS_STORAGE_KEY, synced);
          return synced;
        });
      }
    }

    await syncParentProjectProgress(projectId, nextTasks);
    return { ok: true, data: localTask };
  };

  const updateProjectTask = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const current = projectTasks.find(t => t.id === id);
    if (!current) return { ok: false };

    const nextProgress = clean.progress !== undefined
      ? Math.min(100, Math.max(0, Number(clean.progress) || 0))
      : current.progress;
    const nextStatus = clean.status !== undefined
      ? clean.status
      : (nextProgress === 100 ? 'Completed' : nextProgress > 0 && current.status === 'Pending' ? 'Active' : current.status);
    const finalProgress = clean.status === 'Completed' && clean.progress === undefined ? 100 : nextProgress;

    const merged = {
      ...current,
      ...clean,
      progress: finalProgress,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    const nextTasks = projectTasks.map(t => t.id === id ? merged : t);
    setProjectTasks(nextTasks);
    saveJson(PROJECT_TASKS_STORAGE_KEY, nextTasks);

    if (supabase) {
      const dbPatch = { updated_at: merged.updatedAt };
      if (clean.name !== undefined) dbPatch.task_name = merged.name;
      if (clean.phase !== undefined) dbPatch.phase = merged.phase;
      if (clean.assignee !== undefined) dbPatch.assignee = merged.assignee;
      if (clean.startDate !== undefined) dbPatch.start_date = merged.startDate;
      if (clean.endDate !== undefined) dbPatch.end_date = merged.endDate;
      dbPatch.progress_percent = merged.progress;
      dbPatch.task_status = merged.status;
      if (clean.priority !== undefined) dbPatch.priority = merged.priority;
      if (clean.dependency !== undefined) dbPatch.dependency_task = merged.dependency;
      if (clean.notes !== undefined) dbPatch.notes = merged.notes;
      await supabase.from('project_tasks').update(dbPatch).eq('task_id', id);
    }

    await syncParentProjectProgress(merged.projectId, nextTasks);
    return { ok: true, data: merged };
  };

  const deleteProjectTask = async (id) => {
    const target = projectTasks.find(t => t.id === id);
    const nextTasks = projectTasks.filter(t => t.id !== id);
    setProjectTasks(nextTasks);
    saveJson(PROJECT_TASKS_STORAGE_KEY, nextTasks);
    if (supabase) {
      await supabase.from('project_tasks').delete().eq('task_id', id);
    }
    if (target) {
      await syncParentProjectProgress(target.projectId, nextTasks);
    }
    return { ok: true };
  };

  // Manage Inventory CRUD (Bidirectional)
  const addInventoryItem = async (item) => {
    const clean = sanitizeObject(item);
    const localItem = {
      id: Date.now(),
      name: clean.name,
      category: clean.category || 'Binding',
      unit: clean.unit || 'Units',
      qty: Number(clean.qty) || 0,
      minQty: Number(clean.minQty) || 0,
      price: Number(clean.price) || 0,
      supplier: clean.supplier || 'Central Supplier',
      location: clean.location || 'Central Store',
      updatedAt: new Date().toISOString(),
    };

    if (!supabase) {
      setInventory(prev => [...prev, localItem]);
      return { ok: true };
    }

    const { data, error } = await supabase.from('manage_inventory').insert({
      material_name: localItem.name,
      category: localItem.category,
      unit: localItem.unit,
      quantity: localItem.qty,
      min_quantity: localItem.minQty,
      unit_price: localItem.price,
      supplier: localItem.supplier,
      site_location: localItem.location,
      updated_at: localItem.updatedAt,
    }).select().single();

    if (error) {
      if (isMissingRelationError(error)) {
        setInventory(prev => [...prev, localItem]);
        return { ok: true };
      }
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setInventory(prev => [...prev, mapInventoryFromDb(data)]);
    return { ok: true };
  };

  const updateInventoryItem = async (id, patch) => {
    const clean = sanitizeObject(patch);
    setInventory(prev => prev.map(i => i.id === id ? { ...i, ...clean } : i));
    if (!supabase) return { ok: true };

    const dbPatch = { updated_at: new Date().toISOString() };
    if (clean.name !== undefined) dbPatch.material_name = clean.name;
    if (clean.category !== undefined) dbPatch.category = clean.category;
    if (clean.unit !== undefined) dbPatch.unit = clean.unit;
    if (clean.qty !== undefined) dbPatch.quantity = Number(clean.qty) || 0;
    if (clean.minQty !== undefined) dbPatch.min_quantity = Number(clean.minQty) || 0;
    if (clean.price !== undefined) dbPatch.unit_price = Number(clean.price) || 0;
    if (clean.supplier !== undefined) dbPatch.supplier = clean.supplier;
    if (clean.location !== undefined) dbPatch.site_location = clean.location;

    const { data, error } = await supabase.from('manage_inventory').update(dbPatch).eq('inventory_id', id).select().single();
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setInventory(prev => prev.map(i => i.id === id ? mapInventoryFromDb(data) : i));
    return { ok: true };
  };

  const deleteInventoryItem = async (id) => {
    setInventory(prev => prev.filter(i => i.id !== id));
    if (!supabase) return;
    const { error } = await supabase.from('manage_inventory').delete().eq('inventory_id', id);
    if (error && !isMissingRelationError(error)) showToast?.(error.message, 'error');
  };

  // Equipment Types CRUD (Admin-authorized, Bidirectional)
  const addEquipmentType = async ({ name, description = '', isActive = true }) => {
    const isAuthorizedAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);
    if (!isAuthorizedAdmin) {
      showToast?.('Only authorized administrators can add equipment types.', 'error');
      return { ok: false, error: 'Unauthorized' };
    }
    const clean = sanitizeObject({ name, description });
    const typeName = (clean.name || '').trim();
    if (!typeName) {
      showToast?.('Equipment type name is required.', 'error');
      return { ok: false, error: 'Equipment type name is required.' };
    }
    if (equipmentTypes.some(t => t.name.toLowerCase() === typeName.toLowerCase())) {
      showToast?.(`"${typeName}" equipment type already exists.`, 'error');
      return { ok: false, error: 'Equipment type already exists.' };
    }

    const localEntry = {
      id: Date.now(),
      name: typeName,
      description: (clean.description || '').trim(),
      isActive: Boolean(isActive),
      createdAt: new Date().toISOString(),
    };

    if (!supabase) {
      setEquipmentTypes(prev => {
        const next = [...prev, localEntry];
        saveJson(EQUIPMENT_TYPES_STORAGE_KEY, next);
        return next;
      });
      return { ok: true, data: localEntry };
    }

    const { data, error } = await supabase.from('equipment_types').insert({
      type_name: localEntry.name,
      description: localEntry.description,
      is_active: localEntry.isActive,
    }).select().single();

    if (error) {
      if (isMissingRelationError(error)) {
        setEquipmentTypes(prev => {
          const next = [...prev, localEntry];
          saveJson(EQUIPMENT_TYPES_STORAGE_KEY, next);
          return next;
        });
        return { ok: true, data: localEntry };
      }
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }

    const mapped = mapEquipmentTypeFromDb(data);
    setEquipmentTypes(prev => {
      const next = [...prev, mapped];
      saveJson(EQUIPMENT_TYPES_STORAGE_KEY, next);
      return next;
    });
    return { ok: true, data: mapped };
  };

  const updateEquipmentType = async (id, patch) => {
    const isAuthorizedAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);
    if (!isAuthorizedAdmin) {
      showToast?.('Only authorized administrators can modify equipment types.', 'error');
      return { ok: false, error: 'Unauthorized' };
    }
    const clean = sanitizeObject(patch);
    const prevType = equipmentTypes.find(t => t.id === id);
    const nextName = clean.name !== undefined ? clean.name.trim() : prevType?.name;
    if (clean.name !== undefined && !nextName) {
      showToast?.('Equipment type name is required.', 'error');
      return { ok: false, error: 'Equipment type name is required.' };
    }
    if (
      clean.name !== undefined &&
      equipmentTypes.some(t => t.id !== id && t.name.toLowerCase() === nextName.toLowerCase())
    ) {
      showToast?.(`"${nextName}" equipment type already exists.`, 'error');
      return { ok: false, error: 'Equipment type already exists.' };
    }

    setEquipmentTypes(prev => {
      const next = prev.map(t => (t.id === id ? {
        ...t,
        ...(clean.name !== undefined ? { name: nextName } : {}),
        ...(clean.description !== undefined ? { description: clean.description.trim() } : {}),
        ...(patch.isActive !== undefined ? { isActive: Boolean(patch.isActive) } : {}),
      } : t));
      saveJson(EQUIPMENT_TYPES_STORAGE_KEY, next);
      return next;
    });

    if (prevType && nextName && prevType.name !== nextName) {
      setEquipment(prev => prev.map(e => (e.type === prevType.name ? { ...e, type: nextName } : e)));
    }

    if (!supabase) return { ok: true };

    const dbPatch = {};
    if (clean.name !== undefined) dbPatch.type_name = nextName;
    if (clean.description !== undefined) dbPatch.description = clean.description.trim();
    if (patch.isActive !== undefined) dbPatch.is_active = Boolean(patch.isActive);

    const { data, error } = await supabase
      .from('equipment_types')
      .update(dbPatch)
      .eq('type_id', id)
      .select()
      .single();

    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }

    if (prevType && nextName && prevType.name !== nextName) {
      await supabase
        .from('equipment_status')
        .update({ equipment_type: nextName })
        .eq('equipment_type', prevType.name);
    }

    if (data) {
      const mapped = mapEquipmentTypeFromDb(data);
      setEquipmentTypes(prev => {
        const next = prev.map(t => (t.id === id ? mapped : t));
        saveJson(EQUIPMENT_TYPES_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: true };
  };

  const deleteEquipmentType = async (id) => {
    const isAuthorizedAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);
    if (!isAuthorizedAdmin) {
      showToast?.('Only authorized administrators can delete equipment types.', 'error');
      return { ok: false, error: 'Unauthorized' };
    }
    setEquipmentTypes(prev => {
      const next = prev.filter(t => t.id !== id);
      saveJson(EQUIPMENT_TYPES_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    const { error } = await supabase.from('equipment_types').delete().eq('type_id', id);
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  // Equipment Status CRUD (Bidirectional + Location + Multi-Photo Support)
  const addEquipment = async (eq) => {
    const rawImages = normalizeEquipmentImages(eq?.imageUrls, eq?.imageUrl);
    const clean = sanitizeObject(eq);
    const name = clean.name;
    const type = clean.type || 'Machinery';
    const physicalLocation = clean.physicalLocation || clean.location || 'Central Yard';
    const status = clean.status || 'Operational';
    const lastService = clean.lastService || new Date().toISOString().split('T')[0];

    const localEq = {
      id: Date.now(),
      name,
      type,
      physicalLocation,
      status,
      project: clean.project || '-',
      operator: clean.operator || '-',
      lastService,
      imageUrl: rawImages.imageUrl,
      imageUrls: rawImages.imageUrls,
      updatedAt: new Date().toISOString(),
    };

    if (!supabase) {
      setEquipment(prev => [...prev, localEq]);
      return { ok: true };
    }

    const baseInsert = {
      equipment_name: localEq.name,
      equipment_type: localEq.type,
      physical_location: localEq.physicalLocation,
      operational_status: localEq.status,
      assigned_project: localEq.project,
      operator_name: localEq.operator,
      last_service_date: localEq.lastService,
      image_url: localEq.imageUrl,
      image_urls: localEq.imageUrls,
      updated_at: localEq.updatedAt,
    };

    let { data, error } = await supabase.from('equipment_status').insert(baseInsert).select().single();

    // Fallback if equipment_status.image_urls column is not yet migrated in DB
    if (error && String(error.message || '').toLowerCase().includes('image_urls')) {
      const legacyInsert = {
        ...baseInsert,
        image_url: localEq.imageUrls.length > 1 ? JSON.stringify(localEq.imageUrls) : localEq.imageUrl,
      };
      delete legacyInsert.image_urls;
      ({ data, error } = await supabase.from('equipment_status').insert(legacyInsert).select().single());
    }

    if (error) {
      if (isMissingRelationError(error)) {
        setEquipment(prev => [...prev, localEq]);
        return { ok: true };
      }
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setEquipment(prev => [...prev, mapEquipmentFromDb(data)]);
    return { ok: true };
  };

  const updateEquipment = async (id, patch) => {
    const hasImagesPatch = patch && (patch.imageUrls !== undefined || patch.imageUrl !== undefined);
    const rawImages = hasImagesPatch ? normalizeEquipmentImages(patch.imageUrls, patch.imageUrl) : null;
    const clean = sanitizeObject(patch);

    setEquipment(prev => prev.map(e => (
      e.id === id
        ? {
            ...e,
            ...clean,
            ...(rawImages ? { imageUrl: rawImages.imageUrl, imageUrls: rawImages.imageUrls } : {}),
          }
        : e
    )));
    if (!supabase) return { ok: true };

    const dbPatch = { updated_at: new Date().toISOString() };
    if (clean.name !== undefined) dbPatch.equipment_name = clean.name;
    if (clean.type !== undefined) dbPatch.equipment_type = clean.type;
    if (clean.physicalLocation !== undefined) dbPatch.physical_location = clean.physicalLocation;
    if (clean.status !== undefined) dbPatch.operational_status = clean.status;
    if (clean.project !== undefined) dbPatch.assigned_project = clean.project;
    if (clean.operator !== undefined) dbPatch.operator_name = clean.operator;
    if (clean.lastService !== undefined) dbPatch.last_service_date = clean.lastService;
    if (rawImages) {
      dbPatch.image_url = rawImages.imageUrl;
      dbPatch.image_urls = rawImages.imageUrls;
    }

    let { data, error } = await supabase.from('equipment_status').update(dbPatch).eq('equipment_id', id).select().single();

    if (error && String(error.message || '').toLowerCase().includes('image_urls')) {
      const legacyPatch = {
        ...dbPatch,
        image_url: rawImages && rawImages.imageUrls.length > 1 ? JSON.stringify(rawImages.imageUrls) : (rawImages?.imageUrl ?? ''),
      };
      delete legacyPatch.image_urls;
      ({ data, error } = await supabase.from('equipment_status').update(legacyPatch).eq('equipment_id', id).select().single());
    }

    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setEquipment(prev => prev.map(e => e.id === id ? mapEquipmentFromDb(data) : e));
    return { ok: true };
  };

  const deleteEquipment = async (id) => {
    setEquipment(prev => prev.filter(e => e.id !== id));
    if (!supabase) return;
    const { error } = await supabase.from('equipment_status').delete().eq('equipment_id', id);
    if (error && !isMissingRelationError(error)) showToast?.(error.message, 'error');
  };

  // Payment Details CRUD
  const addPayment = async (p) => {
    const clean = sanitizeObject(p);
    const localRec = { id: Date.now(), ...clean, amount: Math.max(0, Number(clean.amount) || 0), location: clean.location || 'Central Office' };
    setPayments(prev => {
      const next = [localRec, ...prev];
      saveJson(PAYMENTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    const { data, error } = await supabase.from('payment_details').insert({
      invoice_no: clean.invoice,
      party_name: clean.party,
      project_location: localRec.location,
      amount: localRec.amount,
      payment_date: clean.date || new Date().toISOString().split('T')[0],
      payment_mode: clean.mode || 'NEFT',
      payment_status: clean.status || 'Pending',
    }).select().single();
    if (!error && data) {
      syncedTablesRef.current.payments = true;
      setPayments(prev => {
        const next = prev.map(x => x.id === localRec.id ? mapPaymentFromDb(data) : x);
        saveJson(PAYMENTS_STORAGE_KEY, next);
        return next;
      });
    } else if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
    }
    return { ok: true };
  };

  const updatePayment = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const normalized = {
      ...clean,
      ...(clean.amount !== undefined ? { amount: Math.max(0, Number(clean.amount) || 0) } : {}),
    };
    setPayments(prev => {
      const next = prev.map(p => p.id === id ? { ...p, ...normalized } : p);
      saveJson(PAYMENTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };

    const dbPatch = {};
    if (normalized.invoice !== undefined) dbPatch.invoice_no = normalized.invoice;
    if (normalized.party !== undefined) dbPatch.party_name = normalized.party;
    if (normalized.location !== undefined) dbPatch.project_location = normalized.location;
    if (normalized.amount !== undefined) dbPatch.amount = normalized.amount;
    if (normalized.date !== undefined) dbPatch.payment_date = normalized.date;
    if (normalized.mode !== undefined) dbPatch.payment_mode = normalized.mode;
    if (normalized.status !== undefined) dbPatch.payment_status = normalized.status;

    const { data, error } = await supabase.from('payment_details').update(dbPatch).eq('payment_id', id).select().single();
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) {
      syncedTablesRef.current.payments = true;
      setPayments(prev => {
        const next = prev.map(p => p.id === id ? mapPaymentFromDb(data) : p);
        saveJson(PAYMENTS_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: true };
  };

  const deletePayment = async (id) => {
    setPayments(prev => {
      const next = prev.filter(p => p.id !== id);
      saveJson(PAYMENTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return;
    await supabase.from('payment_details').delete().eq('payment_id', id);
  };

  // Product Approvals CRUD
  const addProductApproval = async (item) => {
    const clean = sanitizeObject(item);
    const localRec = {
      id: Date.now(),
      ...clean,
      qty: Number(clean.qty) || 1,
      price: Number(clean.price) || 0,
      equipment: clean.equipment || '',
      status: clean.status || 'Pending',
    };
    if (!supabase) { setProductApprovals(prev => [localRec, ...prev]); return { ok: true }; }
    const insertPayload = {
      product_name: clean.product,
      vendor_name: clean.vendor,
      category: clean.category || 'Cement',
      quantity: localRec.qty,
      unit_price: localRec.price,
      linked_equipment: localRec.equipment,
      approval_status: localRec.status,
    };
    let { data, error } = await supabase.from('approval_of_products').insert(insertPayload).select().single();
    if (error && String(error.message || '').toLowerCase().includes('linked_equipment')) {
      const legacyPayload = { ...insertPayload };
      delete legacyPayload.linked_equipment;
      ({ data, error } = await supabase.from('approval_of_products').insert(legacyPayload).select().single());
    }
    if (error) {
      if (isMissingRelationError(error)) { setProductApprovals(prev => [localRec, ...prev]); return { ok: true }; }
      showToast?.(error.message, 'error'); return { ok: false };
    }
    if (data) setProductApprovals(prev => [mapApprovalFromDb(data), ...prev]);
    return { ok: true };
  };

  const updateProductApproval = async (id, patch) => {
    const clean = sanitizeObject(patch);
    setProductApprovals(prev => prev.map(p => p.id === id ? { ...p, ...clean } : p));
    if (!supabase) return { ok: true };
    const dbPatch = {};
    if (clean.product !== undefined) dbPatch.product_name = clean.product;
    if (clean.vendor !== undefined) dbPatch.vendor_name = clean.vendor;
    if (clean.category !== undefined) dbPatch.category = clean.category;
    if (clean.qty !== undefined) dbPatch.quantity = Number(clean.qty) || 1;
    if (clean.price !== undefined) dbPatch.unit_price = Number(clean.price) || 0;
    if (clean.equipment !== undefined) dbPatch.linked_equipment = clean.equipment;
    if (clean.status !== undefined) dbPatch.approval_status = clean.status;
    let { data, error } = await supabase.from('approval_of_products').update(dbPatch).eq('approval_id', id).select().single();
    if (error && String(error.message || '').toLowerCase().includes('linked_equipment')) {
      const legacyPatch = { ...dbPatch };
      delete legacyPatch.linked_equipment;
      ({ data, error } = await supabase.from('approval_of_products').update(legacyPatch).eq('approval_id', id).select().single());
    }
    if (!error && data) {
      setProductApprovals(prev => prev.map(p => p.id === id ? mapApprovalFromDb(data) : p));
    }
    return { ok: !error };
  };

  const deleteProductApproval = async (id) => {
    setProductApprovals(prev => prev.filter(p => p.id !== id));
    if (!supabase) return;
    await supabase.from('approval_of_products').delete().eq('approval_id', id);
  };

  // Amenities CRUD
  const addAmenity = async (item) => {
    const clean = sanitizeObject(item);
    const localRec = { id: Date.now(), ...clean, capacity: Number(clean.capacity) || 0, status: clean.status || 'Operational' };
    if (!supabase) { setAmenities(prev => [...prev, localRec]); return; }
    const { data, error } = await supabase.from('manage_amenities').insert({
      amenity_name: clean.name,
      site_location: clean.location,
      amenity_type: clean.type || 'Canteen',
      capacity: localRec.capacity,
      amenity_status: localRec.status,
    }).select().single();
    if (error) {
      if (isMissingRelationError(error)) { setAmenities(prev => [...prev, localRec]); return; }
      showToast?.(error.message, 'error'); return;
    }
    if (data) setAmenities(prev => [...prev, mapAmenityFromDb(data)]);
  };

  const updateAmenity = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const normalized = {
      ...clean,
      ...(clean.capacity !== undefined ? { capacity: Math.max(0, Number(clean.capacity) || 0) } : {}),
    };
    setAmenities(prev => prev.map(a => a.id === id ? { ...a, ...normalized } : a));
    if (!supabase) return { ok: true };
    const dbPatch = {};
    if (normalized.name !== undefined) dbPatch.amenity_name = normalized.name;
    if (normalized.location !== undefined) dbPatch.site_location = normalized.location;
    if (normalized.type !== undefined) dbPatch.amenity_type = normalized.type;
    if (normalized.capacity !== undefined) dbPatch.capacity = normalized.capacity;
    if (normalized.status !== undefined) dbPatch.amenity_status = normalized.status;
    const { data, error } = await supabase.from('manage_amenities').update(dbPatch).eq('amenity_id', id).select().single();
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setAmenities(prev => prev.map(a => a.id === id ? mapAmenityFromDb(data) : a));
    return { ok: true };
  };

  const deleteAmenity = async (id) => {
    setAmenities(prev => prev.filter(a => a.id !== id));
    if (!supabase) return;
    await supabase.from('manage_amenities').delete().eq('amenity_id', id);
  };

  // Infrastructure CRUD
  const addInfrastructure = async (item) => {
    const clean = sanitizeObject(item);
    const localRec = { id: Date.now(), ...clean, status: clean.status || 'Active', contractor: clean.contractor || '-' };
    if (!supabase) { setInfrastructure(prev => [...prev, localRec]); return { ok: true }; }
    const { data, error } = await supabase.from('manage_infrastructure').insert({
      infra_name: clean.name,
      site_location: clean.site,
      infra_type: clean.type || 'Road',
      contractor: localRec.contractor,
      infra_status: localRec.status,
    }).select().single();
    if (error) {
      if (isMissingRelationError(error)) { setInfrastructure(prev => [...prev, localRec]); return { ok: true }; }
      showToast?.(error.message, 'error'); return { ok: false };
    }
    if (data) setInfrastructure(prev => [...prev, mapInfraFromDb(data)]);
    return { ok: true };
  };

  const updateInfrastructure = async (id, patch) => {
    const clean = sanitizeObject(patch);
    setInfrastructure(prev => prev.map(inf => inf.id === id ? { ...inf, ...clean } : inf));
    if (!supabase) return { ok: true };
    const dbPatch = {};
    if (clean.name !== undefined) dbPatch.infra_name = clean.name;
    if (clean.site !== undefined) dbPatch.site_location = clean.site;
    if (clean.type !== undefined) dbPatch.infra_type = clean.type;
    if (clean.contractor !== undefined) dbPatch.contractor = clean.contractor;
    if (clean.status !== undefined) dbPatch.infra_status = clean.status;
    const { data, error } = await supabase.from('manage_infrastructure').update(dbPatch).eq('infra_id', id).select().single();
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setInfrastructure(prev => prev.map(inf => inf.id === id ? mapInfraFromDb(data) : inf));
    return { ok: true };
  };

  const deleteInfrastructure = async (id) => {
    setInfrastructure(prev => prev.filter(i => i.id !== id));
    if (!supabase) return;
    await supabase.from('manage_infrastructure').delete().eq('infra_id', id);
  };

  // Slots CRUD (supports pending client requests + admin approval/edit/delete)
  const addSlot = async (item) => {
    const clean = sanitizeObject(item);
    const localRec = {
      id: Date.now(),
      date: clean.date || new Date().toISOString().split('T')[0],
      timeFrom: clean.timeFrom || '09:00',
      timeTo: clean.timeTo || '10:00',
      capacity: Math.max(1, Number(clean.capacity) || 1),
      type: clean.type || 'Site Visit',
      project: clean.project || 'General',
      requestedBy: clean.requestedBy || '',
      requestedEmail: clean.requestedEmail || '',
      notes: clean.notes || '',
      status: clean.status || (user?.role === 'client' ? 'Pending' : 'Approved'),
    };
    setSlots(prev => {
      const next = [...prev, localRec];
      saveJson(SLOTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true, data: localRec };
    const corePayload = {
      slot_date: localRec.date,
      time_from: localRec.timeFrom,
      time_to: localRec.timeTo,
      capacity: localRec.capacity,
      slot_type: localRec.type,
    };
    let { data, error } = await supabase.from('manage_slots').insert({
      ...corePayload,
      project_name: localRec.project,
      requested_by: localRec.requestedBy,
      requested_email: localRec.requestedEmail,
      notes: localRec.notes,
      slot_status: localRec.status,
    }).select().single();
    if (error && !isMissingRelationError(error)) {
      const fallback = await supabase.from('manage_slots').insert({
        ...corePayload,
        slot_type: ['Site Visit', 'Consultation', 'Meeting'].includes(corePayload.slot_type) ? corePayload.slot_type : 'Meeting',
      }).select().single();
      data = fallback.data;
      error = fallback.error;
    }
    if (!error && data) {
      const mapped = mapSlotFromDb(data);
      setSlots(prev => {
        const next = prev.map(s => s.id === localRec.id ? mapped : s);
        saveJson(SLOTS_STORAGE_KEY, next);
        return next;
      });
      return { ok: true, data: mapped };
    }
    return { ok: true, data: localRec };
  };

  const updateSlot = async (id, patch) => {
    const clean = sanitizeObject(patch);
    setSlots(prev => {
      const next = prev.map(s => s.id === id ? { ...s, ...clean, ...(clean.capacity !== undefined ? { capacity: Math.max(1, Number(clean.capacity) || 1) } : {}) } : s);
      saveJson(SLOTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    const dbPatch = {};
    if (clean.date !== undefined) dbPatch.slot_date = clean.date;
    if (clean.timeFrom !== undefined) dbPatch.time_from = clean.timeFrom;
    if (clean.timeTo !== undefined) dbPatch.time_to = clean.timeTo;
    if (clean.capacity !== undefined) dbPatch.capacity = Math.max(1, Number(clean.capacity) || 1);
    if (clean.type !== undefined) dbPatch.slot_type = clean.type;
    if (clean.project !== undefined) dbPatch.project_name = clean.project || 'General';
    if (clean.requestedBy !== undefined) dbPatch.requested_by = clean.requestedBy;
    if (clean.requestedEmail !== undefined) dbPatch.requested_email = clean.requestedEmail;
    if (clean.notes !== undefined) dbPatch.notes = clean.notes;
    if (clean.status !== undefined) dbPatch.slot_status = clean.status;
    dbPatch.updated_at = new Date().toISOString();
    await supabase.from('manage_slots').update(dbPatch).eq('slot_id', id);
    return { ok: true };
  };

  const deleteSlot = async (id) => {
    setSlots(prev => {
      const next = prev.filter(s => s.id !== id);
      saveJson(SLOTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    await supabase.from('manage_slots').delete().eq('slot_id', id);
    return { ok: true };
  };

  // Safety Checklist & Temporal Audit Archive (Admin + Safety Manager Governance)
  const toggleCheck = async (id) => {
    const current = checklist.find(c => c.id === id);
    if (!current) return;
    const nextChecked = !current.checked;
    const nextStatus = nextChecked ? 'Complied' : 'Non-Complied';
    setChecklist(prev => prev.map(c => (
      c.id === id ? { ...c, checked: nextChecked, complianceStatus: nextStatus } : c
    )));
    if (!supabase) return;
    const { data, error } = await supabase
      .from('safety_checklist')
      .update({ compliance_status: nextStatus })
      .eq('checklist_id', id)
      .select()
      .single();
    if (error && !isMissingRelationError(error)) { showToast?.(error.message, 'error'); return; }
    if (data) setChecklist(prev => prev.map(c => c.id === id ? mapChecklistFromDb(data) : c));
  };

  const addChecklistItem = async (rule) => {
    const clean = sanitizeObject(rule);
    const cleanDesc = String(clean.description || '').trim();
    if (cleanDesc && !isAlphabeticalName(cleanDesc)) {
      showToast?.(`Guideline Description: ${ALPHA_NAME_ERROR}`, 'error');
      return { ok: false };
    }
    const creatorName = clean.createdByName || user?.name || 'System';
    const creatorRole = clean.createdByRole || user?.role || 'safety';
    const creatorEmail = clean.createdByEmail || user?.email || '';
    const auditDate = clean.auditDate || new Date().toISOString().split('T')[0];

    const localRec = {
      id: Date.now(),
      item: clean.item,
      category: clean.category || 'PPE',
      description: cleanDesc,
      critical: Boolean(clean.critical),
      checked: false,
      complianceStatus: 'Under Review',
      auditDate,
      createdByName: creatorName,
      createdByRole: creatorRole,
      createdByEmail: creatorEmail,
      updatedAt: new Date().toISOString(),
    };

    if (!supabase) {
      setChecklist(prev => [...prev, localRec]);
      return { ok: true, data: localRec };
    }

    const baseInsert = {
      rule_name: localRec.item,
      category: localRec.category,
      description: localRec.description,
      critical: localRec.critical,
      compliance_status: 'Under Review',
      audit_date: auditDate,
      created_by_name: creatorName,
      created_by_role: creatorRole,
      created_by_email: creatorEmail,
      updated_at: localRec.updatedAt,
    };

    let { data, error } = await supabase.from('safety_checklist').insert(baseInsert).select().single();

    if (error && /audit_date|created_by|updated_at/i.test(String(error.message || ''))) {
      const legacyInsert = {
        rule_name: localRec.item,
        category: localRec.category,
        description: localRec.description,
        critical: localRec.critical,
        compliance_status: 'Under Review',
      };
      ({ data, error } = await supabase.from('safety_checklist').insert(legacyInsert).select().single());
    }

    if (error) {
      if (isMissingRelationError(error)) {
        setChecklist(prev => [...prev, localRec]);
        return { ok: true, data: localRec };
      }
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) {
      const mapped = {
        ...mapChecklistFromDb(data),
        auditDate: data.audit_date || auditDate,
        createdByName: data.created_by_name || creatorName,
        createdByRole: data.created_by_role || creatorRole,
        createdByEmail: data.created_by_email || creatorEmail,
      };
      setChecklist(prev => [...prev, mapped]);
      return { ok: true, data: mapped };
    }
    return { ok: true };
  };

  const updateChecklistItem = async (id, patch) => {
    const clean = sanitizeObject(patch);
    if (clean.description !== undefined) {
      const cleanDesc = String(clean.description || '').trim();
      if (cleanDesc && !isAlphabeticalName(cleanDesc)) {
        showToast?.(`Guideline Description: ${ALPHA_NAME_ERROR}`, 'error');
        return { ok: false };
      }
    }

    setChecklist(prev => prev.map(c => (c.id === id ? { ...c, ...clean } : c)));
    if (!supabase) return { ok: true };

    const dbPatch = {};
    if (clean.item !== undefined) dbPatch.rule_name = clean.item;
    if (clean.category !== undefined) dbPatch.category = clean.category;
    if (clean.description !== undefined) dbPatch.description = clean.description;
    if (patch.critical !== undefined) dbPatch.critical = Boolean(patch.critical);
    if (clean.complianceStatus !== undefined) dbPatch.compliance_status = clean.complianceStatus;
    if (clean.auditDate !== undefined) dbPatch.audit_date = clean.auditDate;
    dbPatch.updated_at = new Date().toISOString();

    let { data, error } = await supabase.from('safety_checklist').update(dbPatch).eq('checklist_id', id).select().single();
    if (error && /audit_date|updated_at/i.test(String(error.message || ''))) {
      const legacyPatch = { ...dbPatch };
      delete legacyPatch.audit_date;
      delete legacyPatch.updated_at;
      ({ data, error } = await supabase.from('safety_checklist').update(legacyPatch).eq('checklist_id', id).select().single());
    }
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    if (data) setChecklist(prev => prev.map(c => c.id === id ? mapChecklistFromDb(data) : c));
    return { ok: true };
  };

  const deleteChecklistItem = async (id) => {
    setChecklist(prev => prev.filter(c => c.id !== id));
    if (!supabase) return { ok: true };
    const { error } = await supabase.from('safety_checklist').delete().eq('checklist_id', id);
    if (error && !isMissingRelationError(error)) {
      showToast?.(error.message, 'error');
      return { ok: false };
    }
    return { ok: true };
  };

  const submitSafetyAudit = (auditPayload = {}) => {
    const clean = sanitizeObject(auditPayload);
    const total = Number(clean.totalRules ?? checklist.length);
    const checkedCount = Number(clean.checkedCount ?? checklist.filter(c => c.checked).length);
    const scorePct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;
    const entry = {
      id: `audit-${Date.now()}`,
      auditDate: clean.auditDate || new Date().toISOString().split('T')[0],
      submittedBy: user?.name || clean.submittedBy || 'Safety Team',
      submittedRole: user?.role || clean.submittedRole || 'safety',
      totalRules: total,
      checkedCount,
      scorePct,
      notes: clean.notes || 'Routine weekly safety compliance audit archived',
    };
    setSafetyAuditLogs(prev => {
      const next = [entry, ...prev];
      saveJson(SAFETY_AUDIT_LOGS_STORAGE_KEY, next);
      return next;
    });
    return { ok: true, data: entry };
  };

  const deleteSafetyAudit = (auditId) => {
    setSafetyAuditLogs(prev => {
      const next = prev.filter(a => a.id !== auditId);
      saveJson(SAFETY_AUDIT_LOGS_STORAGE_KEY, next);
      return next;
    });
  };

  // Appointments (supports pending client bookings, approval/rejection, edit, delete)
  const addAppointment = async (apt) => {
    const clean = sanitizeObject(apt);
    const localApt = {
      ...clean,
      id: Date.now(),
      name: clean.name || user?.name || 'Client',
      email: clean.email || user?.email || '',
      slotId: apt.slotId || null,
      date: clean.date || new Date().toISOString().split('T')[0],
      time: clean.time || '10:00 AM',
      type: clean.type || 'Site Visit',
      project: clean.project || projects[0]?.name || 'Skyline Tower Phase-1',
      notes: clean.notes || '',
      decisionNote: clean.decisionNote || '',
      status: clean.status || 'Pending',
      updatedAt: new Date().toISOString(),
    };
    setAppointments(prev => {
      const next = [localApt, ...prev];
      saveJson(APPOINTMENTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true, data: localApt };
    const corePayload = {
      client_name: localApt.name,
      project_name: localApt.project,
      appointment_date: localApt.date,
      slot_time: localApt.time,
      appointment_type: localApt.type,
      notes: localApt.notes,
      appointment_status: localApt.status,
    };
    let { data, error } = await supabase.from('manage_appointments').insert({
      ...corePayload,
      client_email: localApt.email,
      slot_id: localApt.slotId,
      decision_note: localApt.decisionNote,
    }).select().single();
    if (error) {
      const fallbackStatus = ['Pending', 'Confirmed', 'Completed', 'Cancelled'].includes(corePayload.appointment_status)
        ? corePayload.appointment_status
        : (corePayload.appointment_status === 'Approved' ? 'Confirmed' : corePayload.appointment_status === 'Rejected' ? 'Cancelled' : 'Pending');
      const fallback = await supabase.from('manage_appointments').insert({
        ...corePayload,
        appointment_status: fallbackStatus,
      }).select().single();
      data = fallback.data;
      error = fallback.error;
    }
    if (!error && data) {
      const mapped = mapAppointmentFromDb(data);
      setAppointments(prev => {
        const next = prev.map(a => a.id === localApt.id ? mapped : a);
        saveJson(APPOINTMENTS_STORAGE_KEY, next);
        return next;
      });
      return { ok: true, data: mapped };
    }
    return { ok: true, data: localApt };
  };

  const updateAppointment = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const nowIso = new Date().toISOString();
    setAppointments(prev => {
      const next = prev.map(a => a.id === id ? { ...a, ...clean, ...(patch.slotId !== undefined ? { slotId: patch.slotId } : {}), updatedAt: nowIso } : a);
      saveJson(APPOINTMENTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    const coreDbPatch = {};
    if (clean.name !== undefined) coreDbPatch.client_name = clean.name;
    if (clean.project !== undefined) coreDbPatch.project_name = clean.project;
    if (clean.date !== undefined) coreDbPatch.appointment_date = clean.date;
    if (clean.time !== undefined) coreDbPatch.slot_time = clean.time;
    if (clean.type !== undefined) coreDbPatch.appointment_type = clean.type;
    if (clean.notes !== undefined) coreDbPatch.notes = clean.notes;
    if (clean.status !== undefined) coreDbPatch.appointment_status = clean.status;

    const fullDbPatch = {
      ...coreDbPatch,
      ...(clean.email !== undefined ? { client_email: clean.email } : {}),
      ...(patch.slotId !== undefined ? { slot_id: patch.slotId } : {}),
      ...(clean.decisionNote !== undefined ? { decision_note: clean.decisionNote } : {}),
      updated_at: nowIso,
    };

    const { error } = await supabase.from('manage_appointments').update(fullDbPatch).eq('appointment_id', id);
    if (error && Object.keys(coreDbPatch).length > 0) {
      const fallbackPatch = { ...coreDbPatch };
      if (fallbackPatch.appointment_status === 'Approved') fallbackPatch.appointment_status = 'Confirmed';
      if (fallbackPatch.appointment_status === 'Rejected') fallbackPatch.appointment_status = 'Cancelled';
      await supabase.from('manage_appointments').update(fallbackPatch).eq('appointment_id', id);
    }
    return { ok: true };
  };

  const updateAppointmentStatus = async (id, status, decisionNote) => (
    updateAppointment(id, {
      status,
      ...(decisionNote !== undefined ? { decisionNote } : {}),
    })
  );

  const deleteAppointment = async (id) => {
    setAppointments(prev => {
      const next = prev.filter(a => a.id !== id);
      saveJson(APPOINTMENTS_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    await supabase.from('manage_appointments').delete().eq('appointment_id', id);
    return { ok: true };
  };

  // Galleries (Project-Based & Multi-Image CRUD)
  const addGalleryItem = async (item) => {
    const rawImages = normalizeEquipmentImages(item?.imageUrls, item?.imageUrl || item?.filePath);
    const clean = sanitizeObject(item);
    const finalUrls = rawImages.imageUrls.length > 0 ? rawImages.imageUrls : ['/gallery/front-elevation.jpg'];
    const localItem = {
      id: clean.id || Date.now(),
      title: clean.title || 'Project Photo',
      project: clean.project || projects[0]?.name || 'Skyline Tower Phase-1',
      tag: clean.tag || 'Infrastructure',
      price: clean.price || '',
      area: clean.area || '',
      amenities: clean.amenities || '',
      description: clean.description || '',
      imageUrl: finalUrls[0],
      imageUrls: finalUrls,
      date: clean.date || new Date().toISOString().split('T')[0],
    };
    setGalleries(prev => {
      const next = [localItem, ...prev];
      saveJson(GALLERY_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true, data: localItem };

    const insertPayload = {
      title: localItem.title,
      project_name: localItem.project,
      media_tag: localItem.tag,
      price_label: localItem.price,
      area_label: localItem.area,
      amenities_text: localItem.amenities,
      description: localItem.description,
      image_url: localItem.imageUrl,
      image_urls: localItem.imageUrls,
      uploaded_date: localItem.date,
    };

    let { data, error } = await supabase.from('manage_galleries').insert(insertPayload).select().single();
    if (error && String(error.message || '').toLowerCase().includes('image_urls')) {
      const legacyPayload = {
        ...insertPayload,
        image_url: localItem.imageUrls.length > 1 ? JSON.stringify(localItem.imageUrls) : localItem.imageUrl,
      };
      delete legacyPayload.image_urls;
      ({ data, error } = await supabase.from('manage_galleries').insert(legacyPayload).select().single());
    }

    if (!error && data) {
      setGalleries(prev => {
        const next = prev.map(g => g.id === localItem.id ? mapGalleryFromDb(data) : g);
        saveJson(GALLERY_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: !error };
  };

  const updateGalleryItem = async (id, patch) => {
    const hasImagesPatch = patch && (patch.imageUrls !== undefined || patch.imageUrl !== undefined);
    const rawImages = hasImagesPatch ? normalizeEquipmentImages(patch.imageUrls, patch.imageUrl) : null;
    const clean = sanitizeObject(patch);

    setGalleries(prev => {
      const next = prev.map(g => (
        g.id === id
          ? {
              ...g,
              ...clean,
              ...(rawImages ? { imageUrl: rawImages.imageUrl, imageUrls: rawImages.imageUrls } : {}),
            }
          : g
      ));
      saveJson(GALLERY_STORAGE_KEY, next);
      return next;
    });

    if (!supabase) return { ok: true };
    const dbPatch = {};
    if (clean.title !== undefined) dbPatch.title = clean.title;
    if (clean.project !== undefined) dbPatch.project_name = clean.project;
    if (clean.tag !== undefined) dbPatch.media_tag = clean.tag;
    if (clean.price !== undefined) dbPatch.price_label = clean.price;
    if (clean.area !== undefined) dbPatch.area_label = clean.area;
    if (clean.amenities !== undefined) dbPatch.amenities_text = clean.amenities;
    if (clean.description !== undefined) dbPatch.description = clean.description;
    if (rawImages) {
      dbPatch.image_url = rawImages.imageUrl;
      dbPatch.image_urls = rawImages.imageUrls;
    }

    let { data, error } = await supabase.from('manage_galleries').update(dbPatch).eq('media_id', id).select().single();
    if (error && String(error.message || '').toLowerCase().includes('image_urls')) {
      const legacyPatch = {
        ...dbPatch,
        image_url: rawImages && rawImages.imageUrls.length > 1 ? JSON.stringify(rawImages.imageUrls) : (rawImages?.imageUrl ?? ''),
      };
      delete legacyPatch.image_urls;
      ({ data, error } = await supabase.from('manage_galleries').update(legacyPatch).eq('media_id', id).select().single());
    }
    if (!error && data) {
      setGalleries(prev => {
        const next = prev.map(g => g.id === id ? mapGalleryFromDb(data) : g);
        saveJson(GALLERY_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: !error };
  };

  const deleteGalleryItem = async (id) => {
    setGalleries(prev => {
      const next = prev.filter(item => item.id !== id);
      saveJson(GALLERY_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return;
    await supabase.from('manage_galleries').delete().eq('media_id', id);
  };

  // Enquiries
  const addEnquiry = async (enq) => {
    const clean = sanitizeObject(enq);
    const initialStatus = clean.status || 'New';
    const isSeenInitial = Boolean(enq.seen || initialStatus === 'Seen');
    const seenTimestamp = isSeenInitial ? (enq.seenAt || new Date().toISOString()) : null;
    const localEnq = {
      ...clean,
      id: Date.now(),
      date: clean.date || new Date().toISOString().split('T')[0],
      status: initialStatus,
      seen: isSeenInitial,
      seenAt: seenTimestamp,
      resentCount: 0,
      lastResentAt: null,
      updatedAt: new Date().toISOString(),
    };
    setEnquiries(prev => {
      const next = [localEnq, ...prev];
      saveJson(ENQUIRIES_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true, data: localEnq };
    const corePayload = {
      client_name: clean.name || 'Client',
      email: clean.email || user?.email || '',
      phone: clean.phone || '',
      enquiry_type: clean.type || 'Residential',
      project_name: clean.project || '-',
      budget_range: clean.budget || '-',
      message: clean.msg || '',
      enquiry_date: localEnq.date,
      enquiry_status: initialStatus,
    };
    let { data, error } = await supabase.from('manage_enquiries').insert({
      ...corePayload,
      is_seen: isSeenInitial,
      seen_at: seenTimestamp,
      resent_count: 0,
    }).select().single();
    if (error) {
      const fallbackStatus = ['New', 'Contacted', 'Closed'].includes(corePayload.enquiry_status) ? corePayload.enquiry_status : 'New';
      const fallback = await supabase.from('manage_enquiries').insert({
        ...corePayload,
        enquiry_status: fallbackStatus,
      }).select().single();
      data = fallback.data;
      error = fallback.error;
    }
    if (!error && data) {
      const mapped = mapEnquiryFromDb(data);
      setEnquiries(prev => {
        const next = prev.map(e => e.id === localEnq.id ? mapped : e);
        saveJson(ENQUIRIES_STORAGE_KEY, next);
        return next;
      });
      return { ok: true, data: mapped };
    }
    return { ok: true, data: localEnq };
  };

  const updateEnquiry = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const nowIso = new Date().toISOString();
    const hasExplicitSeen = Object.prototype.hasOwnProperty.call(patch, 'seen');
    const markedSeen = hasExplicitSeen
      ? Boolean(patch.seen)
      : (clean.status ? ['Seen', 'Contacted', 'Resent', 'Closed'].includes(clean.status) : undefined);

    const normalizedPatch = {
      ...clean,
      ...(markedSeen !== undefined ? { seen: markedSeen } : {}),
      ...(markedSeen === true && !clean.seenAt ? { seenAt: patch.seenAt || nowIso } : {}),
      ...(markedSeen === false ? { seenAt: null } : {}),
      ...(patch.resentCount !== undefined ? { resentCount: Number(patch.resentCount) || 0 } : {}),
      ...(patch.lastResentAt !== undefined ? { lastResentAt: patch.lastResentAt } : {}),
      updatedAt: nowIso,
    };

    setEnquiries(prev => {
      const next = prev.map(e => {
        if (e.id !== id) return e;
        const merged = { ...e, ...normalizedPatch };
        if (normalizedPatch.seen === true && e.seenAt && !patch.seenAt) {
          merged.seenAt = e.seenAt;
        }
        return merged;
      });
      saveJson(ENQUIRIES_STORAGE_KEY, next);
      return next;
    });

    if (!supabase) return { ok: true };

    const coreDbPatch = {};
    if (clean.name !== undefined) coreDbPatch.client_name = clean.name;
    if (clean.email !== undefined) coreDbPatch.email = clean.email;
    if (clean.phone !== undefined) coreDbPatch.phone = clean.phone;
    if (clean.type !== undefined) coreDbPatch.enquiry_type = clean.type;
    if (clean.project !== undefined) coreDbPatch.project_name = clean.project || '-';
    if (clean.budget !== undefined) coreDbPatch.budget_range = clean.budget || '-';
    if (clean.msg !== undefined) coreDbPatch.message = clean.msg;
    if (clean.date !== undefined) coreDbPatch.enquiry_date = clean.date;
    if (clean.status !== undefined) coreDbPatch.enquiry_status = clean.status;

    const fullDbPatch = {
      ...coreDbPatch,
      ...(normalizedPatch.seen !== undefined ? { is_seen: normalizedPatch.seen } : {}),
      ...(normalizedPatch.seenAt !== undefined ? { seen_at: normalizedPatch.seenAt } : {}),
      ...(normalizedPatch.resentCount !== undefined ? { resent_count: normalizedPatch.resentCount } : {}),
      ...(normalizedPatch.lastResentAt !== undefined ? { last_resent_at: normalizedPatch.lastResentAt } : {}),
      updated_at: nowIso,
    };

    const { error } = await supabase.from('manage_enquiries').update(fullDbPatch).eq('enquiry_id', id);
    if (error && Object.keys(coreDbPatch).length > 0) {
      const safeCorePatch = { ...coreDbPatch };
      if (safeCorePatch.enquiry_status && !['New', 'Contacted', 'Closed'].includes(safeCorePatch.enquiry_status)) {
        safeCorePatch.enquiry_status = safeCorePatch.enquiry_status === 'Resent' ? 'Contacted' : 'New';
      }
      await supabase.from('manage_enquiries').update(safeCorePatch).eq('enquiry_id', id);
    }
    return { ok: true };
  };

  const deleteEnquiry = async (id) => {
    setEnquiries(prev => {
      const next = prev.filter(e => e.id !== id);
      saveJson(ENQUIRIES_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    await supabase.from('manage_enquiries').delete().eq('enquiry_id', id);
    return { ok: true };
  };

  const resendEnquiry = async (id, options = {}) => {
    const target = enquiries.find(e => e.id === id);
    if (!target) return { ok: false };
    const nowIso = new Date().toISOString();
    const nextCount = (Number(target.resentCount) || 0) + 1;
    const followUpNote = typeof options.note === 'string' ? sanitizeText(options.note, 400).trim() : '';
    const updatedMsg = followUpNote
      ? `${target.msg}\n[Resent ${nowIso.slice(0, 10)}]: ${followUpNote}`
      : target.msg;

    await updateEnquiry(id, {
      status: 'Resent',
      seen: true,
      seenAt: target.seenAt || nowIso,
      resentCount: nextCount,
      lastResentAt: nowIso,
      msg: updatedMsg,
    });

    if (supabase) {
      const matchedProject = projects.find(p => p.name === target.project);
      await supabase.from('communication').insert({
        project_id: matchedProject?.id || null,
        sender_role: user?.role || 'admin',
        sender_id: Number(user?.dbId) || 1,
        receiver_role: options.recipientRole || 'client',
        message_text: `Resent enquiry #${id} (${target.name} • ${target.type}${target.email ? ` • ${target.email}` : ''})${followUpNote ? ` — ${followUpNote}` : ''}`,
      });
    }
    return { ok: true, resentCount: nextCount, lastResentAt: nowIso };
  };

  // Generate Reports Audit Log
  const logGeneratedReport = async (rep) => {
    const clean = sanitizeObject(rep);
    if (!supabase) return;
    const { data, error } = await supabase.from('generate_reports').insert({
      report_type: clean.reportType || 'all',
      location_filter: clean.locationFilter || 'All Locations',
      date_mode: clean.dateMode || 'single',
      start_date: clean.startDate || null,
      end_date: clean.endDate || null,
      generated_by: user?.name || 'Admin',
      record_count: Number(clean.recordCount) || 0,
      summary_text: clean.summaryText || '',
    }).select().single();
    if (!error && data) setReportLogs(prev => [data, ...prev]);
  };

  // Unified Incident & Issue Management (DB-synced, cross-departmental, notifications + audit logs)
  const recordIssueNotification = (entry) => {
    const notif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    setIssueNotifications(prev => {
      const next = [notif, ...prev].slice(0, 100);
      saveJson(ISSUE_NOTIFS_STORAGE_KEY, next);
      return next;
    });
  };

  const addIssue = async (issue) => {
    const clean = sanitizeObject(issue);
    const nowIso = new Date().toISOString();
    const today = nowIso.split('T')[0];
    const severity = clean.severity || 'Medium';
    const assignedDept = clean.assignedDept || (clean.category === 'Safety' ? 'safety' : clean.category === 'Equipment' || clean.category === 'Material' ? 'material' : 'civil');
    const assignedTo = clean.assignedTo || 'Unassigned';
    const reporter = clean.reporter || user?.name || 'Staff';
    const reporterRole = clean.reporterRole || user?.role || 'pm';

    const initialLog = {
      id: `log-${Date.now()}`,
      action: 'Reported',
      summary: `Created as ${severity} severity, assigned to ${assignedDept.toUpperCase()} (${assignedTo})`,
      performedBy: reporter,
      role: reporterRole,
      timestamp: nowIso,
    };

    const localIssue = normalizeIssueItem({
      id: Date.now(),
      title: clean.title || 'Site Incident',
      description: clean.description || '',
      category: clean.category || 'Structural',
      severity,
      status: 'Open',
      project: clean.project || projects[0]?.name || 'General',
      location: clean.location || '',
      reporter,
      reporterRole,
      assignedDept,
      assignedTo,
      dueDate: clean.dueDate || '',
      resolutionNote: '',
      date: today,
      auditLogs: [initialLog],
      updatedAt: nowIso,
    });

    setIssues(prev => {
      const next = [localIssue, ...prev];
      saveJson(ISSUES_STORAGE_KEY, next);
      return next;
    });

    recordIssueNotification({
      issueId: localIssue.id,
      title: localIssue.title,
      targetDept: assignedDept,
      targetUser: assignedTo,
      severity,
      message: `New ${severity} issue "${localIssue.title}" assigned to ${assignedDept.toUpperCase()} (${assignedTo}) on ${localIssue.project}.`,
    });

    if (supabase) {
      const { data, error } = await supabase.from('manage_issues').insert({
        title: localIssue.title,
        description: localIssue.description,
        category: localIssue.category,
        severity: localIssue.severity,
        issue_status: localIssue.status,
        project_name: localIssue.project,
        site_location: localIssue.location,
        reporter_name: localIssue.reporter,
        reporter_role: localIssue.reporterRole,
        assigned_department: localIssue.assignedDept,
        assigned_to: localIssue.assignedTo,
        due_date: localIssue.dueDate || null,
        resolution_note: '',
        audit_logs: localIssue.auditLogs,
        reported_date: localIssue.date,
        updated_at: nowIso,
      }).select().single();
      if (!error && data) {
        const mapped = mapIssueFromDb(data);
        setIssues(prev => {
          const next = prev.map(i => i.id === localIssue.id ? mapped : i);
          saveJson(ISSUES_STORAGE_KEY, next);
          return next;
        });
      }
      const matchedProject = projects.find(p => p.name === localIssue.project);
      await supabase.from('communication').insert({
        project_id: matchedProject?.id || null,
        sender_role: reporterRole,
        sender_id: Number(user?.dbId) || 1,
        receiver_role: assignedDept,
        message_text: `[ISSUE ${severity.toUpperCase()}] ${localIssue.title} — Assigned to ${assignedTo} (${localIssue.project})`,
      });
    }
    return { ok: true, data: localIssue };
  };

  const updateIssue = async (id, patch, auditAction = 'Updated') => {
    const current = issues.find(i => i.id === id);
    if (!current) return { ok: false };
    const clean = sanitizeObject(patch);
    const nowIso = new Date().toISOString();

    const changes = [];
    if (clean.status && clean.status !== current.status) changes.push(`Status: ${current.status} -> ${clean.status}`);
    if (clean.severity && clean.severity !== current.severity) changes.push(`Severity: ${current.severity} -> ${clean.severity}`);
    if (clean.assignedDept && clean.assignedDept !== current.assignedDept) changes.push(`Dept: ${current.assignedDept} -> ${clean.assignedDept}`);
    if (clean.assignedTo && clean.assignedTo !== current.assignedTo) changes.push(`Assignee: ${current.assignedTo} -> ${clean.assignedTo}`);
    if (clean.resolutionNote !== undefined && clean.resolutionNote !== current.resolutionNote) changes.push('Updated resolution note');

    const logEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      action: auditAction,
      summary: changes.length > 0 ? changes.join(' | ') : 'Updated incident details',
      performedBy: user?.name || 'Staff',
      role: user?.role || 'admin',
      timestamp: nowIso,
    };

    const updated = {
      ...current,
      ...clean,
      updatedAt: nowIso,
      auditLogs: [logEntry, ...(Array.isArray(current.auditLogs) ? current.auditLogs : [])],
    };

    setIssues(prev => {
      const next = prev.map(i => i.id === id ? updated : i);
      saveJson(ISSUES_STORAGE_KEY, next);
      return next;
    });

    const escalated = clean.severity && ['High', 'Critical'].includes(clean.severity) && clean.severity !== current.severity;
    const reassigned = (clean.assignedDept && clean.assignedDept !== current.assignedDept) || (clean.assignedTo && clean.assignedTo !== current.assignedTo);
    if (escalated || reassigned || clean.status === 'Resolved') {
      recordIssueNotification({
        issueId: id,
        title: updated.title,
        targetDept: updated.assignedDept,
        targetUser: updated.assignedTo,
        severity: updated.severity,
        message: escalated
          ? `ESCALATED to ${updated.severity}: "${updated.title}"`
          : reassigned
            ? `Reassigned "${updated.title}" to ${updated.assignedDept.toUpperCase()} (${updated.assignedTo})`
            : `Resolved: "${updated.title}" by ${user?.name || 'Staff'}`,
      });
    }

    if (supabase) {
      const dbPatch = {
        audit_logs: updated.auditLogs,
        updated_at: nowIso,
      };
      if (clean.title !== undefined) dbPatch.title = updated.title;
      if (clean.description !== undefined) dbPatch.description = updated.description;
      if (clean.category !== undefined) dbPatch.category = updated.category;
      if (clean.severity !== undefined) dbPatch.severity = updated.severity;
      if (clean.status !== undefined) dbPatch.issue_status = updated.status;
      if (clean.project !== undefined) dbPatch.project_name = updated.project;
      if (clean.location !== undefined) dbPatch.site_location = updated.location;
      if (clean.assignedDept !== undefined) dbPatch.assigned_department = updated.assignedDept;
      if (clean.assignedTo !== undefined) dbPatch.assigned_to = updated.assignedTo;
      if (clean.dueDate !== undefined) dbPatch.due_date = updated.dueDate || null;
      if (clean.resolutionNote !== undefined) dbPatch.resolution_note = updated.resolutionNote;
      await supabase.from('manage_issues').update(dbPatch).eq('issue_id', id);
    }
    return { ok: true, data: updated };
  };

  const resolveIssue = async (id, resolutionNote = '') => (
    updateIssue(id, { status: 'Resolved', ...(resolutionNote ? { resolutionNote } : {}) }, 'Resolved')
  );

  const deleteIssue = async (id) => {
    setIssues(prev => {
      const next = prev.filter(i => i.id !== id);
      saveJson(ISSUES_STORAGE_KEY, next);
      return next;
    });
    if (!supabase) return { ok: true };
    await supabase.from('manage_issues').delete().eq('issue_id', id);
    return { ok: true };
  };

  const clearIssueNotifications = () => {
    setIssueNotifications([]);
    saveJson(ISSUE_NOTIFS_STORAGE_KEY, []);
  };

  const staffList = useMemo(() => users.filter(u => u.role !== 'client'), [users]);
  const pmUsers = useMemo(() => users.filter(u => u.role === 'pm'), [users]);
  const registeredClients = useMemo(() => {
    const byEmail = new Map();
    users
      .filter(u => u.role === 'client')
      .forEach(c => {
        const key = String(c.email || c.id || c.name || '').trim().toLowerCase();
        if (!key) return;
        if (!byEmail.has(key)) {
          byEmail.set(key, {
            id: c.id,
            name: c.name || c.email?.split('@')[0] || 'Client',
            email: c.email || '',
            phone: c.phone || '',
            createdAt: c.createdAt || null,
          });
        }
      });
    return Array.from(byEmail.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [users]);
  const roleOptions = useMemo(() => getAllRoleOptions(customRoles), [customRoles]);
  const staffRoleOptions = useMemo(() => roleOptions.filter(r => r.portalRole !== 'client'), [roleOptions]);

  const addSalary = async (sal) => {
    const clean = sanitizeObject(sal);
    const matchedStaff = users.find(
      u => (clean.email && u.email?.toLowerCase() === clean.email.toLowerCase()) ||
        (clean.name && u.name?.toLowerCase() === clean.name.toLowerCase())
    );
    const roleInfo = resolveRoleSelection(clean.customRole || clean.role || matchedStaff?.customRole || matchedStaff?.role || 'civil', customRoles);
    const portalRole = roleInfo?.portalRole || 'civil';
    const rec = {
      ...clean,
      id: Date.now(),
      email: clean.email || matchedStaff?.email || '',
      role: portalRole,
      customRole: roleInfo?.isCustom ? roleInfo.key : '',
      roleLabel: roleInfo?.label || getRoleConfig(portalRole).label,
      base: Math.max(0, Number(sal.base) || 0),
      allowance: Math.max(0, Number(sal.allowance) || 0),
      deduction: Math.max(0, Number(sal.deduction) || 0),
      status: sal.status || 'Pending',
    };
    setSalaries(prev => {
      const next = [rec, ...prev];
      saveJson(SALARIES_STORAGE_KEY, next);
      return next;
    });
    appendSalaryAudit('Added', rec);
    if (!supabase) return { ok: true };
    const { data, error } = await supabase.from('manage_salaries').insert({
      employee_name: rec.name,
      email: rec.email || '',
      role: rec.role || 'civil',
      salary_month: rec.month || '',
      base_salary: rec.base,
      bonus_allowance: rec.allowance,
      deduction: rec.deduction,
      payment_status: rec.status,
      auto_generated: Boolean(rec.autoGenerated),
    }).select().single();
    if (!error && data) {
      syncedTablesRef.current.salaries = true;
      setSalaries(prev => {
        const next = prev.map(s => s.id === rec.id ? { ...mapSalaryFromDb(data), customRole: rec.customRole, roleLabel: rec.roleLabel } : s);
        saveJson(SALARIES_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: true };
  };

  const updateSalary = async (id, patch) => {
    const clean = sanitizeObject(patch);
    const roleInfo = clean.role !== undefined ? resolveRoleSelection(clean.customRole || clean.role, customRoles) : null;
    const normalized = {
      ...clean,
      ...(roleInfo ? {
        role: roleInfo.portalRole,
        customRole: roleInfo.isCustom ? roleInfo.key : '',
        roleLabel: roleInfo.label,
      } : {}),
      ...(clean.base !== undefined ? { base: Math.max(0, Number(clean.base) || 0) } : {}),
      ...(clean.allowance !== undefined ? { allowance: Math.max(0, Number(clean.allowance) || 0) } : {}),
      ...(clean.deduction !== undefined ? { deduction: Math.max(0, Number(clean.deduction) || 0) } : {}),
    };
    const target = salaries.find(s => s.id === id);
    setSalaries(prev => {
      const next = prev.map(s => s.id === id ? { ...s, ...normalized } : s);
      saveJson(SALARIES_STORAGE_KEY, next);
      return next;
    });
    if (target) {
      appendSalaryAudit(normalized.status === 'Paid' ? 'Paid' : 'Updated', { ...target, ...normalized });
    }
    if (!supabase) return { ok: true };
    const dbPatch = { updated_at: new Date().toISOString() };
    if (normalized.name !== undefined) dbPatch.employee_name = normalized.name;
    if (normalized.role !== undefined) dbPatch.role = normalized.role;
    if (normalized.month !== undefined) dbPatch.salary_month = normalized.month;
    if (normalized.base !== undefined) dbPatch.base_salary = normalized.base;
    if (normalized.allowance !== undefined) dbPatch.bonus_allowance = normalized.allowance;
    if (normalized.deduction !== undefined) dbPatch.deduction = normalized.deduction;
    if (normalized.status !== undefined) dbPatch.payment_status = normalized.status;
    const { data, error } = await supabase.from('manage_salaries').update(dbPatch).eq('salary_id', id).select().single();
    if (!error && data) {
      syncedTablesRef.current.salaries = true;
      setSalaries(prev => {
        const next = prev.map(s => s.id === id ? { ...mapSalaryFromDb(data), ...(normalized.roleLabel ? { customRole: normalized.customRole, roleLabel: normalized.roleLabel } : {}) } : s);
        saveJson(SALARIES_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: true };
  };

  const deleteSalary = async (id) => {
    const target = salaries.find(s => s.id === id);
    setSalaries(prev => {
      const next = prev.filter(s => s.id !== id);
      saveJson(SALARIES_STORAGE_KEY, next);
      return next;
    });
    if (target) appendSalaryAudit('Deleted', target);
    if (!supabase) return;
    await supabase.from('manage_salaries').delete().eq('salary_id', id);
  };

  const recordTeamAttendance = async (payload = {}) => {
    const roleKey = String(payload.role || '').toLowerCase();
    if (!roleKey || roleKey === 'admin' || roleKey === 'client') {
      return { ok: false, error: 'Attendance tracking excludes Admin and Client accounts.' };
    }
    const meta = TEAM_ATTENDANCE_TABLE_MAP[roleKey];
    if (!meta) {
      return { ok: false, error: `Unsupported role for attendance: ${roleKey}` };
    }

    const mode = payload.mode === 'check_out' ? 'check_out' : 'check_in';
    const isAdminOverride = Boolean(payload.adminOverride);
    const nowDate = new Date();
    const todayStr = payload.date || nowDate.toISOString().slice(0, 10);
    const win = evaluateAttendanceWindow(payload.workflows, mode, nowDate);

    if (!isAdminOverride && mode !== 'leave' && payload.status !== 'On Leave' && !win.allowed) {
      return { ok: false, error: win.message, window: win };
    }

    const entityId = payload.entityId ?? payload.dbId ?? payload.id;
    const memberKey = `${meta.table}:${entityId}`;
    const existingMap = teamAttendance[memberKey] || {};
    const existingDay = existingMap[todayStr] || {};
    const timeStr = payload.timeLabel || formatTime12(nowDate);

    let nextStatus = payload.status;
    if (!nextStatus) {
      if (mode === 'check_out') {
        nextStatus = existingDay.status || 'Present';
      } else {
        nextStatus = win.isLate ? 'Late' : 'Present';
      }
    }

    const entry = {
      date: todayStr,
      status: nextStatus,
      checkIn: mode === 'check_in' ? (payload.checkIn || existingDay.checkIn || timeStr) : (existingDay.checkIn || payload.checkIn || null),
      checkOut: mode === 'check_out' ? (payload.checkOut || timeStr) : (existingDay.checkOut || null),
      role: roleKey,
      roleLabel: meta.label,
      entityTable: meta.table,
      entityId,
      name: payload.name || existingDay.name || 'Team Member',
      email: payload.email || existingDay.email || '',
      site: payload.site || existingDay.site || '',
      notes: sanitizeText(payload.notes || existingDay.notes || ''),
      via: payload.via || (isAdminOverride ? 'admin_portal' : 'profile_self'),
      loggedBy: payload.loggedBy || user?.name || payload.name || 'System',
      updatedAt: nowDate.toISOString(),
    };

    const nextDayMap = { ...existingMap, [todayStr]: entry };
    const nextAll = { ...teamAttendance, [memberKey]: nextDayMap };
    setTeamAttendance(nextAll);
    saveJson(TEAM_ATTENDANCE_STORAGE_KEY, nextAll);

    // Sync into dedicated role database table in Supabase
    if (supabase && entityId != null && !String(entityId).startsWith('local-')) {
      const historyArr = Object.values(nextDayMap)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, 90);
      const patch = {
        last_attendance_date: todayStr,
        last_attendance_status: entry.status,
        last_check_in: entry.checkIn,
        last_check_out: entry.checkOut,
        [meta.recordsCol]: historyArr,
      };
      const numericId = Number(entityId);
      const matchVal = Number.isFinite(numericId) && String(numericId) === String(entityId) ? numericId : entityId;
      try {
        await supabase.from(meta.table).update(patch).eq(meta.idCol, matchVal);
      } catch (err) {
        console.warn(`Team attendance sync skipped for ${meta.table}:`, err?.message || err);
      }

      // Mirror summary into public.attendance so reports stay consistent
      try {
        const dbAttRow = {
          attendance_date: todayStr,
          status: entry.status === 'Late' ? 'Late' : entry.status === 'Absent' ? 'Absent' : entry.status === 'On Leave' ? 'On Leave' : 'Present',
          worker_id: roleKey === 'worker' && Number.isFinite(numericId) ? numericId : null,
          remarks: `[${meta.label}] ${entry.name} (${meta.table}) In:${entry.checkIn || '-'} Out:${entry.checkOut || '-'}`,
        };
        await supabase.from('attendance').insert(dbAttRow);
      } catch {
        // Non-blocking fallback if attendance schema differs
      }
    }

    return { ok: true, entry, table: meta.table };
  };

  const getMemberAttendanceHistory = (roleKey, entityId) => {
    const meta = TEAM_ATTENDANCE_TABLE_MAP[String(roleKey || '').toLowerCase()];
    if (!meta || entityId == null) return [];
    const dayMap = teamAttendance[`${meta.table}:${entityId}`] || {};
    return Object.values(dayMap).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  };

  // === Unified Interconnected Approvals Workflow ===
  const addApprovalRequest = async (payload = {}) => {
    const clean = sanitizeObject(payload);
    const submitRole = String(clean.submittedRole || user?.role || 'civil').toLowerCase();
    const isPmSubmit = submitRole === 'pm';
    const isAdminSubmit = submitRole === 'admin';
    const nowIso = new Date().toISOString();
    const qty = Math.max(1, Number(clean.qty) || 1);
    const unitPrice = Math.max(0, Number(clean.unitPrice) || 0);
    const estimatedCost = clean.estimatedCost !== undefined ? Number(clean.estimatedCost) : qty * unitPrice;
    const status = isAdminSubmit
      ? (clean.status || 'Approved')
      : isPmSubmit
        ? 'Pending Admin Review'
        : 'Pending PM Review';
    const targetTier = isAdminSubmit || isPmSubmit ? 'Admin' : 'PM';
    const newReq = {
      id: `APR-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      title: clean.title || 'New Approval Request',
      category: clean.category || 'Material',
      description: clean.description || '',
      project: clean.project || projects?.[0]?.name || 'General Site',
      location: clean.location || activeBranchNames?.[0] || 'Ahmedabad',
      vendor: clean.vendor || '',
      equipment: clean.equipment || '',
      qty,
      unitPrice,
      estimatedCost,
      priority: clean.priority || 'Medium',
      submittedBy: clean.submittedBy || user?.name || 'Team Member',
      submittedRole: submitRole,
      submittedEmail: clean.submittedEmail || user?.email || '',
      targetTier,
      status,
      createdAt: nowIso,
      updatedAt: nowIso,
      auditTrail: [
        {
          action: isAdminSubmit
            ? 'Created by Admin'
            : isPmSubmit
              ? 'Submitted to Admin'
              : 'Submitted to PM & Admin',
          by: clean.submittedBy || user?.name || 'Team Member',
          role: submitRole,
          at: nowIso,
          note: clean.description || '',
        },
      ],
    };
    setApprovalRequests(prev => {
      const next = [newReq, ...prev];
      saveJson(APPROVAL_REQUESTS_STORAGE_KEY, next);
      return next;
    });

    // Mirror into communication #approvals channel automatically
    const notifyMsg = {
      id: `msg-apr-${Date.now()}`,
      channelId: 'approvals',
      from: newReq.submittedBy,
      fromEmail: newReq.submittedEmail,
      fromRole: newReq.submittedRole,
      text: `New ${newReq.priority} ${newReq.category} approval ${newReq.id}: "${newReq.title}" (${newReq.project}) → ${status}`,
      priority: newReq.priority === 'Critical' ? 'urgent' : newReq.priority === 'High' ? 'important' : 'normal',
      tag: 'Approval',
      sentAt: nowIso,
    };
    setChatMessages(prev => {
      const next = [...prev, notifyMsg];
      saveJson(CHAT_MESSAGES_STORAGE_KEY, next);
      return next;
    });

    // Mirror product/material items to legacy approval_of_products for Supabase sync
    if (supabase && (newReq.category === 'Material' || newReq.category === 'Equipment')) {
      try {
        await supabase.from('approval_of_products').insert({
          product_name: newReq.title,
          vendor_name: newReq.vendor || 'Internal',
          category: newReq.category,
          quantity: newReq.qty,
          unit_price: newReq.unitPrice,
          approval_status: status === 'Approved' ? 'Approved' : status === 'Rejected' ? 'Rejected' : 'Pending',
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, request: newReq };
  };

  const updateApprovalRequest = async (id, patch = {}, actionLabel = 'Updated') => {
    const nowIso = new Date().toISOString();
    const actorName = patch.actorName || user?.name || 'User';
    const actorRole = patch.actorRole || user?.role || 'admin';
    let updatedRef = null;
    setApprovalRequests(prev => {
      const next = prev.map(req => {
        if (req.id !== id) return req;
        const cleanPatch = { ...patch };
        delete cleanPatch.actorName;
        delete cleanPatch.actorRole;
        delete cleanPatch.decisionNote;
        const trailEntry = {
          action: actionLabel,
          by: actorName,
          role: actorRole,
          at: nowIso,
          note: patch.decisionNote || '',
        };
        updatedRef = {
          ...req,
          ...cleanPatch,
          updatedAt: nowIso,
          auditTrail: [...(req.auditTrail || []), trailEntry],
        };
        return updatedRef;
      });
      saveJson(APPROVAL_REQUESTS_STORAGE_KEY, next);
      return next;
    });
    if (updatedRef) {
      const notifyMsg = {
        id: `msg-apr-${Date.now()}`,
        channelId: 'approvals',
        from: actorName,
        fromEmail: user?.email || '',
        fromRole: actorRole,
        text: `${updatedRef.id} ("${updatedRef.title}") — ${actionLabel}${patch.decisionNote ? `: ${patch.decisionNote}` : ''}`,
        priority: actionLabel.includes('Escalated') ? 'important' : 'normal',
        tag: 'Approval',
        sentAt: nowIso,
      };
      setChatMessages(prev => {
        const next = [...prev, notifyMsg];
        saveJson(CHAT_MESSAGES_STORAGE_KEY, next);
        return next;
      });
    }
    return { ok: true, request: updatedRef };
  };

  const escalateApprovalToAdmin = async (id, note = '') => {
    return updateApprovalRequest(
      id,
      {
        status: 'Escalated to Admin',
        targetTier: 'Admin',
        pmDecisionBy: user?.name || 'Project Manager',
        pmDecisionNote: note || 'Escalated to Administration for final clearance.',
        decisionNote: note || 'Escalated to Administration for final clearance.',
      },
      'Escalated to Admin'
    );
  };

  const deleteApprovalRequest = async (id) => {
    setApprovalRequests(prev => {
      const next = prev.filter(req => req.id !== id);
      saveJson(APPROVAL_REQUESTS_STORAGE_KEY, next);
      return next;
    });
    return { ok: true };
  };

  // === Modern Team Communication Chat ===
  const sendChatMessage = async ({ channelId = 'general', text, priority = 'normal', tag = '' }) => {
    const cleanText = sanitizeText(String(text || '').trim());
    if (!cleanText) return { ok: false, error: 'Message cannot be empty.' };
    const nowIso = new Date().toISOString();
    const msg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channelId,
      from: user?.name || user?.email?.split('@')[0] || 'Team Member',
      fromEmail: user?.email || '',
      fromRole: user?.role || 'civil',
      text: cleanText,
      priority,
      tag: sanitizeText(tag || ''),
      sentAt: nowIso,
    };
    setChatMessages(prev => {
      const next = [...prev, msg];
      saveJson(CHAT_MESSAGES_STORAGE_KEY, next);
      return next;
    });

    if (supabase) {
      try {
        await supabase.from('communication').insert({
          sender_name: msg.from,
          sender_role: msg.fromRole,
          message: `[#${channelId}] ${cleanText}`,
          sent_at: nowIso,
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, message: msg };
  };

  // === Real-Time Site Inspections & Project Updates Sync ===
  const recordProjectUpdate = async (entry) => {
    const upd = {
      id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      project_id: entry.project_id ?? null,
      source_module: entry.source_module || 'inspection',
      record_id: String(entry.record_id || ''),
      summary: entry.summary || '',
      status: entry.status || '',
      severity: entry.severity || 'Medium',
      actor_name: entry.actor_name || user?.name || 'System',
      actor_role: entry.actor_role || user?.role || 'civil',
      created_at: new Date().toISOString(),
    };
    setProjectUpdates(prev => {
      const next = [upd, ...prev].slice(0, 60);
      saveJson(PROJECT_UPDATES_STORAGE_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from('project_updates').insert({
          project_id: upd.project_id && Number.isFinite(Number(upd.project_id)) ? Number(upd.project_id) : null,
          source_module: upd.source_module,
          record_id: upd.record_id,
          summary: upd.summary,
          status: upd.status,
          severity: upd.severity,
          actor_name: upd.actor_name,
          actor_role: upd.actor_role,
          created_at: upd.created_at,
        });
      } catch {
        // Non-blocking fallback if table is not yet migrated
      }
    }
  };

  const addInspection = async (payload = {}) => {
    const clean = sanitizeObject(payload);
    const nowIso = new Date().toISOString();
    const matchedProj = (projects || []).find(p => String(p.id) === String(clean.project_id));
    const localRec = {
      id: Date.now(),
      project_id: clean.project_id ? Number(clean.project_id) : (projects?.[0]?.id ?? 1),
      projectName: matchedProj?.name || clean.projectName || 'General Site',
      section_name: clean.section_name || 'Site General',
      item_name: clean.item_name || 'Inspection Item',
      severity: clean.severity || 'Medium',
      status: clean.status || 'Pending',
      inspector_notes: clean.inspector_notes || '',
      inspector_name: user?.name || 'Civil Engineer',
      inspector_role: user?.role || 'civil',
      inspector_email: user?.email || '',
      timestamp: nowIso,
      updated_at: nowIso,
    };

    setInspections(prev => {
      const next = [localRec, ...prev];
      saveJson(INSPECTIONS_STORAGE_KEY, next);
      return next;
    });

    await recordProjectUpdate({
      project_id: localRec.project_id,
      source_module: 'inspection',
      record_id: localRec.id,
      summary: `Added inspection "${localRec.item_name}" (${localRec.section_name}) as ${localRec.status}`,
      status: localRec.status,
      severity: localRec.severity,
      actor_name: localRec.inspector_name,
      actor_role: localRec.inspector_role,
    });

    if (supabase) {
      try {
        const { data, error } = await supabase.from('inspections').insert({
          project_id: Number.isFinite(Number(localRec.project_id)) ? Number(localRec.project_id) : null,
          section_name: localRec.section_name,
          item_name: localRec.item_name,
          severity: localRec.severity,
          status: localRec.status,
          inspector_notes: localRec.inspector_notes,
          inspector_name: localRec.inspector_name,
          inspector_role: localRec.inspector_role,
          inspector_email: localRec.inspector_email,
          timestamp: nowIso,
          updated_at: nowIso,
        }).select().single();
        if (!error && data) {
          setInspections(prev => {
            const next = prev.map(i => i.id === localRec.id ? { ...localRec, ...data, projectName: localRec.projectName } : i);
            saveJson(INSPECTIONS_STORAGE_KEY, next);
            return next;
          });
        }
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, inspection: localRec };
  };

  const updateInspection = async (id, patch = {}) => {
    const clean = sanitizeObject(patch);
    const nowIso = new Date().toISOString();
    let updatedRef = null;

    setInspections(prev => {
      const next = prev.map(item => {
        if (item.id !== id) return item;
        updatedRef = { ...item, ...clean, updated_at: nowIso };
        return updatedRef;
      });
      saveJson(INSPECTIONS_STORAGE_KEY, next);
      return next;
    });

    if (updatedRef) {
      await recordProjectUpdate({
        project_id: updatedRef.project_id,
        source_module: 'inspection',
        record_id: updatedRef.id,
        summary: `Updated "${updatedRef.item_name}" → ${updatedRef.status}${clean.status === 'Fail' ? ' (Escalated)' : ''}`,
        status: updatedRef.status,
        severity: updatedRef.severity,
        actor_name: user?.name || 'Inspector',
        actor_role: user?.role || 'civil',
      });

      if (clean.status === 'Fail' && updatedRef.severity === 'Critical') {
        setChatMessages(prev => {
          const msg = {
            id: `msg-ins-${Date.now()}`,
            channelId: 'engineering',
            from: user?.name || 'Civil Engineer',
            fromEmail: user?.email || '',
            fromRole: user?.role || 'civil',
            text: `CRITICAL Inspection Failure: "${updatedRef.item_name}" in ${updatedRef.section_name} (${updatedRef.projectName}). Immediate review required.`,
            priority: 'urgent',
            tag: 'Inspection',
            sentAt: nowIso,
          };
          const next = [...prev, msg];
          saveJson(CHAT_MESSAGES_STORAGE_KEY, next);
          return next;
        });
      }
    }

    if (supabase) {
      try {
        const dbPatch = { updated_at: nowIso };
        if (clean.status !== undefined) dbPatch.status = clean.status;
        if (clean.severity !== undefined) dbPatch.severity = clean.severity;
        if (clean.section_name !== undefined) dbPatch.section_name = clean.section_name;
        if (clean.item_name !== undefined) dbPatch.item_name = clean.item_name;
        if (clean.inspector_notes !== undefined) dbPatch.inspector_notes = clean.inspector_notes;
        await supabase.from('inspections').update(dbPatch).eq('id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, inspection: updatedRef };
  };

  const deleteInspection = async (id) => {
    setInspections(prev => {
      const next = prev.filter(i => i.id !== id);
      saveJson(INSPECTIONS_STORAGE_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from('inspections').delete().eq('id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true };
  };

  const addInspectionZone = (zoneName) => {
    const clean = sanitizeText(String(zoneName || '').trim());
    if (!clean) return { ok: false, error: 'Zone name cannot be empty.' };
    if (inspectionZones.some(z => z.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: 'Zone already exists.' };
    }
    setInspectionZones(prev => {
      const next = [...prev, clean];
      saveJson(INSPECTION_ZONES_STORAGE_KEY, next);
      return next;
    });
    return { ok: true, zone: clean };
  };

  const updateInspectionZone = (oldName, newName) => {
    const clean = sanitizeText(String(newName || '').trim());
    if (!clean) return { ok: false, error: 'Zone name cannot be empty.' };
    setInspectionZones(prev => {
      const next = prev.map(z => (z === oldName ? clean : z));
      saveJson(INSPECTION_ZONES_STORAGE_KEY, next);
      return next;
    });
    setInspections(prev => {
      const next = prev.map(i => (i.section_name === oldName ? { ...i, section_name: clean } : i));
      saveJson(INSPECTIONS_STORAGE_KEY, next);
      return next;
    });
    return { ok: true, zone: clean };
  };

  const deleteInspectionZone = (zoneName) => {
    setInspectionZones(prev => {
      const next = prev.filter(z => z !== zoneName);
      saveJson(INSPECTION_ZONES_STORAGE_KEY, next);
      return next;
    });
    return { ok: true };
  };

  // === Real-Time Work Completion Logs (Multi-Portal Sync) ===
  const addWorkCompletionLog = async (payload = {}) => {
    const clean = sanitizeObject(payload);
    const nowIso = new Date().toISOString();
    const planned = Math.max(0.1, Number(clean.planned) || 1);
    const achieved = Math.max(0, Number(clean.achieved) || 0);
    const completed = achieved >= planned || Boolean(clean.completed);
    const matchedProj = (projects || []).find(p => String(p.id) === String(clean.project_id));
    const localRec = {
      id: Date.now(),
      project_id: clean.project_id ? Number(clean.project_id) : (projects?.[0]?.id ?? 1),
      projectName: matchedProj?.name || clean.projectName || 'Assigned Site',
      phase: clean.phase || 'RCC',
      activity: clean.activity || 'Daily Work Entry',
      unit: clean.unit || 'Cu.M',
      planned,
      achieved: completed ? Math.max(achieved, planned) : achieved,
      date: clean.date || nowIso.slice(0, 10),
      completed,
      remarks: clean.remarks || '',
      proofUrls: Array.isArray(payload.proofUrls) ? payload.proofUrls : [],
      inspectorId: payload.inspectorId || String(user?.id || 'CE-001').slice(0, 12),
      inspectorName: user?.name || 'Civil Engineer',
      geoStamp: clean.geoStamp || 'GPS Verified',
      updatedAt: nowIso,
    };

    setWorkCompletion(prev => {
      const next = [localRec, ...prev];
      saveJson(WORK_COMPLETION_STORAGE_KEY, next);
      return next;
    });

    await recordProjectUpdate({
      project_id: localRec.project_id,
      source_module: 'work_completion',
      record_id: localRec.id,
      summary: `${localRec.phase}: "${localRec.activity}" — ${localRec.achieved}/${localRec.planned} ${localRec.unit} (${completed ? 'Completed' : `${Math.round((localRec.achieved / localRec.planned) * 100)}%`})`,
      status: completed ? 'Completed' : 'In Progress',
      severity: 'Medium',
      actor_name: localRec.inspectorName,
      actor_role: user?.role || 'civil',
    });

    if (supabase) {
      try {
        await supabase.from('work_completion').insert({
          project_id: Number.isFinite(Number(localRec.project_id)) ? Number(localRec.project_id) : null,
          activity: `[${localRec.phase}] ${localRec.activity}`,
          planned_qty: localRec.planned,
          achieved_qty: localRec.achieved,
          unit: localRec.unit,
          completion_date: localRec.date,
          remarks: localRec.remarks,
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, entry: localRec };
  };

  const updateWorkCompletionLog = async (id, patch = {}) => {
    const nowIso = new Date().toISOString();
    let updatedRef = null;
    setWorkCompletion(prev => {
      const next = prev.map(item => {
        if (item.id !== id) return item;
        const nextPlanned = patch.planned !== undefined ? Math.max(0.1, Number(patch.planned) || 1) : item.planned;
        const nextAchieved = patch.achieved !== undefined ? Math.max(0, Number(patch.achieved) || 0) : item.achieved;
        const nextCompleted = patch.completed !== undefined ? Boolean(patch.completed) : nextAchieved >= nextPlanned;
        updatedRef = {
          ...item,
          ...patch,
          planned: nextPlanned,
          achieved: nextCompleted && patch.completed === true ? Math.max(nextAchieved, nextPlanned) : nextAchieved,
          completed: nextCompleted,
          updatedAt: nowIso,
        };
        return updatedRef;
      });
      saveJson(WORK_COMPLETION_STORAGE_KEY, next);
      return next;
    });

    if (updatedRef) {
      await recordProjectUpdate({
        project_id: updatedRef.project_id,
        source_module: 'work_completion',
        record_id: updatedRef.id,
        summary: `Updated "${updatedRef.activity}" → ${updatedRef.completed ? 'Completed (100%)' : `${Math.round((updatedRef.achieved / updatedRef.planned) * 100)}%`}`,
        status: updatedRef.completed ? 'Completed' : 'In Progress',
        severity: 'Low',
        actor_name: user?.name || 'Civil Engineer',
        actor_role: user?.role || 'civil',
      });
    }
    return { ok: true, entry: updatedRef };
  };

  const deleteWorkCompletionLog = (id) => {
    setWorkCompletion(prev => {
      const next = prev.filter(i => i.id !== id);
      saveJson(WORK_COMPLETION_STORAGE_KEY, next);
      return next;
    });
    return { ok: true };
  };

  // === Real-Time Material Consumption & Vendor Tracking ===
  const addMaterialConsumptionLog = async (payload = {}) => {
    const clean = sanitizeObject(payload);
    const nowIso = new Date().toISOString();
    const isManager = user?.role === 'admin' || user?.role === 'pm';
    const matchedProj = (projects || []).find(p => String(p.id) === String(clean.project_id));
    const localRec = {
      id: Date.now(),
      project_id: clean.project_id ? Number(clean.project_id) : (projects?.[0]?.id ?? 1),
      projectName: matchedProj?.name || clean.projectName || 'General Site',
      material_name: clean.material_name || 'Material Item',
      quantity: Math.max(0.01, Number(clean.quantity) || 1),
      unit: clean.unit || 'Bags',
      vendor_name: clean.vendor_name || '',
      purpose: clean.purpose || '',
      log_date: clean.log_date || nowIso.slice(0, 10),
      status: isManager ? (clean.status || 'Verified') : 'Pending',
      entered_by: user?.name || 'Civil Engineer',
      entered_role: user?.role || 'civil',
      verified_by: isManager ? (user?.name || 'Manager') : '',
      created_at: nowIso,
      updated_at: nowIso,
    };

    setMaterialConsumption(prev => {
      const next = [localRec, ...prev];
      saveJson(MATERIAL_CONSUMPTION_STORAGE_KEY, next);
      return next;
    });

    await recordProjectUpdate({
      project_id: localRec.project_id,
      source_module: 'material_consumption',
      record_id: localRec.id,
      summary: `Logged ${localRec.quantity} ${localRec.unit} ${localRec.material_name}${localRec.vendor_name ? ` (${localRec.vendor_name})` : ''} — ${localRec.status}`,
      status: localRec.status,
      severity: 'Low',
      actor_name: localRec.entered_by,
      actor_role: localRec.entered_role,
    });

    if (supabase) {
      try {
        await supabase.from('material_consumption').insert({
          project_id: Number.isFinite(Number(localRec.project_id)) ? Number(localRec.project_id) : null,
          material_name: localRec.material_name,
          quantity: localRec.quantity,
          unit: localRec.unit,
          vendor_name: localRec.vendor_name,
          purpose: localRec.purpose,
          log_date: localRec.log_date,
          status: localRec.status,
          entered_by: localRec.entered_by,
          entered_role: localRec.entered_role,
          verified_by: localRec.verified_by,
          created_at: nowIso,
          updated_at: nowIso,
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, entry: localRec };
  };

  const updateMaterialConsumptionLog = async (id, patch = {}) => {
    const nowIso = new Date().toISOString();
    let updatedRef = null;
    setMaterialConsumption(prev => {
      const next = prev.map(item => {
        if (item.id !== id) return item;
        updatedRef = {
          ...item,
          ...patch,
          verified_by: patch.status === 'Verified' || patch.status === 'Rejected' ? (user?.name || 'Manager') : item.verified_by,
          updated_at: nowIso,
        };
        return updatedRef;
      });
      saveJson(MATERIAL_CONSUMPTION_STORAGE_KEY, next);
      return next;
    });

    if (updatedRef && patch.status) {
      await recordProjectUpdate({
        project_id: updatedRef.project_id,
        source_module: 'material_consumption',
        record_id: updatedRef.id,
        summary: `Material log "${updatedRef.material_name}" marked ${updatedRef.status}`,
        status: updatedRef.status,
        severity: 'Low',
        actor_name: user?.name || 'Manager',
        actor_role: user?.role || 'pm',
      });
    }

    if (supabase) {
      try {
        const dbPatch = { updated_at: nowIso };
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (updatedRef?.verified_by !== undefined) dbPatch.verified_by = updatedRef.verified_by;
        await supabase.from('material_consumption').update(dbPatch).eq('consumption_id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, entry: updatedRef };
  };

  const deleteMaterialConsumptionLog = async (id) => {
    setMaterialConsumption(prev => {
      const next = prev.filter(i => i.id !== id);
      saveJson(MATERIAL_CONSUMPTION_STORAGE_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from('material_consumption').delete().eq('consumption_id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true };
  };

  // === Workforce Management & Automated Wage Calculation ===
  const addWorker = async (payload = {}) => {
    const clean = sanitizeObject(payload);
    const localRec = {
      id: Date.now(),
      name: clean.name || 'Site Worker',
      trade: clean.trade || clean.role || 'Mason',
      role: clean.trade || clean.role || 'Mason',
      daily_rate: Math.max(100, Number(clean.daily_rate) || 650),
      status: clean.status || 'Active',
      phone: clean.phone || '',
      site: clean.site || activeBranchNames?.[0] || 'Ahmedabad',
      supervisor: clean.supervisor || user?.name || 'Ravi Kumar',
    };
    setWorkers(prev => {
      const next = [localRec, ...prev];
      saveJson(WORKERS_STORAGE_KEY, next);
      return next;
    });
    await recordProjectUpdate({
      project_id: projects?.[0]?.id ?? 1,
      source_module: 'workforce',
      record_id: localRec.id,
      summary: `Added worker ${localRec.name} (${localRec.trade}, ₹${localRec.daily_rate}/day)`,
      status: localRec.status,
      severity: 'Low',
      actor_name: user?.name || 'Manager',
      actor_role: user?.role || 'civil',
    });
    if (supabase) {
      try {
        await supabase.from('worker').insert({
          name: localRec.name,
          fild: localRec.trade,
          trade: localRec.trade,
          daily_rate: localRec.daily_rate,
          status: localRec.status,
          contact_no: localRec.phone,
          site_location: localRec.site,
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, worker: localRec };
  };

  const updateWorker = async (id, patch = {}) => {
    setWorkers(prev => {
      const next = prev.map(w => (w.id === id ? { ...w, ...patch } : w));
      saveJson(WORKERS_STORAGE_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from('worker').update(patch).eq('worker_id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true };
  };

  const deleteWorker = async (id) => {
    setWorkers(prev => {
      const next = prev.filter(w => w.id !== id);
      saveJson(WORKERS_STORAGE_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from('worker').delete().eq('worker_id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true };
  };

  const recordWorkerAttendanceLog = async ({ worker, mode = 'punch_in', log_date, timeStr }) => {
    if (!worker) return { ok: false };
    const dateKey = log_date || new Date().toISOString().slice(0, 10);
    const nowHHMM = timeStr || new Date().toTimeString().slice(0, 5);
    const rate = Number(worker.daily_rate ?? worker.dailyRate ?? 650);

    let savedEntry = null;
    setWorkerLogs(prev => {
      const existing = prev.find(l => String(l.worker_id) === String(worker.id) && l.log_date === dateKey);
      if (existing) {
        const nextIn = mode === 'punch_in' ? nowHHMM : (existing.punch_in || nowHHMM);
        const nextOut = mode === 'punch_out' ? nowHHMM : existing.punch_out;
        const { hours, wage } = calcHoursAndWage(nextIn, nextOut, rate);
        savedEntry = {
          ...existing,
          punch_in: nextIn,
          punch_out: nextOut,
          hours_worked: hours,
          daily_rate_snapshot: rate,
          generated_wage: wage,
          status: mode === 'absent' ? 'Absent' : 'Present',
          logged_by: user?.name || 'Supervisor',
        };
        const next = prev.map(l => (l.id === existing.id ? savedEntry : l));
        saveJson(WORKER_LOGS_STORAGE_KEY, next);
        return next;
      }
      const nextIn = mode === 'punch_in' ? nowHHMM : (mode === 'absent' ? '' : '08:00');
      const nextOut = mode === 'punch_out' ? nowHHMM : '';
      const { hours, wage } = calcHoursAndWage(nextIn, nextOut, rate);
      savedEntry = {
        id: `wl-${Date.now()}`,
        worker_id: worker.id,
        workerName: worker.name,
        trade: worker.trade || worker.role || 'Mason',
        log_date: dateKey,
        punch_in: nextIn,
        punch_out: nextOut,
        hours_worked: hours,
        daily_rate_snapshot: rate,
        generated_wage: wage,
        status: mode === 'absent' ? 'Absent' : 'Present',
        logged_by: user?.name || 'Supervisor',
      };
      const next = [savedEntry, ...prev];
      saveJson(WORKER_LOGS_STORAGE_KEY, next);
      return next;
    });

    if (supabase && savedEntry) {
      try {
        await supabase.from('worker_attendance_logs').insert({
          worker_id: Number.isFinite(Number(worker.id)) ? Number(worker.id) : null,
          log_date: savedEntry.log_date,
          punch_in: savedEntry.punch_in,
          punch_out: savedEntry.punch_out,
          hours_worked: savedEntry.hours_worked,
          daily_rate_snapshot: savedEntry.daily_rate_snapshot,
          generated_wage: savedEntry.generated_wage,
          status: savedEntry.status,
          logged_by: savedEntry.logged_by,
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, log: savedEntry };
  };

  // === Bidirectional Purchase Orders (Material, PM & Admin Live Sync) ===
  const addPurchaseOrder = async (payload = {}) => {
    const clean = sanitizeObject(payload);
    const qty = Math.max(0.01, Number(clean.quantity) || 1);
    const unitPrice = Math.max(0, Number(clean.unit_price) || 0);
    const gstRate = Math.max(0, Number(clean.gst_rate ?? 18));
    const totalAmount = Math.round(qty * unitPrice * (1 + gstRate / 100));
    const nowIso = new Date().toISOString();
    const matchedProj = (projects || []).find(p => String(p.id) === String(clean.project_id));
    const poNum = clean.po_number || `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;

    const localRec = {
      id: Date.now(),
      po_number: poNum,
      project_id: clean.project_id ? Number(clean.project_id) : (projects?.[0]?.id ?? 1),
      projectName: matchedProj?.name || 'General Site',
      material_name: clean.material_name || 'Material Item',
      category: clean.category || 'Material',
      quantity: qty,
      unit: clean.unit || 'Bags',
      unit_price: unitPrice,
      gst_rate: gstRate,
      total_amount: totalAmount,
      supplier_name: clean.supplier_name || '',
      order_date: clean.order_date || nowIso.slice(0, 10),
      status: clean.status || 'Ordered',
      created_by: user?.name || 'Material Manager',
      created_at: nowIso,
    };

    setPurchaseOrders(prev => {
      const next = [localRec, ...prev];
      saveJson(PURCHASE_ORDERS_STORAGE_KEY, next);
      return next;
    });

    await recordProjectUpdate({
      project_id: localRec.project_id,
      source_module: 'purchase_orders',
      record_id: localRec.po_number,
      summary: `Created ${localRec.po_number}: ${localRec.quantity} ${localRec.unit} ${localRec.material_name} (₹${totalAmount.toLocaleString('en-IN')}) — ${localRec.status}`,
      status: localRec.status,
      severity: 'Low',
      actor_name: localRec.created_by,
      actor_role: user?.role || 'material',
    });

    if (supabase) {
      try {
        await supabase.from('purchase_orders').insert({
          po_number: localRec.po_number,
          project_id: Number.isFinite(Number(localRec.project_id)) ? Number(localRec.project_id) : null,
          material_name: localRec.material_name,
          category: localRec.category,
          quantity: localRec.quantity,
          unit: localRec.unit,
          unit_price: localRec.unit_price,
          gst_rate: localRec.gst_rate,
          total_amount: localRec.total_amount,
          supplier_name: localRec.supplier_name,
          order_date: localRec.order_date,
          status: localRec.status,
          created_by: localRec.created_by,
        });
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, po: localRec };
  };

  const updatePurchaseOrder = async (id, patch = {}) => {
    const nowIso = new Date().toISOString();
    let updatedRef = null;
    setPurchaseOrders(prev => {
      const next = prev.map(po => {
        if (po.id !== id) return po;
        updatedRef = { ...po, ...patch, updated_at: nowIso };
        return updatedRef;
      });
      saveJson(PURCHASE_ORDERS_STORAGE_KEY, next);
      return next;
    });

    if (updatedRef && patch.status) {
      await recordProjectUpdate({
        project_id: updatedRef.project_id,
        source_module: 'purchase_orders',
        record_id: updatedRef.po_number,
        summary: `${updatedRef.po_number} (${updatedRef.material_name}) status → ${updatedRef.status}`,
        status: updatedRef.status,
        severity: 'Low',
        actor_name: user?.name || 'Manager',
        actor_role: user?.role || 'material',
      });
    }

    if (supabase && updatedRef) {
      try {
        await supabase.from('purchase_orders').update({ status: updatedRef.status, updated_at: nowIso }).eq('po_id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true, po: updatedRef };
  };

  const deletePurchaseOrder = async (id) => {
    setPurchaseOrders(prev => {
      const next = prev.filter(p => p.id !== id);
      saveJson(PURCHASE_ORDERS_STORAGE_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from('purchase_orders').delete().eq('po_id', id);
      } catch {
        // Non-blocking fallback
      }
    }
    return { ok: true };
  };

  return (
    <AppContext.Provider value={{
      projects, setProjects, addProject, updateProject, deleteProject,
      projectTasks, addProjectTask, updateProjectTask, deleteProjectTask,
      projectTypes, addProjectType, updateProjectType, deleteProjectType,
      inventory, addInventoryItem, updateInventoryItem, deleteInventoryItem,
      equipment, setEquipment, addEquipment, updateEquipment, deleteEquipment,
      equipmentTypes, addEquipmentType, updateEquipmentType, deleteEquipmentType,
      attendance,
      teamAttendance, recordTeamAttendance, getMemberAttendanceHistory, evaluateAttendanceWindow,
      approvalRequests, addApprovalRequest, updateApprovalRequest, escalateApprovalToAdmin, deleteApprovalRequest,
      chatMessages, sendChatMessage,
      inspections, inspectionZones, addInspectionZone, updateInspectionZone, deleteInspectionZone, projectUpdates, addInspection, updateInspection, deleteInspection,
      addWorkCompletionLog, updateWorkCompletionLog, deleteWorkCompletionLog,
      materialConsumption, addMaterialConsumptionLog, updateMaterialConsumptionLog, deleteMaterialConsumptionLog,
      workerLogs, addWorker, updateWorker, deleteWorker, recordWorkerAttendanceLog,
      purchaseOrders, addPurchaseOrder, updatePurchaseOrder, deletePurchaseOrder,
      checklist, toggleCheck, addChecklistItem, updateChecklistItem, deleteChecklistItem,
      safetyAuditLogs, submitSafetyAudit, deleteSafetyAudit,
      enquiries, addEnquiry, updateEnquiry, deleteEnquiry, resendEnquiry,
      appointments, addAppointment, updateAppointment, updateAppointmentStatus, deleteAppointment,
      issues, addIssue, updateIssue, resolveIssue, deleteIssue, issueNotifications, clearIssueNotifications,
      workers, setWorkers,
      salaries, addSalary, updateSalary, deleteSalary, runMonthlyAutoSalary, salaryHistory, clearSalaryHistory,
      users, staffList, pmUsers, registeredClients, addUser, provisionUserAuth, updateUser, deleteUser,
      customRoles, roleOptions, staffRoleOptions, addCustomRoleType, deleteCustomRoleType,
      userHistory, clearUserHistory,
      galleries, addGalleryItem, updateGalleryItem, deleteGalleryItem,
      payments, addPayment, updatePayment, deletePayment,
      productApprovals, addProductApproval, updateProductApproval, deleteProductApproval,
      amenities, addAmenity, updateAmenity, deleteAmenity,
      infrastructure, addInfrastructure, updateInfrastructure, deleteInfrastructure,
      slots, addSlot, updateSlot, deleteSlot,
      reportLogs, logGeneratedReport,
      workCompletion, communication,
      companyInfo, updateCompanyInfo,
      companies, addCompany, updateCompany, deleteCompany,
      branches, activeBranchNames, addBranch, updateBranch, deleteBranch,
      vendors, addVendor, updateVendor, deleteVendor,
      systemAlerts, addSystemAlert, updateSystemAlert, deleteSystemAlert,
      gantt,
      loadingData,
      refreshAll,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
