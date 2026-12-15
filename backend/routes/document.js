const express = require("express");
const mongoose = require("mongoose");
const Document = require("../models/Document");

const router = express.Router();

// GET /api/documents - list newest first (omit heavy extractedText)
router.get("/", async (req, res) => {
    try {
        const docs = await Document.find()
            .select("-extractedText")
            .sort({ createdAt: -1 });
        return res.json(docs);
    } catch (err) {
        console.error("List documents error:", err.message);
        return res.status(500).json({ error: "Failed to fetch documents" });
    }
});

// GET /api/documents/:id - fetch a single document
router.get("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid document ID" });
    }

    try {
        const doc = await Document.findById(req.params.id);
        if (!doc) {
            return res.status(404).json({ error: "Document not found" });
        }
        return res.json(doc);
    } catch (err) {
        console.error("Get document error:", err.message);
        return res.status(500).json({ error: "Failed to fetch document" });
    }
});

// DELETE /api/documents/:id - delete a document
router.delete("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid document ID" });
    }

    try {
        const deleted = await Document.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ error: "Document not found" });
        }
        return res.json({ message: "Document deleted", id: deleted._id });
    } catch (err) {
        console.error("Delete document error:", err.message);
        return res.status(500).json({ error: "Failed to delete document" });
    }
});

module.exports = router;