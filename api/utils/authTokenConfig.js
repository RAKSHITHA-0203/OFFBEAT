const DEFAULT_JWT_EXPIRY_SECONDS = 7 * 24 * 60 * 60;
const DEFAULT_COOKIE_TIME_DAYS = 7;

const JWT_EXPIRY_UNITS = {
  ms: 0.001,
  millisecond: 0.001,
  milliseconds: 0.001,
  s: 1,
  sec: 1,
  secs: 1,
  second: 1,
  seconds: 1,
  m: 60,
  min: 60,
  mins: 60,
  minute: 60,
  minutes: 60,
  h: 60 * 60,
  hr: 60 * 60,
  hrs: 60 * 60,
  hour: 60 * 60,
  hours: 60 * 60,
  d: 24 * 60 * 60,
  day: 24 * 60 * 60,
  days: 24 * 60 * 60,
  w: 7 * 24 * 60 * 60,
  week: 7 * 24 * 60 * 60,
  weeks: 7 * 24 * 60 * 60,
  y: 365.25 * 24 * 60 * 60,
  yr: 365.25 * 24 * 60 * 60,
  yrs: 365.25 * 24 * 60 * 60,
  year: 365.25 * 24 * 60 * 60,
  years: 365.25 * 24 * 60 * 60,
};

const parseJwtExpirySeconds = (value) => {
  if (typeof value !== 'string' || !value.trim()) return DEFAULT_JWT_EXPIRY_SECONDS;

  const match = value.trim().match(/^(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|w|weeks?|y|yrs?|years?)?$/i);
  if (!match) return DEFAULT_JWT_EXPIRY_SECONDS;

  const amount = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const seconds = amount * JWT_EXPIRY_UNITS[unit];
  if (!Number.isFinite(seconds) || seconds <= 0) return DEFAULT_JWT_EXPIRY_SECONDS;

  const expirySeconds = Math.floor(seconds);
  return Number.isSafeInteger(expirySeconds) && expirySeconds > 0
    ? expirySeconds
    : DEFAULT_JWT_EXPIRY_SECONDS;
};

const parseCookieTimeDays = (value) => {
  if (typeof value !== 'string' || !value.trim()) return DEFAULT_COOKIE_TIME_DAYS;

  const days = Number(value);
  return Number.isFinite(days) && days > 0 ? days : DEFAULT_COOKIE_TIME_DAYS;
};

const getJwtExpirySeconds = () => parseJwtExpirySeconds(process.env.JWT_EXPIRY);
const getCookieTimeDays = () => parseCookieTimeDays(process.env.COOKIE_TIME);

module.exports = {
  DEFAULT_COOKIE_TIME_DAYS,
  DEFAULT_JWT_EXPIRY_SECONDS,
  getCookieTimeDays,
  getJwtExpirySeconds,
  parseCookieTimeDays,
  parseJwtExpirySeconds,
};
