// Only same-origin paths may be used as a post-login destination (no open redirects).
export const safeReturnPath = (target) =>
  target?.startsWith('/') && !target.startsWith('//') ? target : '/studio';
