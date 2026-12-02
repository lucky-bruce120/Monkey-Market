import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../errors.js';

export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_BYTES = 8 * 1024 * 1024;

export const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.resolve(process.cwd(), 'uploads');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname)}`),
  }),
  limits: { fileSize: MAX_BYTES },
  fileFilter: (_req, file, cb) => cb(null, ALLOWED_MIME.includes(file.mimetype)),
});

/** Returns an upload contract the client uses to upload directly to the storage
 * provider. Card/image bytes never pass through the application in production. */
export async function uploadSignature(folder = 'products', fileName?: string) {
  if (env.storageDriver === 'cloudinary') {
    if (!env.cloudinaryCloudName || !env.cloudinaryApiKey || !env.cloudinaryApiSecret) {
      throw new AppError(500, 'Cloudinary is not configured. Set CLOUDINARY_* variables.', 'STORAGE_NOT_CONFIGURED');
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `${folder}/${fileName ?? crypto.randomUUID()}`;
    const signature = crypto
      .createHash('sha1')
      .update(`public_id=${publicId}&timestamp=${timestamp}${env.cloudinaryApiSecret}`)
      .digest('hex');
    return {
      provider: 'cloudinary',
      url: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
      fields: { api_key: env.cloudinaryApiKey, timestamp: String(timestamp), public_id: publicId, signature },
      publicUrlBase: `https://res.cloudinary.com/${env.cloudinaryCloudName}/image/upload/`,
    };
  }
  if (env.storageDriver === 's3') {
    if (!env.s3Bucket || !env.s3AccessKey || !env.s3SecretKey) {
      throw new AppError(500, 'S3 is not configured. Set S3_* variables.', 'STORAGE_NOT_CONFIGURED');
    }
    const client = new S3Client({
      region: env.s3Region,
      credentials: { accessKeyId: env.s3AccessKey, secretAccessKey: env.s3SecretKey },
    });
    const key = `${folder}/${fileName ?? crypto.randomUUID()}`;
    const url = await getSignedUrl(client, new PutObjectCommand({ Bucket: env.s3Bucket, Key: key, ContentType: 'image/jpeg' }), { expiresIn: 300 });
    return {
      provider: 's3',
      url,
      method: 'PUT',
      fields: {},
      publicUrlBase: `https://${env.s3Bucket}.s3.${env.s3Region}.amazonaws.com/`,
    };
  }
  return { provider: 'local', url: '/api/uploads', method: 'POST', fields: {}, publicUrlBase: '/uploads/' };
}

export function localFileUrl(file?: Express.Multer.File) {
  if (!file) return null;
  return `/uploads/${file.filename}`;
}
