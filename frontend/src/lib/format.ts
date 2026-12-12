const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatINR = (amount: number): string => inrFormatter.format(amount);

export const formatDateTime = (iso: string): string => dateTimeFormatter.format(new Date(iso));

export const isPast = (iso: string): boolean => new Date(iso).getTime() <= Date.now();

/** ISO string → value for <input type="datetime-local"> in the local zone. */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`;
}

/** datetime-local input value → ISO string (UTC) for the API. */
export function localInputToIso(value: string): string {
  return new Date(value).toISOString();
}
