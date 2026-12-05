const timeFormatter = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export const formatTime = (timestamp: number) => timeFormatter.format(new Date(timestamp));

export const startOfDay = (timestamp: number) => {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

export const dayKey = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

export const formatDay = (timestamp: number, now = Date.now()) => {
  const delta = Math.round((startOfDay(now) - startOfDay(timestamp)) / 86_400_000);
  if (delta === 0) return "Aujourd'hui";
  if (delta === 1) return 'Hier';
  if (delta > 1 && delta < 7) return dayFormatter.format(new Date(timestamp));
  return dayFormatter.format(new Date(timestamp));
};

export const formatFullDay = (timestamp: number) =>
  dayFormatter.format(new Date(timestamp)).replace(/^\w/, (letter) => letter.toUpperCase());

export const formatRelativeShort = (timestamp: number, now = Date.now()) => {
  const delta = Math.round((startOfDay(now) - startOfDay(timestamp)) / 86_400_000);
  if (delta === 0) return formatTime(timestamp);
  if (delta === 1) return 'Hier';
  if (delta < 7) {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(date).replace('.', '');
  }
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' }).format(new Date(timestamp));
};

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

const escapeHtmlMap: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => escapeHtmlMap[char] ?? char);

export const sanitizeInitials = (value: string) =>
  value
    .replace(/[^\p{L}\p{N}]/gu, '')
    .slice(0, 2)
    .toUpperCase();
