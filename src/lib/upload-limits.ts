export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function imageTooLarge(blob: Blob) {
  return blob.size > MAX_IMAGE_BYTES;
}
