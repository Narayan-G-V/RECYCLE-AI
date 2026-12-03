import { ALLOWED_IMAGE_MIME_TYPES } from '../../shared/schemas.ts';

export type SupportedImageMime = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

const MAX_UPLOAD_FILE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression limit

export interface PreparedImage {
  apiBase64: string;
  mimeType: SupportedImageMime;
  previewDataUrl: string;
  thumbnailDataUrl: string;
  originalSizeKb: number;
  compressedSizeKb: number;
}

export function validateImageFile(file: File): string | null {
  const mime = file.type as SupportedImageMime;
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mime)) {
    return 'Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP image.';
  }
  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    return 'Image file is larger than 15 MB. Please select a smaller photograph.';
  }
  if (file.size === 0) {
    return 'Selected file is empty.';
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image. Try another JPG, PNG, or WEBP file.'));
    img.src = src;
  });
}

function renderResizedDataUrl(
  img: HTMLImageElement,
  maxDimension: number,
  outputMime: 'image/jpeg' | 'image/webp' | 'image/png',
  quality: number,
): string {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(outputMime, quality);
}

export async function prepareImageForAnalysis(file: File): Promise<PreparedImage> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const outputMime: SupportedImageMime =
    file.type === 'image/png' ? 'image/jpeg' : (file.type as SupportedImageMime);

  // Resize to max 1280px for fast, reliable Gemini Vision inference
  const apiDataUrl = renderResizedDataUrl(img, 1280, outputMime, 0.86);
  // Create compact thumbnail (max 320px) for Firestore / localStorage history
  const thumbnailDataUrl = renderResizedDataUrl(img, 320, 'image/jpeg', 0.72);

  const apiBase64 = apiDataUrl.split(',')[1] ?? '';

  return {
    apiBase64,
    mimeType: outputMime,
    previewDataUrl: rawDataUrl,
    thumbnailDataUrl,
    originalSizeKb: Math.round(file.size / 1024),
    compressedSizeKb: Math.round((apiBase64.length * 3) / 4 / 1024),
  };
}
