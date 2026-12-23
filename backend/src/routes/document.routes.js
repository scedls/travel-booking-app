import { Router } from "express";
import multer from "multer";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { open, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import TravelDocument from "../models/TravelDocument.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();
const backendRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  ".."
);
const storageDirectory = path.resolve(
  process.env.DOCUMENT_STORAGE_PATH ||
    path.join(backendRoot, "private_documents")
);
const extensionByMime = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png"
};
const allowedMimes = new Set(Object.keys(extensionByMime));

mkdirSync(storageDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: storageDirectory,
    filename: (req, file, callback) => {
      callback(null, `${randomUUID()}${extensionByMime[file.mimetype] || ""}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!allowedMimes.has(file.mimetype)) {
      return callback(new Error("Only PDF, JPEG, or PNG files are allowed."));
    }
    callback(null, true);
  }
});

function handleUpload(req, res, next) {
  upload.single("file")(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ message: "Files must be 5 MB or smaller." });
    }

    if (error instanceof multer.MulterError) {
      return res.status(400).json({ message: "Upload one document at a time." });
    }

    return res.status(400).json({ message: error.message });
  });
}

async function removeStoredFile(filePath) {
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function matchesFileSignature(file) {
  const handle = await open(file.path, "r");

  try {
    const header = Buffer.alloc(8);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    const bytes = header.subarray(0, bytesRead);

    if (file.mimetype === "application/pdf") {
      return bytes.subarray(0, 5).toString() === "%PDF-";
    }

    if (file.mimetype === "image/jpeg") {
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }

    return (
      file.mimetype === "image/png" &&
      bytes.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  } finally {
    await handle.close();
  }
}

function publicDocument(document) {
  return {
    _id: document._id,
    originalName: document.originalName,
    mimeType: document.mimeType,
    size: document.size,
    createdAt: document.createdAt
  };
}

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const documents = await TravelDocument.find({ owner: req.userId })
      .select("originalName mimeType size createdAt")
      .sort({ createdAt: -1 });

    res.set("Cache-Control", "private, no-store");
    res.json(documents);
  } catch (error) {
    console.error("Travel document list error:", error);
    res.status(500).json({ message: "Could not load your documents." });
  }
});

router.post("/", handleUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Choose a PDF, JPEG, or PNG file." });
  }

  try {
    if (!(await matchesFileSignature(req.file))) {
      await removeStoredFile(req.file.path);
      return res.status(400).json({
        message: "The file content does not match its declared type."
      });
    }

    const originalName = path
      .basename(req.file.originalname.replace(/\\/g, "/"))
      .replace(/[^\w.-]/g, "_")
      .slice(0, 120);
    const document = await TravelDocument.create({
      owner: req.userId,
      originalName: originalName || `travel-document${extensionByMime[req.file.mimetype]}`,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size
    });

    res.status(201).json(publicDocument(document));
  } catch (error) {
    try {
      await removeStoredFile(req.file.path);
    } catch (cleanupError) {
      console.error("Travel document cleanup error:", cleanupError);
    }
    console.error("Travel document upload error:", error);
    res.status(500).json({ message: "Could not save your document." });
  }
});

router.get("/:id/download", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid document ID." });
  }

  try {
    const document = await TravelDocument.findOne({
      _id: req.params.id,
      owner: req.userId
    });

    if (!document) {
      return res.status(404).json({ message: "Document not found." });
    }

    const filePath = path.join(storageDirectory, path.basename(document.storedName));
    res.set("Cache-Control", "private, no-store");
    res.download(filePath, document.originalName, (error) => {
      if (error) {
        console.error("Travel document download error:", error);
        if (!res.headersSent) {
          res.status(500).json({ message: "Could not download your document." });
        }
      }
    });
  } catch (error) {
    console.error("Travel document lookup error:", error);
    res.status(500).json({ message: "Could not download your document." });
  }
});

router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid document ID." });
  }

  try {
    const document = await TravelDocument.findOne({
      _id: req.params.id,
      owner: req.userId
    });

    if (!document) {
      return res.status(404).json({ message: "Document not found." });
    }

    await removeStoredFile(
      path.join(storageDirectory, path.basename(document.storedName))
    );
    await document.deleteOne();
    res.json({ message: "Document deleted." });
  } catch (error) {
    console.error("Travel document deletion error:", error);
    res.status(500).json({ message: "Could not delete your document." });
  }
});

export default router;
