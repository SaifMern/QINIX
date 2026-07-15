import { PDFDocument } from "pdf-lib";

/**
 * Attempts to shrink a PDF by re-saving with object streams + dedupe.
 * Returns the original file if compression fails or doesn't help.
 * Note: this does NOT re-encode embedded images; expect ~5–20% savings.
 */
export async function compressPdf(file: File): Promise<File> {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
    return file;
  }
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const out = await pdf.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });
    if (out.byteLength >= bytes.byteLength) return file;
    return new File([out.buffer as ArrayBuffer], file.name, {
      type: "application/pdf",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}
