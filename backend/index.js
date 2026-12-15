require("dotenv").config();
const Document = require("./models/Document");
const documentsRouter = require("./routes/document");
const { analyzeDocument } = require("./services/api");
const multer = require("multer");
const { PDFParse } = require("pdf-parse");

require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed"), false);
        }
    },
});

app.get("/", (req, res) => {
    res.send("OK");
});

app.post("/api/analyze", upload.single("file"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No PDF file uploaded" });
    }

    let text = "";
    const parser = new PDFParse({ data: req.file.buffer });
    try {
        const result = await parser.getText();
        text = (result.text || "").trim();
    } catch (err) {
        console.error("PDF parse error:", err.message);
        return res.status(400).json({ error: "Failed to read PDF file" });
    } finally {
        await parser.destroy();
    }

    if (!text) {
        return res.status(400).json({
            error: "No readable text found. Please upload a text-based PDF (not a scanned image).",
        });
    }

    try {
        const analysis = await analyzeDocument(text);
        const savedDoc = await Document.create({
            fileName: req.file.originalname,
            extractedText: text,
            analysis,
        });
        return res.status(201).json(savedDoc);
    } catch (err) {
        console.error("Analysis/save error:", err.message);
        return res.status(500).json({ error: "Failed to analyze and save document" });
    }
});

app.use("/api/documents", documentsRouter);

const PORT = process.env.PORT || 5000;

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "File too large. Max size is 5 MB." });
        }
        return res.status(400).json({ error: err.message });
    }
    if (err) {
        return res.status(400).json({ error: err.message });
    }
    next();
});

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("Connected to MongoDB Atlas");
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err.message);
    });