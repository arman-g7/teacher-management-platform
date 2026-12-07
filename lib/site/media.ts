export const genericPrivate = { 'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow', 'X-Content-Type-Options':'nosniff' };
export const maxUpload = 3000000;
export function mediaType(data: Buffer) {
  if (data.length < 16 || data.length > maxUpload) return '';
  if (data.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) && data.subarray(12,16).toString() === 'IHDR') return 'image/png';
  if (data.subarray(0,3).equals(Buffer.from('ffd8ff','hex'))) return 'image/jpeg';
  if (data.subarray(0,4).toString() === 'RIFF' && data.subarray(8,12).toString() === 'WEBP') return 'image/webp';
  if (data.subarray(0,5).toString() === '%PDF-' && data.subarray(-1024).includes(Buffer.from('%%EOF'))) return 'application/pdf';
  return '';
}
