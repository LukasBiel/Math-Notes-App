/**
 * Sprawdzanie typu wgrywanego pliku po jego zawartości (pierwsze bajty), a nie po tym,
 * co deklaruje przeglądarka. Dozwolone tylko typy z listy – reszta jest odrzucana.
 */

const ext = (name: string) => (name.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase();

const ZIP_BASED: Record<string, string> = {
  zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  odp: 'application/vnd.oasis.opendocument.presentation',
};

const OLE_BASED: Record<string, string> = {
  doc: 'application/msword',
  xls: 'application/vnd.ms-excel',
  ppt: 'application/vnd.ms-powerpoint',
};

export const ALLOWED_TYPES_TEXT = 'PDF, PNG, JPG, GIF, WEBP, Word, Excel, PowerPoint, MP4, WEBM, ZIP';

/** Zwraca typ MIME pliku albo null, gdy plik nie jest na liście dozwolonych. */
export function detectFileType(buf: Uint8Array, name: string): string | null {
  const b = (i: number) => buf[i];
  const ascii = (from: number, len: number) => String.fromCharCode(...buf.subarray(from, from + len));
  if (buf.length < 12) return null;

  if (ascii(0, 5) === '%PDF-') return 'application/pdf';
  if (b(0) === 0x89 && ascii(1, 3) === 'PNG') return 'image/png';
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return 'image/jpeg';
  if (ascii(0, 4) === 'GIF8') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'image/webp';
  if (ascii(4, 4) === 'ftyp') return 'video/mp4';
  if (b(0) === 0x1a && b(1) === 0x45 && b(2) === 0xdf && b(3) === 0xa3) return 'video/webm';
  // ZIP: zwykłe archiwum albo dokument Office/OpenDocument – rozróżniamy po rozszerzeniu
  if (b(0) === 0x50 && b(1) === 0x4b && b(2) === 0x03 && b(3) === 0x04) return ZIP_BASED[ext(name)] ?? null;
  // stare dokumenty Office (.doc, .xls, .ppt)
  if (b(0) === 0xd0 && b(1) === 0xcf && b(2) === 0x11 && b(3) === 0xe0) return OLE_BASED[ext(name)] ?? null;
  return null;
}
