import { fitWithin, PHOTO_MAX_SIDE, PHOTO_QUALITY, THUMB_QUALITY, THUMB_SIDE } from '@/core/photos';

function encode(bitmap: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const size = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('Canvas unavailable'));
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))),
      'image/jpeg',
      quality,
    ),
  );
}

export async function resizePhoto(file: File): Promise<{ image: Blob; thumb: Blob | null }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const image = await encode(bitmap, PHOTO_MAX_SIDE, PHOTO_QUALITY);
    const thumb = await encode(bitmap, THUMB_SIDE, THUMB_QUALITY).catch(() => null);
    return { image, thumb };
  } finally {
    bitmap.close();
  }
}
