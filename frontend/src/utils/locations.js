export function mergeLocationOptions(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const val = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!val || val.toLowerCase() === 'all') continue;
      const lower = val.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      out.push(val);
    }
  }
  return out;
}

/**
 * Extracts active sub-branch names directly from Company Management branch records.
 */
export function getActiveBranchNames(branches) {
  if (!Array.isArray(branches)) return [];
  return mergeLocationOptions(
    branches
      .filter(b => b?.name && (!b.status || String(b.status).toLowerCase() === 'active'))
      .map(b => b.name)
  );
}

/**
 * Extracts active project names directly from Project Management records.
 */
export function getActiveProjectNames(projects) {
  if (!Array.isArray(projects)) return [];
  return mergeLocationOptions(
    projects
      .filter(p => p?.name && String(p.status || '').toLowerCase() === 'active')
      .map(p => p.name)
  );
}

/**
 * Extracts all active and historical project names from Project Management records.
 */
export function getAllProjectNames(projects) {
  if (!Array.isArray(projects)) return [];
  return mergeLocationOptions(
    projects
      .filter(p => p?.name)
      .map(p => p.name)
  );
}

/**
 * Consolidated unified location hierarchy combining active company sub-branches
 * and all active or historical project names.
 */
export function getUnifiedLocationHierarchy(branches, projects) {
  const branchOptions = getActiveBranchNames(branches);
  const branchLower = new Set(branchOptions.map(b => b.toLowerCase()));
  const projectOptions = getAllProjectNames(projects).filter(
    name => !branchLower.has(name.toLowerCase())
  );
  return {
    branchOptions,
    projectOptions,
    allOptions: [...branchOptions, ...projectOptions],
  };
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractBranchStem(branchName) {
  return String(branchName || '')
    .trim()
    .replace(/\b(hq|headquarters|branch|site\s+office|office|site|hub|store|yard|depot)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Consistent location matching across dropdown filters, tables, and executive reports.
 * Supports exact branch names as well as legacy city-only/physical-location labels
 * while preventing cross-matching between distinct active sub-branches.
 */
export function matchesBranchLocation(candidateText, selectedLocation, branches = []) {
  if (!selectedLocation || selectedLocation === 'all') return true;
  const candidate = String(candidateText || '').trim().toLowerCase();
  const selected = String(selectedLocation || '').trim().toLowerCase();
  if (!candidate || !selected) return false;

  if (candidate === selected) return true;

  const activeNames = getActiveBranchNames(branches).map(n => n.toLowerCase());
  const otherBranches = activeNames.filter(n => n !== selected);

  // Never match a record that explicitly matches a different active sub-branch
  if (otherBranches.some(other => candidate === other || candidate.includes(other))) {
    return false;
  }

  if (candidate.includes(selected)) return true;

  const stem = extractBranchStem(selected);
  if (stem.length >= 3) {
    const stemRegex = new RegExp(`\\b${escapeRegExp(stem)}\\b`, 'i');
    if (stemRegex.test(candidate)) return true;
  }

  return false;
}

/**
 * Unified matcher across both Company Sub-Branches and All Active/Historical Projects.
 * - When selecting a Project: matches records explicitly linked to that project OR
 *   location records belonging to that project's site (unless linked to a different project).
 * - When selecting a Company Sub-Branch: matches branch/city/physical locations OR records
 *   assigned to a project situated at that sub-branch.
 */
export function matchesUnifiedLocation(
  candidateText,
  selectedLocation,
  branches = [],
  projects = [],
  explicitProjectName = ''
) {
  if (!selectedLocation || selectedLocation === 'all') return true;

  const selected = String(selectedLocation || '').trim();
  const selectedLower = selected.toLowerCase();
  const expProj = String(explicitProjectName || '').trim();
  const expProjLower = expProj.toLowerCase();

  const selectedProject = (projects || []).find(
    p => p?.name && String(p.name).trim().toLowerCase() === selectedLower
  );

  // Selected filter is an Active Project
  if (selectedProject) {
    if (expProj && expProj !== '-') {
      return expProjLower === selectedLower;
    }
    const candidateLower = String(candidateText || '').trim().toLowerCase();
    if (candidateLower === selectedLower || candidateLower.includes(selectedLower)) {
      return true;
    }
    // Check if candidate matches another distinct project name directly
    const matchesOtherProject = (projects || []).some(
      p => p?.name &&
        String(p.name).trim().toLowerCase() !== selectedLower &&
        candidateLower === String(p.name).trim().toLowerCase()
    );
    if (matchesOtherProject) return false;

    // Otherwise fall back to the selected project's site location (only when caller didn't bind a '-' unassigned project)
    if (explicitProjectName === '-') return false;
    if (selectedProject.site) {
      return matchesBranchLocation(candidateText, selectedProject.site, branches);
    }
    return false;
  }

  // Selected filter is a Company Sub-Branch (or branch name)
  if (matchesBranchLocation(candidateText, selected, branches)) {
    return true;
  }

  if (expProj && expProj !== '-') {
    const linkedProj = (projects || []).find(
      p => String(p?.name || '').trim().toLowerCase() === expProjLower
    );
    if (linkedProj?.site && matchesBranchLocation(linkedProj.site, selected, branches)) {
      return true;
    }
  }

  return false;
}
