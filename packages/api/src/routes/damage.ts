import { Router } from 'express';
import multer from 'multer';
import { asyncHandler, badRequest } from '../errors';
import { analyzeDamagePhoto, isSupportedImageType } from '../services/damageService';

export const damageRouter: Router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

/** POST /api/v1/damage/analyze — multipart upload, field name "photo". */
damageRouter.post(
  '/analyze',
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) {
      throw badRequest('Upload a photo as multipart/form-data with field name "photo" (max 10MB).');
    }
    if (!isSupportedImageType(file.mimetype)) {
      throw badRequest(`Unsupported image type ${file.mimetype}. Use JPEG, PNG, GIF, or WebP.`);
    }

    const assessment = await analyzeDamagePhoto(file.buffer, file.mimetype);
    res.json(assessment);
  }),
);
