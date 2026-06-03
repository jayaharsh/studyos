import { PDFParse } from 'pdf-parse';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BUCKET = 'chapter-pdfs';

export interface PdfExtract {
  text: string;
  pageCount: number;
}

/**
 * Extract plain text + page count from a PDF buffer using pdf-parse v2.
 */
export async function extractPdfText(buffer: Buffer): Promise<PdfExtract> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return { text: result.text ?? '', pageCount: result.total ?? 0 };
  } finally {
    await parser.destroy();
  }
}

/**
 * Upload the original PDF to private Storage. Returns the storage path.
 */
export async function uploadChapterPdf(
  buffer: Buffer,
  userId: string,
  filename: string
): Promise<string> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: 'application/pdf', upsert: false });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);
  return path;
}

/**
 * Generate a short-lived signed URL so the frontend can open the PDF.
 */
export async function getSignedPdfUrl(path: string, expiresInSeconds = 3600): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
  return data?.signedUrl ?? null;
}
