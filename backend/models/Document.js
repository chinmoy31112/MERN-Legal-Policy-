const mongoose = require("mongoose");

const riskSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        severity: {
            type: String,
            enum: ["high", "medium", "low"],
            required: true,
        },
        explanation: { type: String, required: true },
        clauseQuote: { type: String, default: "" },
    },
    { _id: false }
);

const documentSchema = new mongoose.Schema(
    {
        fileName: { type: String, required: true },
        extractedText: { type: String, required: true },
        analysis: {
            summary: { type: String, required: true },
            keyPoints: { type: [String], default: [] },
            risks: { type: [riskSchema], default: [] },
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Document", documentSchema);