const MAX_IMAGE_EDGE = 1400;
const WEBP_QUALITY = 0.8;

export const optimizeImageUrl = (url, width = 600) => {
  if (!url || !url.includes('res.cloudinary.com')) return url;

  return url.replace(
    '/image/upload/',
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`,
  );
};

export const optimizeImage = async file => {
  if (!file || !file.type.startsWith('image/')) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close();
      return file;
    }

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise(resolve =>
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY),
    );

    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'product-image';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  } catch {
    return file;
  }
};
