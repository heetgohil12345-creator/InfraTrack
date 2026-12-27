import { useApp } from '../../context/AppContext';
import { getUnifiedLocationHierarchy } from '../../utils/locations';

export default function UnifiedLocationFilter({
  value,
  onChange,
  ariaLabel = 'Filter by branch or project',
  style = { width: 220 },
  className = 'form-control',
  includeAllOption = true,
  required = false,
  emptyLabel = 'No active branches or projects available',
  placeholderLabel = 'Select Branch or Project...',
}) {
  const { branches, projects } = useApp();
  const { branchOptions, projectOptions, allOptions } = getUnifiedLocationHierarchy(branches, projects);

  const safeValue = includeAllOption
    ? (value === 'all' || allOptions.includes(value) ? value : 'all')
    : (value || '');

  return (
    <select
      className={className}
      aria-label={ariaLabel}
      value={safeValue}
      onChange={e => onChange(e.target.value)}
      style={style}
      required={required}
    >
      {includeAllOption ? (
        <option value="all">All Locations</option>
      ) : (
        allOptions.length === 0 ? (
          <option value="">{emptyLabel}</option>
        ) : !allOptions.includes(safeValue) && (
          <option value="">{placeholderLabel}</option>
        )
      )}

      {branchOptions.length > 0 && (
        <optgroup label="Company Sub-Branches">
          {branchOptions.map(branch => (
            <option key={`branch-${branch}`} value={branch}>{branch}</option>
          ))}
        </optgroup>
      )}

      {projectOptions.length > 0 && (
        <optgroup label="Projects (Active &amp; Historical)">
          {projectOptions.map(proj => (
            <option key={`proj-${proj}`} value={proj}>{proj}</option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
