export class UnreadablePdfError extends Error {}

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const { PDFParse, InvalidPDFException, PasswordException, FormatError } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    return result.text.replace(/\u0000/g, "").trim();
  } catch (error) {
    if (error instanceof InvalidPDFException || error instanceof PasswordException || error instanceof FormatError) {
      throw new UnreadablePdfError("Could not extract readable text from this PDF");
    }
    throw error;
  } finally {
    await parser.destroy();
  }
}
