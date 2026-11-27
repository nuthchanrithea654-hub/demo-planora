// Both CORS and cookie-authenticated mutations use the same exact allowlist.
export function allowedOrigins(config) {
  return config.origins || [config.origin];
}

export function isAllowedOrigin(config, origin) {
  return typeof origin === 'string' && allowedOrigins(config).includes(origin);
}
