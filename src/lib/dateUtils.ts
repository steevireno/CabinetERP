export function formatDate(
  dateStr: string | null | undefined,
  timezone: string = 'UTC',
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { timeZone: timezone, ...options });
  } catch {
    return new Date(dateStr).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
  }
}

export function formatDateTime(
  dateStr: string | null | undefined,
  timezone: string = 'UTC'
): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('en-US', {
      timeZone: timezone,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return new Date(dateStr).toLocaleString('en-US');
  }
}

export function getDaysLeft(trialEndsAt: string | null | undefined): number | null {
  if (!trialEndsAt) return null;
  const end = new Date(trialEndsAt);
  const nowUtc = new Date();
  const todayUtc = new Date(Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()));
  const endUtc = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  const diff = endUtc.getTime() - todayUtc.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export const TIMEZONES: { label: string; value: string }[] = [
  { label: 'UTC', value: 'UTC' },
  { label: 'Eastern Time (ET)', value: 'America/New_York' },
  { label: 'Central Time (CT)', value: 'America/Chicago' },
  { label: 'Mountain Time (MT)', value: 'America/Denver' },
  { label: 'Pacific Time (PT)', value: 'America/Los_Angeles' },
  { label: 'Alaska Time (AKT)', value: 'America/Anchorage' },
  { label: 'Hawaii Time (HT)', value: 'Pacific/Honolulu' },
  { label: 'Atlantic Time (AT)', value: 'America/Halifax' },
  { label: 'Newfoundland Time (NT)', value: 'America/St_Johns' },
  { label: 'Central European Time (CET)', value: 'Europe/Berlin' },
  { label: 'Greenwich Mean Time (GMT)', value: 'Europe/London' },
  { label: 'Eastern European Time (EET)', value: 'Europe/Athens' },
  { label: 'Gulf Standard Time (GST)', value: 'Asia/Dubai' },
  { label: 'India Standard Time (IST)', value: 'Asia/Kolkata' },
  { label: 'China Standard Time (CST)', value: 'Asia/Shanghai' },
  { label: 'Japan Standard Time (JST)', value: 'Asia/Tokyo' },
  { label: 'Australian Eastern Time (AET)', value: 'Australia/Sydney' },
  { label: 'New Zealand Standard Time (NZST)', value: 'Pacific/Auckland' },
];
