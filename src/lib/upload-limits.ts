/** maxBytes backend'den gelir; bilinmiyorsa atlanır (backend zaten reddeder). */
export function imageTooLarge(blob: Blob, maxBytes: number | undefined): boolean {
  return maxBytes !== undefined && blob.size > maxBytes;
}

export function imageTooLargeText(template: string, maxBytes: number | undefined): string {
  return template.replace("{maxMb}", maxBytes === undefined ? "?" : String(Math.round(maxBytes / (1024 * 1024))));
}
