/**
 * Trims nanosecond precision timestamps to milliseconds so every browser parses them safely.
 */
export function readTime(iso: string): Date {
  return new Date(iso.replace(/(\.\d{3})\d+/, '$1'));
}

/**
 * Parses YYYY-MM-DD date-only strings as local dates so the day never shifts by timezone.
 */
export function niceDate(dateOnly: string): string {
  const parts = dateOnly.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return dateOnly;
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimeStamp(iso: string, now: Date = new Date()): string {
  const date = readTime(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const startOfDay = (d: Date): number =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const gapDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  if (gapDays === 0) {
    return `Today, ${time}`;
  }
  if (gapDays === 1) {
    return `Yesterday, ${time}`;
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  const formattedDay = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  return `${formattedDay}, ${time}`;
}

export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const date = readTime(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (diffMin >= 0 && diffMin < 1) {
    return 'Just now';
  }
  if (diffMin > 0 && diffMin < 60) {
    return `${diffMin} min ago`;
  }
  return formatTimeStamp(iso, now);
}

/**
 * Shows a time heading at the start of a thread and whenever a 30+ minute gap or new day occurs.
 */
export function shouldShowTimeDivider(currentIso: string, previousIso: string | null): boolean {
  if (!previousIso) {
    return true;
  }
  const prev = readTime(previousIso);
  const curr = readTime(currentIso);
  return curr.getTime() - prev.getTime() >= 1_800_000 || prev.toDateString() !== curr.toDateString();
}
