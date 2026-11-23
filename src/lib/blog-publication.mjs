// Shared by the website build and the scheduled publication checker.
// Date-only values are supported for existing posts; new CMS dates include an offset.
export function parsePublicationDate(value) {
  if (value instanceof Date) return Number.isFinite(value.valueOf()) ? value : null;
  if (typeof value !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return null;
  const day = value.slice(0, 10);
  if (value.length > 10) {
    const [hours, minutes, seconds = "0"] = value.slice(11).split(/[:Z+-]/);
    if (Number(hours) > 23 || Number(minutes) > 59 || Number(seconds) >= 60) return null;
  }
  const calendar = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(calendar.valueOf()) || calendar.toISOString().slice(0, 10) !== day) return null;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) ? date : null;
}

export function isPostPublished(data, now = new Date()) {
  const date = parsePublicationDate(data.date);
  return data.draft === false && date !== null && date.valueOf() <= now.valueOf();
}

// One clock value across routes/listings. Optional override supports deterministic builds.
const clockOverride = process.env.BLOG_BUILD_TIME;
export const BLOG_BUILD_TIME = clockOverride ? parsePublicationDate(clockOverride) : new Date();
if (!BLOG_BUILD_TIME) throw new Error("BLOG_BUILD_TIME must be a valid ISO date with timezone.");
