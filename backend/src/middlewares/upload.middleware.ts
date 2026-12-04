import multer from "multer";

export class UnsupportedResumeError extends Error {}

export const uploadResume = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      callback(new UnsupportedResumeError("Only PDF files are allowed"));
      return;
    }
    callback(null, true);
  },
});
