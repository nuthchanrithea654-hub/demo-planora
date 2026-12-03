import { Router, raw } from 'express';
import { rateLimit } from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { authentication, fail } from '../middleware/auth.js';
import { CoverUpload } from '../models/index.js';
import {
  imageService,
  imagesConfigured,
  validateImage,
  MAX_IMAGE_BYTES,
} from '../services/images.js';
export function uploadRoutes(config) {
  const router = Router();
  router.use(authentication(config));
  router.use(
    rateLimit({
      windowMs: 3600000,
      limit: 20,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Image upload limit reached. Try again later.' },
    }),
  );
  router.post(
    '/',
    (req, res, next) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(req.get('content-type')))
        return next(fail(415, 'Choose a JPG, PNG, or WebP image.'));
      next();
    },
    raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: MAX_IMAGE_BYTES }),
    async (req, res) => {
      if (!imagesConfigured(config))
        return res.status(503).json({
          error:
            'Cover uploads are unavailable: the server needs Cloudinary storage configuration. You can use an HTTPS cover image URL in the meantime.',
        });
      const buffer = await validateImage(req.body, req.get('content-type'));
      const service = imageService(config);
      // Persist the identifier first: even an ambiguous provider timeout can be cleaned up later.
      const record = await CoverUpload.create({
        organizerId: req.userId,
        publicId: `planora/${randomUUID()}`,
      });
      // Retain the identifier on failure: a timed-out upload can finish later,
      // so cleanup must wait for the grace period rather than delete immediately.
      let image;
      try {
        image = await service.upload(buffer, record.publicId);
      } catch (error) {
        console.error(
          JSON.stringify({
            operation: 'cover-upload',
            requestId: req.requestId,
            status: error.status,
            reason: error.reason || 'storage_request_failed',
          }),
        );
        return res.status(502).json({
          error:
            error.reason === 'credentials_or_permissions'
              ? 'Image storage rejected the server credentials or permissions. Please contact Planora support.'
              : error.reason === 'rate_limit'
                ? 'Image storage is busy. Please try again shortly.'
                : 'Image storage could not complete the upload. Please try again.',
        });
      }
      record.url = image.url;
      await record.save();
      res.status(201).json({ data: { coverImage: image.url, coverImageId: record.id } });
    },
  );
  return router;
}
