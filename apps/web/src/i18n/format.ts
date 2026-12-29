/** Gregorian dates with digits 0-9 in Riyadh time, whatever the interface language (FEAT-017.AC5). */
const parts = (value: string | Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    calendar: 'gregory',
    numberingSystem: 'latn',
    ...options,
  }).format(new Date(value));

/** `DD/MM/YYYY` */
export const formatDate = (value: string | Date): string =>
  parts(value, { day: '2-digit', month: '2-digit', year: 'numeric' });

/** `DD/MM/YYYY HH:mm`, 24-hour */
export const formatDateTime = (value: string | Date): string =>
  `${formatDate(value)} ${parts(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`;

/** `10,000`, with digits 0-9 in both languages. */
export const formatCount = (count: number): string => count.toLocaleString('en-US');
