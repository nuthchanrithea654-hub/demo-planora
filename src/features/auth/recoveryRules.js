// Emailed reset tokens are 32 random bytes in hex.
export const isResetToken = (token) => /^[a-f0-9]{64}$/.test(token);

// Retry-After may be delta-seconds or an HTTP date. Returns whole minutes to wait, or 0 if unknown.
export function retryMinutes(retryAfter, now = Date.now()) {
  const value = retryAfter || '';
  const seconds = /^\d+$/.test(value) ? Number(value) : (Date.parse(value) - now) / 1000;
  return Number.isFinite(seconds) && seconds > 0 ? Math.max(1, Math.ceil(seconds / 60)) : 0;
}

export function recoveryErrorMessage(error, now = Date.now()) {
  if (error.status === 429) {
    const minutes = retryMinutes(error.retryAfter, now);
    return minutes
      ? `Too many recovery attempts. Please wait ${minutes} minute(s) before trying again.`
      : 'Too many recovery attempts. Please wait before trying again; recovery limits reset within an hour.';
  }
  if (error.status === 503)
    return 'Password recovery is temporarily unavailable. Please try again later. Repeated attempts may reach the recovery limit.';
  return error.message;
}
