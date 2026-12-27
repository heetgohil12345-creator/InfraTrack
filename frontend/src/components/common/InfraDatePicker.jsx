import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import styles from './InfraDatePicker.module.css';

function parseDateValue(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(val.trim());
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3]);
      const parsed = new Date(year, month, day);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const fallback = new Date(val);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  return null;
}

function formatDateIso(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function InfraDatePicker({
  value,
  selected,
  onChange,
  minDate,
  maxDate,
  placeholderText = 'YYYY-MM-DD',
  dateFormat = 'yyyy-MM-dd',
  className = '',
  style,
  compact = false,
  disabled = false,
  required = false,
  isClearable = false,
  ariaLabel,
  id,
  name,
  ...rest
}) {
  // Encapsulate inside global SettingsProvider so all calendars track theme changes dynamically
  const settingsCtx = useSettings();
  const themeMode = settingsCtx?.settings?.themeMode || 'navy';

  const selectedDate = parseDateValue(selected ?? value);
  const parsedMin = parseDateValue(minDate);
  const parsedMax = parseDateValue(maxDate);

  const handleDateChange = (date) => {
    if (!onChange) return;
    onChange(formatDateIso(date), date);
  };

  const inputClasses = [
    styles.input,
    compact ? styles.inputCompact : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={styles.inputShell} data-theme={themeMode} style={style}>
      <DatePicker
        id={id}
        name={name}
        selected={selectedDate}
        onChange={handleDateChange}
        minDate={parsedMin || undefined}
        maxDate={parsedMax || undefined}
        placeholderText={placeholderText}
        dateFormat={dateFormat}
        disabled={disabled}
        required={required}
        isClearable={isClearable}
        showMonthDropdown
        showYearDropdown
        dropdownMode="select"
        portalId="infratrack-datepicker-portal"
        popperPlacement="bottom-start"
        autoComplete="off"
        wrapperClassName={styles.wrapper}
        calendarClassName={styles.calendar}
        popperClassName={styles.popper}
        className={inputClasses}
        ariaLabelledBy={rest.ariaLabelledBy}
        customInput={
          <input
            aria-label={ariaLabel || placeholderText}
            autoComplete="off"
            required={required}
          />
        }
        {...rest}
      />
      <span className={styles.icon} aria-hidden="true">
        <Calendar size={compact ? 13 : 15} />
      </span>
    </div>
  );
}
