/** One page of a PDF: a JPEG of `pixels`, drawn `width` × `height` points big. */
export interface PicturePage { jpeg: Uint8Array; pixels: { width: number; height: number }; width: number; height: number }

/** A PDF with one picture on each page. */
export function picturePdf(pages: PicturePage[]): Blob {
  const text = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let at = 0;
  const put = (part: string | Uint8Array) => { const bytes = typeof part === 'string' ? text.encode(part) : part; parts.push(bytes); at += bytes.length; };
  const object = (body: string, stream?: Uint8Array) => {
    offsets.push(at);
    put(`${offsets.length} 0 obj\n${body}\n`);
    if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); }
    put('endobj\n');
  };
  /** Each page is three objects after the first two: itself, its picture, and how that is drawn. */
  const first = (i: number) => 3 + i * 3;
  put('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object(`<< /Type /Pages /Kids [${pages.map((_, i) => `${first(i)} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pages.forEach(({ jpeg, pixels, width, height }, i) => {
    const draw = text.encode(`q ${width} 0 0 ${height} 0 0 cm /P Do Q`);
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /P ${first(i) + 1} 0 R >> >> /Contents ${first(i) + 2} 0 R >>`);
    object(`<< /Type /XObject /Subtype /Image /Width ${pixels.width} /Height ${pixels.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
    object(`<< /Length ${draw.length} >>`, draw);
  });
  const table = at;
  put(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`);
  put(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
