export function configuration(source = process.env) {
  for (const key of ['MONGODB_URI', 'CLIENT_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'])
    if (!source[key]) throw new Error(`Missing required environment variable: ${key}`);
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'])
    if (source[key].length < 32) throw new Error(`${key} must contain at least 32 characters`);
  if (source.JWT_ACCESS_SECRET === source.JWT_REFRESH_SECRET)
    throw new Error('Use distinct JWT secrets');
  const production = source.NODE_ENV === 'production';
  const exactOrigin = (value) => {
    const url = new URL(value);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin !== value ||
      url.username ||
      url.password
    ) {
      throw new Error(
        'Client origins must be exact http(s) origins without a trailing slash or path',
      );
    }
    return url.origin;
  };
  const origin = exactOrigin(source.CLIENT_URL);
  const extra = (source.DEV_CLIENT_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (production && extra.length) throw new Error('DEV_CLIENT_ORIGINS must be empty in production');
  const origins = [...new Set([origin, ...extra.map(exactOrigin)])];
  return {
    mongo: source.MONGODB_URI,
    origin,
    origins,
    accessSecret: source.JWT_ACCESS_SECRET,
    refreshSecret: source.JWT_REFRESH_SECRET,
    production,
    port: Number(source.PORT || 5050),
  };
}
