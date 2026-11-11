/** Görsel sunucunun sınırını aşıyor mu? maxBytes backend'den gelir (useAppConfig); bilinmiyorsa kontrol atlanır, backend zaten reddeder. */
export function imageTooLarge(blob: Blob, maxBytes: number | undefined): boolean {
  return maxBytes !== undefined && blob.size > maxBytes;
}

/** "… {maxMb} MB …" şablonunu backend'in bildirdiği sınırla doldurur. */
export function imageTooLargeText(template: string, maxBytes: number | undefined): string {
  return template.replace("{maxMb}", maxBytes === undefined ? "?" : String(Math.round(maxBytes / (1024 * 1024))));
}
