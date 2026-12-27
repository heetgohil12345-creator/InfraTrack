// ============================================================
// INFRATRACK — Mock Data & Initial State
// ============================================================

export const USERS = [];

export const ROLE_MAP = {
  '@admin.com':    'admin',
  '@pm.com':       'pm',
  '@civil.com':    'civil',
  '@material.com': 'material',
  '@safety.com':   'safety',
  '@client.com':   'client',
};

export const ROLE_LABELS = {
  admin:    'Administrator',
  pm:       'Project Manager',
  civil:    'Civil Engineer',
  material: 'Material & Equipment Manager',
  safety:   'Safety Manager',
  client:   'Client',
};

export const PROJECTS = [
  { id: 1, name: 'Skyline Tower Phase-1',   type: 'Residential', status: 'Active',    site: 'Ahmedabad', progress: 68, pm: 'Heet Gohil',   startDate: '2024-01-10', endDate: '2025-06-30', budget: 4500000, spent: 3060000, client: 'Priya Desai' },
  { id: 2, name: 'Metro Bridge East',        type: 'Infrastructure', status: 'Active', site: 'Gandhinagar', progress: 41, pm: 'Kavya Joshi', startDate: '2024-03-15', endDate: '2025-12-31', budget: 8000000, spent: 3280000, client: 'Govt. Corp.' },
  { id: 3, name: 'Tech Park Complex',        type: 'Commercial',  status: 'Planning',  site: 'Surat',    progress: 12, pm: 'Heet Gohil',   startDate: '2024-07-01', endDate: '2026-03-31', budget: 6200000, spent: 744000, client: 'InfraVenture Ltd.' },
  { id: 4, name: 'Riverside Residency',      type: 'Residential', status: 'Completed', site: 'Vadodara', progress: 100, pm: 'Kavya Joshi', startDate: '2023-02-01', endDate: '2024-08-15', budget: 3100000, spent: 2975000, client: 'Mehta Housing' },
  { id: 5, name: 'Highway Extension NH-48',  type: 'Infrastructure', status: 'Active', site: 'Rajkot', progress: 55, pm: 'Heet Gohil', startDate: '2024-04-01', endDate: '2025-09-30', budget: 12000000, spent: 6600000, client: 'NHAI' },
];

export const INVENTORY = [
  { id: 1, name: 'Cement (OPC 53)',   category: 'Binding',    unit: 'Bags',  qty: 1240, minQty: 200, price: 380,  supplier: 'Ultratech Cement', location: 'Ahmedabad' },
  { id: 2, name: 'Steel Rebar 12mm', category: 'Metal',      unit: 'MT',    qty: 45,   minQty: 10,  price: 58000, supplier: 'JSW Steel',       location: 'Ahmedabad' },
  { id: 3, name: 'River Sand',        category: 'Aggregate',  unit: 'Cu.M',  qty: 320,  minQty: 50,  price: 1200, supplier: 'Local Supplier',   location: 'Gandhinagar' },
  { id: 4, name: 'Coarse Aggregate',  category: 'Aggregate',  unit: 'Cu.M',  qty: 280,  minQty: 60,  price: 950,  supplier: 'Stone Quarry',     location: 'Surat' },
  { id: 5, name: 'Bricks (Class A)',  category: 'Masonry',    unit: 'Units', qty: 42000,minQty: 5000,price: 8,    supplier: 'Brick Factory',    location: 'Rajkot' },
  { id: 6, name: 'Plywood 18mm',     category: 'Formwork',   unit: 'Sheets',qty: 180,  minQty: 30,  price: 1850, supplier: 'Wood Mart',        location: 'Ahmedabad' },
  { id: 7, name: 'Paint (Exterior)', category: 'Finishing',  unit: 'Ltrs',  qty: 560,  minQty: 100, price: 220,  supplier: 'Asian Paints',     location: 'Vadodara' },
  { id: 8, name: 'PVC Pipe 4"',      category: 'Plumbing',   unit: 'Mtr',   qty: 800,  minQty: 100, price: 180,  supplier: 'Supreme Pipes',    location: 'Surat' },
];

export const EQUIPMENT = [
  {
    id: 1, name: 'Tower Crane TC-200', type: 'Crane', status: 'Operational',
    project: 'Skyline Tower Phase-1', physicalLocation: 'Zone A - North Pad, Ahmedabad',
    lastService: '2026-11-01', operator: 'Ram Singh',
    imageUrl: '/equipment/crane-1.jpg',
    imageUrls: ['/equipment/crane-1.jpg', '/equipment/crane-2.jpg'],
  },
  {
    id: 2, name: 'Excavator JD-350', type: 'Excavator', status: 'In Use',
    project: 'Metro Bridge East', physicalLocation: 'Pier Sector 4, Gandhinagar',
    lastService: '2026-10-15', operator: 'Suresh Patel',
    imageUrl: '/equipment/excavator-1.jpg',
    imageUrls: ['/equipment/excavator-1.jpg', '/equipment/excavator-2.jpg'],
  },
  {
    id: 3, name: 'Concrete Mixer M-500', type: 'Mixer', status: 'Under Maintenance',
    project: 'Tech Park Complex', physicalLocation: 'Batch Yard B, Surat',
    lastService: '2026-09-20', operator: 'Nilesh Kumar',
    imageUrl: '/equipment/mixer-1.jpg',
    imageUrls: ['/equipment/mixer-1.jpg', '/equipment/mixer-2.jpg'],
  },
  {
    id: 4, name: 'Dump Truck DT-12', type: 'Transport', status: 'Operational',
    project: 'Highway Extension NH-48', physicalLocation: 'Chainage Km 18, Rajkot',
    lastService: '2026-11-10', operator: 'Ramesh Yadav',
    imageUrl: '/equipment/dump-truck-1.jpg',
    imageUrls: ['/equipment/dump-truck-1.jpg'],
  },
  {
    id: 5, name: 'Bulldozer D-155', type: 'Bulldozer', status: 'Idle',
    project: '-', physicalLocation: 'Central Machinery Yard, Ahmedabad',
    lastService: '2026-08-30', operator: '-',
    imageUrl: '/equipment/bulldozer-1.jpg',
    imageUrls: ['/equipment/bulldozer-1.jpg'],
  },
  {
    id: 6, name: 'Bar Bending Machine', type: 'Workshop', status: 'Operational',
    project: 'Skyline Tower Phase-1', physicalLocation: 'Rebar Fabrication Bay 2, Ahmedabad',
    lastService: '2026-10-05', operator: 'Prakash Verma',
    imageUrl: '/equipment/rebar-bender-1.jpg',
    imageUrls: ['/equipment/rebar-bender-1.jpg'],
  },
];

export const ATTENDANCE = [
  { date: '2024-12-01', present: 42, absent: 5, late: 3, total: 50 },
  { date: '2024-12-02', present: 45, absent: 3, late: 2, total: 50 },
  { date: '2024-12-03', present: 40, absent: 7, late: 3, total: 50 },
  { date: '2024-12-04', present: 43, absent: 4, late: 3, total: 50 },
  { date: '2024-12-05', present: 44, absent: 4, late: 2, total: 50 },
  { date: '2024-12-06', present: 38, absent: 8, late: 4, total: 50 },
  { date: '2024-12-07', present: 46, absent: 2, late: 2, total: 50 },
];

export const MATERIAL_CONSUMPTION = [
  { month: 'Jul', cement: 320, steel: 12, sand: 80, aggregate: 95 },
  { month: 'Aug', cement: 420, steel: 18, sand: 110, aggregate: 130 },
  { month: 'Sep', cement: 380, steel: 15, sand: 95, aggregate: 112 },
  { month: 'Oct', cement: 450, steel: 20, sand: 120, aggregate: 140 },
  { month: 'Nov', cement: 410, steel: 17, sand: 105, aggregate: 125 },
  { month: 'Dec', cement: 390, steel: 14, sand: 98, aggregate: 115 },
];

export const SALARIES = [
  { id: 1, name: 'Heet Gohil',    role: 'pm',       base: 65000, allowance: 8000, deduction: 2100, month: 'December 2024', status: 'Paid' },
  { id: 2, name: 'Ravi Kumar',    role: 'civil',    base: 52000, allowance: 6000, deduction: 1800, month: 'December 2024', status: 'Paid' },
  { id: 3, name: 'Sneha Mehta',   role: 'material', base: 48000, allowance: 5500, deduction: 1600, month: 'December 2024', status: 'Pending' },
  { id: 4, name: 'Yash Sharma',   role: 'safety',   base: 45000, allowance: 5000, deduction: 1500, month: 'December 2024', status: 'Paid' },
  { id: 5, name: 'Mihir Shah',    role: 'civil',    base: 50000, allowance: 5800, deduction: 1700, month: 'December 2024', status: 'Pending' },
  { id: 6, name: 'Kavya Joshi',   role: 'pm',       base: 62000, allowance: 7500, deduction: 2000, month: 'December 2024', status: 'Paid' },
];

export const ENQUIRIES = [
  { id: 1, name: 'Amit Verma',   email: 'amit@gmail.com', phone: '9898989898', type: 'Residential', msg: 'Interested in 2BHK flat in Ahmedabad area.', date: '2024-12-01', status: 'New' },
  { id: 2, name: 'Sunita Rao',   email: 'sunita@biz.com', phone: '9787878787', type: 'Commercial',  msg: 'Need office space approx 5000 sqft.', date: '2024-12-03', status: 'Contacted' },
  { id: 3, name: 'Gopal Singh',  email: 'gopal@mail.com', phone: '9676767676', type: 'Industrial',  msg: 'Warehouse construction inquiry 20000 sqft.', date: '2024-12-05', status: 'New' },
  { id: 4, name: 'Meena Shah',   email: 'meena@net.in',   phone: '9565656565', type: 'Residential', msg: '3BHK villa with garden in Surat.', date: '2024-12-06', status: 'Closed' },
];

export const APPOINTMENTS = [
  { id: 1, name: 'Priya Desai',  date: '2024-12-15', time: '10:00 AM', type: 'Site Visit',    project: 'Skyline Tower Phase-1',  status: 'Confirmed' },
  { id: 2, name: 'Amit Verma',   date: '2024-12-16', time: '11:30 AM', type: 'Consultation',  project: '-',                       status: 'Pending' },
  { id: 3, name: 'Corp. Client', date: '2024-12-18', time: '2:00 PM',  type: 'Project Review', project: 'Metro Bridge East',       status: 'Confirmed' },
];

export const SAFETY_CHECKLIST = [
  { id: 1, category: 'PPE',         item: 'Hard hats available and worn by all workers',       critical: true },
  { id: 2, category: 'PPE',         item: 'Safety vests / high-visibility jackets in use',    critical: true },
  { id: 3, category: 'PPE',         item: 'Safety boots worn on site',                         critical: false },
  { id: 4, category: 'Electrical',  item: 'All electrical connections properly insulated',      critical: true },
  { id: 5, category: 'Electrical',  item: 'GFCI protection on all temporary power outlets',   critical: true },
  { id: 6, category: 'Fire',        item: 'Fire extinguishers in place and inspected monthly', critical: true },
  { id: 7, category: 'Fire',        item: 'Emergency exit routes clearly marked',              critical: true },
  { id: 8, category: 'Scaffolding', item: 'Scaffolding boards secured and inspected',         critical: true },
  { id: 9, category: 'Scaffolding', item: 'Guardrails installed on all open edges',            critical: true },
  { id: 10, category: 'Housekeeping', item: 'Work area free of debris and trip hazards',      critical: false },
  { id: 11, category: 'Housekeeping', item: 'Materials stored safely and stacked properly',   critical: false },
  { id: 12, category: 'Equipment', item: 'Daily pre-use checks done for all machinery',        critical: true },
];

export const ISSUES = [
  { id: 1, title: 'Crack in column C-4', severity: 'High',   project: 'Skyline Tower Phase-1',  reporter: 'Ravi Kumar',  date: '2024-12-04', status: 'Open',     category: 'Structural' },
  { id: 2, title: 'Leakage in tank B-2', severity: 'Medium', project: 'Riverside Residency',     reporter: 'Mihir Shah',  date: '2024-12-02', status: 'In Progress', category: 'Plumbing' },
  { id: 3, title: 'Electrical short',    severity: 'High',   project: 'Metro Bridge East',        reporter: 'Ravi Kumar',  date: '2024-11-30', status: 'Resolved', category: 'Electrical' },
  { id: 4, title: 'Formwork misaligned', severity: 'Low',    project: 'Tech Park Complex',        reporter: 'Mihir Shah',  date: '2024-12-06', status: 'Open',     category: 'Structural' },
];

export const WORKERS = [
  { id: 1, name: 'Ram Singh',     trade: 'Mason',     daily: 650, status: 'Active', supervisor: 'Ravi Kumar', attendance: 24 },
  { id: 2, name: 'Mohan Patel',   trade: 'Carpenter', daily: 700, status: 'Active', supervisor: 'Ravi Kumar', attendance: 22 },
  { id: 3, name: 'Suresh Yadav',  trade: 'Welder',    daily: 750, status: 'Active', supervisor: 'Mihir Shah',  attendance: 20 },
  { id: 4, name: 'Dinesh Kumar',  trade: 'Plumber',   daily: 680, status: 'Inactive', supervisor: 'Mihir Shah', attendance: 0 },
  { id: 5, name: 'Raju Tiwari',   trade: 'Electrician', daily: 720, status: 'Active', supervisor: 'Ravi Kumar', attendance: 23 },
];

export const GANTT_DATA = [
  { id: 1, task: 'Site Preparation',    start: 0,  duration: 4,  status: 'done',       assignee: 'Ravi Kumar' },
  { id: 2, task: 'Foundation Work',     start: 3,  duration: 8,  status: 'done',       assignee: 'Mihir Shah' },
  { id: 3, task: 'Column & Slab L1',    start: 10, duration: 6,  status: 'done',       assignee: 'Ravi Kumar' },
  { id: 4, task: 'Column & Slab L2',    start: 15, duration: 6,  status: 'active',     assignee: 'Mihir Shah' },
  { id: 5, task: 'Brickwork L1-L3',     start: 18, duration: 10, status: 'active',     assignee: 'Ravi Kumar' },
  { id: 6, task: 'Electrical Rough-in', start: 22, duration: 8,  status: 'pending',    assignee: 'Suresh Yadav' },
  { id: 7, task: 'Plumbing Rough-in',   start: 24, duration: 6,  status: 'pending',    assignee: 'Raju Tiwari' },
  { id: 8, task: 'Plastering',          start: 30, duration: 8,  status: 'pending',    assignee: 'Ram Singh' },
  { id: 9, task: 'Finishing & Paint',   start: 36, duration: 6,  status: 'pending',    assignee: 'Mohan Patel' },
  { id: 10, task: 'Handover',           start: 42, duration: 2,  status: 'pending',    assignee: 'Heet Gohil' },
];

export const TEAM_MEMBERS = [
  { name: 'Manthan Kansara', role: '24012251010010', icon: 'M' },
  { name: 'Nishchay Patel',  role: '24012251010011', icon: 'N' },
  { name: 'Devsya Thakar',   role: '24012251010012', icon: 'D' },
  { name: 'Heet Gohil',      role: '24012251010014', icon: 'H' },
  { name: 'Kavya Shukla',    role: '24012251010016', icon: 'K' },
  { name: 'Om Jani',         role: '24012251010025', icon: 'O' },
];

export const COMPANY = {
  name: 'InfraTrack Construction Pvt. Ltd.',
  tagline: 'Department of Cloud Computing & Big Data — L J Polytechnic, Ahmedabad',
  address: 'Plot No. 42, GIDC Industrial Estate, Ahmedabad - 382445, Gujarat',
  phone: '+91-79-4000-1234',
  email: 'info@infratrack.co.in',
  website: 'www.infratrack.co.in',
  gst: 'U45200GJ2026PTC001014',
  pan: 'ABCDE1234F',
  founded: '2026',
  logo: 'IT',
};
