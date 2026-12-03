// Run on a scheduled worker/cron. No ephemeral local files are used.
import mongoose from 'mongoose';
import { configuration } from '../src/config/env.js';
import { CoverUpload, Event } from '../src/models/index.js';
import { imageService } from '../src/services/images.js';
const config = configuration();
await mongoose.connect(config.mongo);
try {
  const cutoff = new Date(Date.now() - 86400000);
  const assets = CoverUpload.find({
    createdAt: { $lt: cutoff },
    lastUsedAt: { $lt: cutoff },
  }).cursor();
  for await (const asset of assets) {
    const claimed = await CoverUpload.findOneAndUpdate(
      { _id: asset._id, lastUsedAt: { $lt: cutoff } },
      { $set: { deleting: true } },
    );
    if (!claimed) continue;
    if (
      await Event.exists({
        $or: [{ coverImageId: asset._id }, { coverImage: asset.url || '__pending__' }],
      })
    ) {
      await CoverUpload.updateOne({ _id: asset._id }, { $set: { deleting: false } });
      continue;
    }
    try {
      await imageService(config).destroy(asset.publicId);
      await asset.deleteOne();
    } catch {
      console.error(
        JSON.stringify({ operation: 'image-cleanup', assetId: asset.id, status: 'failed' }),
      );
    }
  }
} finally {
  await mongoose.disconnect();
}
