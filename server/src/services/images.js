import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';
import { fail } from '../middleware/auth.js';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const imagesConfigured = (config) =>
  Boolean(config.cloudName && config.cloudKey && config.cloudSecret);
export async function validateImage(buffer, contentType) {
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAX_IMAGE_BYTES)
    throw fail(400, 'Choose an image up to 5 MB.');
  const formats = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
  if (!formats[contentType]) throw fail(415, 'Use JPG, PNG, or WebP.');
  try {
    const image = sharp(buffer, { limitInputPixels: 25000000, failOn: 'warning' });
    const meta = await image.metadata();
    if (meta.format !== formats[contentType] || (meta.pages || 1) > 1)
      throw new Error('Unsupported content');
    // Decode/re-encode to reject corrupt files and strip metadata and attached payloads.
    return await image
      .rotate()
      .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
  } catch {
    throw fail(400, 'The image is corrupt, animated, too large, or does not match its file type.');
  }
}
// Per-call credentials avoid global SDK configuration leaking between environments/tests.
export function imageService(config, uploader = cloudinary.uploader) {
  const options = () => {
    if (!imagesConfigured(config))
      throw fail(503, 'Image uploads are unavailable until storage is configured.');
    return {
      cloud_name: config.cloudName,
      api_key: config.cloudKey,
      api_secret: config.cloudSecret,
      signature_algorithm: 'sha256',
      resource_type: 'image',
      type: 'upload',
      timeout: 8000,
    };
  };
  const storageError = (error) => {
    const status = Number(error?.http_code);
    const reason =
      status === 401 || status === 403
        ? 'credentials_or_permissions'
        : status === 429
          ? 'rate_limit'
          : error?.name === 'TimeoutError' || status === 499
            ? 'timeout'
            : 'provider_failure';
    return Object.assign(
      fail(502, 'Image storage could not complete the request. Please try again.'),
      { reason },
    );
  };
  return {
    async upload(buffer, publicId = `planora/${randomUUID()}`) {
      const uploadOptions = {
        ...options(),
        public_id: publicId,
        overwrite: false,
        allowed_formats: ['webp'],
      };
      let data;
      try {
        data = await new Promise((resolve, reject) => {
          const stream = uploader.upload_stream(uploadOptions, (error, result) => {
            if (error) reject(error);
            else resolve(result);
          });
          stream.on('error', reject);
          stream.end(buffer);
        });
      } catch (error) {
        throw storageError(error);
      }
      let url;
      try {
        url = new URL(data?.secure_url);
      } catch {
        /* validated below */
      }
      if (
        data?.public_id !== publicId ||
        url?.protocol !== 'https:' ||
        url?.hostname !== 'res.cloudinary.com'
      )
        throw Object.assign(fail(502, 'Storage returned an invalid image.'), {
          reason: 'invalid_response',
        });
      return { url: data.secure_url, publicId };
    },
    async destroy(publicId) {
      const destroyOptions = { ...options(), invalidate: true };
      let data;
      try {
        data = await uploader.destroy(publicId, destroyOptions);
      } catch (error) {
        throw storageError(error);
      }
      if (!['ok', 'not found'].includes(data?.result))
        throw fail(502, 'Image cleanup was not confirmed.');
    },
  };
}
