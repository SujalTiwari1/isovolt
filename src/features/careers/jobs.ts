/** Today's date where the company is, as YYYY-MM-DD. */
const riyadhDate = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(now);

/** A job takes applications while switched on, up to the end of its closing date (JOB-1, JOB-6). */
export function isJobOpen(job: { isOpen?: boolean | null; closingDate?: string | null }, now = new Date()) {
  return job.isOpen === true && (!job.closingDate || job.closingDate >= riyadhDate(now));
}

export const formatDay = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
