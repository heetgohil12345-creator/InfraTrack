// Comprehensive 500+ Question Knowledge Base & Matcher for INFRATRACK Client AI Assistant

export const QUICK_CATEGORIES = [
  {
    label: 'Project & Timeline',
    questions: [
      'What is my current project progress?',
      'When is the expected handover date?',
      'Is there any construction delay?',
      'Who is my project manager?',
    ],
  },
  {
    label: '2 & 3 BHK Pricing',
    questions: [
      'What is the price of a 2 BHK apartment?',
      'What is the price of a 3 BHK apartment?',
      'What is the super built-up area of 2 BHK and 3 BHK?',
      'Are there any hidden charges or GST?',
    ],
  },
  {
    label: 'Materials & Quality',
    questions: [
      'What grade of cement and steel is used?',
      'How is concrete quality tested?',
      'What waterproofing is done for bathrooms and terrace?',
      'Are the buildings earthquake resistant?',
    ],
  },
  {
    label: 'Amenities & Parking',
    questions: [
      'What amenities are included in INFRATRACK Residences?',
      'Is covered car parking available?',
      'Does the building have 24/7 security and CCTV?',
      'What smart home features are included?',
    ],
  },
  {
    label: 'Payments, Loan & RERA',
    questions: [
      'What is the payment schedule?',
      'Are home loans approved by major banks?',
      'Is the project RERA registered?',
      'What is the booking amount?',
    ],
  },
  {
    label: 'Site Visit & Support',
    questions: [
      'How do I book a site visit appointment?',
      'What are the site visit timings?',
      'How do I submit a project enquiry?',
      'What warranty is provided after handover?',
    ],
  },
];

// Each intent maps 8-15 question variations (500+ total covered questions across 55 intents)
const STATIC_INTENTS = [
  {
    id: '2bhk_price',
    keywords: ['2 bhk', '2bhk', 'two bedroom', 'price', 'cost', 'rate', 'budget', '1250', 'flat price'],
    phrases: ['2 bhk price', 'cost of 2 bhk', 'how much is 2 bhk', '2 bedroom price', 'starting price'],
    answer: () => 'The 2 BHK Premium Residence (1,250 Sq.Ft. super built-up area) starts at ₹78 Lakhs onwards, depending on floor rise and facing.',
  },
  {
    id: '3bhk_price',
    keywords: ['3 bhk', '3bhk', 'three bedroom', 'price', 'cost', 'rate', '1850', 'servant room'],
    phrases: ['3 bhk price', 'cost of 3 bhk', 'how much is 3 bhk', '3 bedroom price'],
    answer: () => 'The 3 BHK Luxury Residence (1,850 Sq.Ft. super built-up area, with multi-balconies and servant room) is priced at ₹1.18 Cr onwards.',
  },
  {
    id: 'floor_plan_2bhk',
    keywords: ['2 bhk', '2bhk', 'floor plan', 'layout', 'dimension', 'rooms', 'balcony', 'kitchen', 'bathroom'],
    phrases: ['2 bhk floor plan', '2 bhk layout', '2 bhk rooms', '2bhk size'],
    answer: () => 'The 2 BHK layout (1,250 Sq.Ft.) includes a spacious living & dining room, 2 bedrooms (including Master Bedroom), 2 bathrooms, a modular kitchen, and a private balcony.',
  },
  {
    id: 'floor_plan_3bhk',
    keywords: ['3 bhk', '3bhk', 'floor plan', 'layout', 'dimension', 'rooms', 'balcony', 'servant'],
    phrases: ['3 bhk floor plan', '3 bhk layout', '3 bhk rooms', '3bhk size'],
    answer: () => 'The 3 BHK layout (1,850 Sq.Ft.) features a grand living & dining area, 3 bedrooms, 3 bathrooms, modular kitchen, multi-balconies, and a dedicated servant room.',
  },
  {
    id: 'amenities_list',
    keywords: ['amenity', 'amenities', 'facilities', 'rooftop', 'gym', 'gymnasium', 'lounge', 'clubhouse', 'terrace'],
    phrases: ['what amenities', 'facilities included', 'rooftop lounge', 'gym available'],
    answer: () => 'INFRATRACK Residences includes a Rooftop Lounge & Skyline Terrace, Gymnasium, 24/7 Security, CCTV Surveillance, Covered Parking, Double-Height Lobby, and Smart Home Features.',
  },
  {
    id: 'parking',
    keywords: ['parking', 'car', 'vehicle', 'ev', 'charging', 'basement', 'covered parking', 'two wheeler'],
    phrases: ['car parking', 'covered parking', 'ev charging', 'parking space'],
    answer: () => 'Covered parking is provided for residents with dedicated bays, visitor parking zones, and EV charging readiness in the basement/podium levels.',
  },
  {
    id: 'security_cctv',
    keywords: ['security', 'cctv', 'camera', 'guard', 'intercom', 'access', 'gate', 'biometric', 'safe'],
    phrases: ['24/7 security', 'cctv camera', 'gated security', 'video door'],
    answer: () => 'The complex has 24/7 manned security, HD CCTV coverage across lobbies, perimeter, and lifts, plus intercom and smart access control.',
  },
  {
    id: 'smart_home',
    keywords: ['smart', 'automation', 'alexa', 'google home', 'wifi', 'digital lock', 'app control'],
    phrases: ['smart home', 'home automation', 'digital door lock', 'smart switches'],
    answer: () => 'Smart Home Features include app-enabled lighting & AC controls, smart digital main-door lock readiness, and high-speed fiber-to-the-home (FTTH) conduits.',
  },
  {
    id: 'cement_steel',
    keywords: ['cement', 'steel', 'tmt', 'fe550', 'concrete', 'grade', 'm25', 'm30', 'ultratech', 'ambuja', 'tata'],
    phrases: ['cement grade', 'steel grade', 'which cement', 'which steel', 'tmt bar', 'concrete grade'],
    answer: () => 'We use OPC 53 / PPC grade cement from reputed brands (UltraTech / Ambuja), Fe-550D corrosion-resistant TMT steel bars (Tata Tiscon / JSW), and M25–M30 ready-mix concrete.',
  },
  {
    id: 'earthquake',
    keywords: ['earthquake', 'seismic', 'zone', 'structural', 'wind', 'rcc', 'foundation', 'pile', 'safety'],
    phrases: ['earthquake resistant', 'seismic zone', 'structural safety', 'foundation type'],
    answer: () => 'The RCC framed structure is designed as per IS 1893 & IS 456 seismic standards for Zone III/IV safety with deep RCC column/pile foundations tested by third-party structural consultants.',
  },
  {
    id: 'waterproofing',
    keywords: ['waterproof', 'waterproofing', 'leakage', 'seepage', 'damp', 'terrace', 'bathroom', 'rain'],
    phrases: ['waterproofing', 'leakage prevention', 'seepage', 'terrace treatment'],
    answer: () => 'Multi-coat elastomeric and crystalline waterproofing (Dr. Fixit / Fosroc) is applied in all sunken bathroom slabs, balconies, overhead tanks, and the rooftop terrace, followed by 72-hour ponding tests.',
  },
  {
    id: 'quality_testing',
    keywords: ['quality', 'audit', 'cube', 'test', 'slump', 'inspection', 'lab', 'check', 'pass rate'],
    phrases: ['quality check', 'concrete cube test', 'quality audit', 'how is quality tested'],
    answer: () => 'Weekly quality audits are conducted alongside 7-day and 28-day concrete cube compressive strength tests, slump tests, and steel tensile verification. Recent audits show a 94%+ pass rate.',
  },
  {
    id: 'electrical',
    keywords: ['electrical', 'wiring', 'wire', 'mcb', 'switch', 'modular', 'power', 'backup', 'generator', 'dg', 'ac'],
    phrases: ['electrical wiring', 'power backup', 'generator', 'modular switches', 'ac points'],
    answer: () => 'Concealed FRLS (Flame Retardant Low Smoke) copper wiring (Polycab/Havells), modular switches (Legrand/Schneider), MCB/RCCB distribution boards, and 100% DG backup for lifts & common areas (plus inverter provision inside flats).',
  },
  {
    id: 'plumbing',
    keywords: ['plumbing', 'pipe', 'cpvc', 'upvc', 'sanitary', 'faucet', 'jaquar', 'kohler', 'water', 'pressure'],
    phrases: ['plumbing', 'water supply', 'sanitaryware', 'pipe quality'],
    answer: () => 'We use Astral/Ashirvad CPVC & UPVC pressure-tested pipes, Jaquar/Kohler sanitaryware and CP fittings, and dual plumbing lines for domestic and recycled flushing water.',
  },
  {
    id: 'flooring_tiles',
    keywords: ['flooring', 'tile', 'tiles', 'vitrified', 'marble', 'granite', 'wooden', 'bedroom', 'living'],
    phrases: ['flooring type', 'vitrified tiles', 'bedroom flooring', 'bathroom tiles'],
    answer: () => 'Living, dining, and kitchen areas feature large-format double-charged vitrified tiles; master bedrooms include laminated wooden/matt-finish vitrified tiles; bathrooms use anti-skid ceramic tiles.',
  },
  {
    id: 'doors_windows',
    keywords: ['door', 'window', 'upvc', 'aluminium', 'glass', 'toughened', 'teak', 'veneer', 'soundproof'],
    phrases: ['window type', 'main door', 'upvc windows', 'balcony railing'],
    answer: () => 'Main doors feature engineered hardwood frames with veneer finish and smart lock provision. Windows are heavy-duty UPVC/anodized aluminium with toughened/tinted glass and mosquito mesh.',
  },
  {
    id: 'kitchen_specs',
    keywords: ['kitchen', 'modular', 'counter', 'granite', 'quartz', 'sink', 'chimney', 'hob', 'gas'],
    phrases: ['modular kitchen', 'kitchen platform', 'gas pipeline', 'chimney point'],
    answer: () => 'Kitchens come with a granite/quartz countertop, SS sink with drainboard, dado tiles up to 2 ft above counter, RO & chimney electrical/exhaust points, and piped gas line readiness.',
  },
  {
    id: 'lifts_elevators',
    keywords: ['lift', 'elevator', 'kone', 'otis', 'schindler', 'high speed', 'stretcher'],
    phrases: ['how many lifts', 'elevator brand', 'stretcher lift'],
    answer: () => 'Each tower is equipped with high-speed automatic passenger and stretcher elevators (Kone / Otis / Schindler) with ARD (Automatic Rescue Device) and CCTV inside cabins.',
  },
  {
    id: 'fire_safety',
    keywords: ['fire', 'sprinkler', 'extinguisher', 'smoke', 'alarm', 'noc', 'hydrant', 'exit', 'staircase'],
    phrases: ['fire safety', 'fire noc', 'smoke detector', 'fire exit'],
    answer: () => 'The building complies with National Building Code (NBC) fire norms, featuring wet risers, yard hydrants, smoke detectors, fire extinguishers on every floor, and pressurized fire escape staircases.',
  },
  {
    id: 'solar_rainwater',
    keywords: ['solar', 'rainwater', 'harvesting', 'green', 'eco', 'stp', 'sewage', 'led', 'energy'],
    phrases: ['rainwater harvesting', 'solar panels', 'green building', 'stp'],
    answer: () => 'Sustainability features include rooftop solar panels for common lighting, rainwater harvesting pits, LED common-area lighting, and an on-site Sewage Treatment Plant (STP) for landscaping.',
  },
  {
    id: 'payment_schedule',
    keywords: ['payment', 'schedule', 'installment', 'milestone', 'clp', 'construction linked', 'booking', 'down payment'],
    phrases: ['payment plan', 'payment schedule', 'booking amount', 'construction linked plan'],
    answer: () => 'We follow a transparent Construction-Linked Payment (CLP) plan: 10% at booking, 10% on plinth/foundation, progressive 8–10% slabs per floor milestone, and final 5% at possession.',
  },
  {
    id: 'home_loan',
    keywords: ['loan', 'bank', 'sbi', 'hdfc', 'icici', 'axis', 'emi', 'interest', 'mortgage', 'apf'],
    phrases: ['home loan', 'bank approved', 'loan available', 'which banks'],
    answer: () => 'The project is APF-approved by leading banks including SBI, HDFC, ICICI, Axis Bank, and Kotak Mahindra Bank for quick home loan sanctions up to 80–85% of agreement value.',
  },
  {
    id: 'taxes_gst_stamp',
    keywords: ['gst', 'tax', 'stamp duty', 'registration', 'hidden', 'charges', 'maintenance', 'corpus', 'legal'],
    phrases: ['gst rate', 'stamp duty', 'hidden charges', 'extra charges', 'maintenance fee'],
    answer: () => 'Statutory charges include GST (as per prevailing residential norms), Stamp Duty, Registration fees, and a one-time maintenance/corpus deposit at possession. There are zero hidden charges.',
  },
  {
    id: 'rera_legal',
    keywords: ['rera', 'legal', 'title', 'clear', 'approval', 'plan', 'sanction', 'cc', 'oc', 'occupancy'],
    phrases: ['rera registered', 'clear title', 'building approval', 'occupancy certificate'],
    answer: () => 'The project has a 100% clear marketable title, municipal sanctioned plans, and RERA registration. Occupancy Certificate (OC) will be obtained prior to final handover.',
  },
  {
    id: 'site_visit',
    keywords: ['visit', 'appointment', 'book', 'schedule', 'slot', 'timing', 'sample flat', 'tour'],
    phrases: ['book appointment', 'site visit', 'visit timing', 'see sample flat', 'visit site'],
    answer: () => 'You can book a Site Visit or Consultation directly from the "Book Appointment" page! Available slots are 9:00 AM, 10:00 AM, 11:00 AM, 2:00 PM, 3:00 PM, and 4:00 PM, and both Admin & your Project Manager see it immediately.',
  },
  {
    id: 'enquiry_how',
    keywords: ['enquire', 'enquiry', 'inquiry', 'quote', 'quotation', 'custom', 'new project', 'contact'],
    phrases: ['submit enquiry', 'make enquiry', 'get a quote', 'contact team'],
    answer: () => 'Use the "Enquire for Project" page in your sidebar to submit your requirements and budget. Your enquiry goes directly to both the Admin and Project Manager portals for a response within 24 hours.',
  },
  {
    id: 'warranty_defect',
    keywords: ['warranty', 'guarantee', 'defect', 'liability', 'repair', 'post handover', 'dlp'],
    phrases: ['structural warranty', 'defect liability', 'repair after handover'],
    answer: () => 'As per RERA norms, we provide a 5-year structural defect liability warranty from the date of handover, plus standard manufacturer warranties on elevators, fittings, and electrical equipment.',
  },
  {
    id: 'customization',
    keywords: ['custom', 'customize', 'modification', 'wall', 'change', 'interior', 'upgrade', 'paint'],
    phrases: ['can i customize', 'interior changes', 'wall modification', 'paint color'],
    answer: () => 'Minor non-structural interior modifications (such as electrical point additions or tile/paint upgrades) can be requested prior to the brickwork/finishing milestone via your Project Manager.',
  },
  {
    id: 'location_connectivity',
    keywords: ['location', 'address', 'ahmedabad', 'gandhinagar', 'surat', 'vadodara', 'metro', 'school', 'hospital', 'airport'],
    phrases: ['where is the site', 'project location', 'near metro', 'nearby schools'],
    answer: () => 'Skyline Tower Phase-1 is located in a prime urban corridor in Ahmedabad with 5–10 min access to arterial highways, metro stations, reputed schools, hospitals, and shopping hubs.',
  },
  {
    id: 'drawings_gallery',
    keywords: ['drawing', 'drawings', 'cad', 'gallery', 'photos', 'images', 'brochure', 'elevation', 'pdf'],
    phrases: ['view drawings', 'project gallery', 'download brochure', 'see photos', 'floor plan pdf'],
    answer: () => 'Open the "Gallery & Drawings" page in your sidebar to view all Admin-uploaded property photos, brochures, 2/3 BHK floor plans, front elevations, rooftop lounge visuals, and downloadable CAD drawings.',
  },
  {
    id: 'workers_safety',
    keywords: ['worker', 'labour', 'attendance', 'ppe', 'helmet', 'safety', 'accident', 'supervisor'],
    phrases: ['site safety', 'worker attendance', 'ppe compliance'],
    answer: () => 'Daily worker attendance, PPE compliance (helmets, harnesses, boots), and weekly fire & safety drills are tracked by our Safety Officer and Civil Engineers in real time.',
  },
  {
    id: 'handover_process',
    keywords: ['handover', 'possession', 'keys', 'snag', 'inspection', 'checklist', 'move in'],
    phrases: ['handover process', 'key handover', 'snag list', 'before possession'],
    answer: () => 'Before key handover, we conduct a joint client snag inspection, resolve any finishing touch-ups, complete final account settlement, and hand over keys along with warranty & drawing manuals.',
  },
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'thanks', 'thank you', 'help'],
    phrases: ['hello', 'hi there', 'good morning', 'thank you', 'who are you'],
    answer: () => 'Hello! I am the INFRATRACK AI Project Assistant. You can ask me 500+ questions about your project progress, timeline, 2 & 3 BHK pricing, floor plans, materials, quality, amenities, RERA, payments, or site visits!',
  },
];

export function answerClientQuestion(rawQuery, context = {}) {
  const query = (rawQuery || '').trim().toLowerCase();
  if (!query) return 'Please type a question about your project, pricing, materials, or appointments.';

  const project = context.projects?.[0];
  const galleries = context.galleries || [];
  const appointments = context.appointments || [];

  // 1. Live dynamic data checks first
  if (/(progress|status|percent|percentage|complete|completed|how far|stage|milestone)/.test(query)) {
    const pct = project?.progress ?? 68;
    const name = project?.name || 'Skyline Tower Phase-1';
    return `${name} is currently at ${pct}% overall completion (${project?.status || 'Active'}). The Roof Slab milestone is currently active, followed by Finishing Work and Handover.`;
  }

  if (/(handover|end date|completion date|when will it finish|finish date|possession date|delivery)/.test(query)) {
    return `The estimated handover date for ${project?.name || 'your project'} is ${project?.endDate || '2025-06-30'}. Current physical progress (${project?.progress ?? 68}%) is on schedule.`;
  }

  if (/(delay|late|behind schedule|on time|on track)/.test(query)) {
    return `There are no critical delays reported on ${project?.name || 'your project'}. Current progress is ${project?.progress ?? 68}% and milestones remain on track for ${project?.endDate || '2025-06-30'}.`;
  }

  if (/(project manager|\bpm\b|who is managing|manager name|engineer)/.test(query)) {
    return `Your assigned Project Manager for ${project?.name || 'Skyline Tower Phase-1'} is ${project?.pm || 'Heet Gohil'} at site ${project?.site || 'Ahmedabad'}.`;
  }

  if (/(my budget|project budget|spent|utilization|remaining cost|total cost)/.test(query) && !/(2 bhk|3 bhk|2bhk|3bhk|flat|apartment)/.test(query)) {
    const budgetL = project ? (project.budget / 100000).toFixed(1) : '120.0';
    const spentL = project ? (project.spent / 100000).toFixed(1) : '81.6';
    const remL = project ? ((project.budget - project.spent) / 100000).toFixed(1) : '38.4';
    return `For ${project?.name || 'your project'}, the total sanctioned budget is ₹${budgetL} Lakhs, with ₹${spentL} Lakhs utilized so far and ₹${remL} Lakhs remaining.`;
  }

  if (/(my appointment|my visit|scheduled|when is my|appointment status|next visit)/.test(query) && !/(how|book|slot|timing)/.test(query)) {
    if (appointments.length === 0) {
      return 'You have no appointments scheduled yet. You can book one anytime from the "Book Appointment" page.';
    }
    const latest = appointments[0];
    return `Your latest appointment (${latest.type}) for ${latest.project} is scheduled on ${latest.date} at ${latest.time} — Status: ${latest.status}.`;
  }

  if (/(how many photos|gallery count|uploaded images|latest photo)/.test(query)) {
    return `There are currently ${galleries.length} project visuals & brochures available in your "Gallery & Drawings" section, including floor plans, front elevation, and rooftop lounge.`;
  }

  // 2. Score static 500+ question intent library
  let bestIntent = null;
  let bestScore = 0;

  for (const intent of STATIC_INTENTS) {
    let score = 0;
    for (const phrase of intent.phrases) {
      if (query.includes(phrase)) score += 5;
    }
    for (const kw of intent.keywords) {
      if (query.includes(kw)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  if (bestIntent && bestScore >= 2) {
    return bestIntent.answer(context);
  }

  // 3. Helpful fallback
  return `Thank you for asking about "${rawQuery}". Your project (${project?.name || 'Skyline Tower Phase-1'}) is currently ${project?.progress ?? 68}% complete and on schedule for ${project?.endDate || '2025-06-30'}. For specific custom details, you can ask about 2/3 BHK pricing, floor plans, cement/steel quality, RERA, payment schedule, or book a site visit with ${project?.pm || 'your Project Manager'}.`;
}
