const { GoogleGenAI } = require("@google/genai");

// Reads process.env.GEMINI_API_KEY automatically
const ai = new GoogleGenAI();

const MAX_CHARS = 30000;

function parseJsonSafely(rawText) {
  const cleaned = (rawText || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned);
}

async function analyzeDocument(documentText) {
  const trimmedText = documentText.slice(0, MAX_CHARS);

  const prompt = `You are a legal and policy document simplifier.
Analyze the document below and return ONLY valid JSON matching this exact structure:
{
  "summary": "Plain-English 2-4 sentence overview of what this document is and what the user is agreeing to.",
  "keyPoints": [
    "Important obligation, fee, deadline, or right in plain English"
  ],
  "risks": [
    {
      "title": "Short risk name",
      "severity": "high" | "medium" | "low",
      "explanation": "Why this clause matters or could hurt the user",
      "clauseQuote": "Short exact quote from the document"
    }
  ]
}

Document text:
"""
${trimmedText}
"""`;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-4-hydrogen",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: {
        thinkingLevel: "medium",
      },
    },
  });

  try {
    return parseJsonSafely(response.text);
  } catch (err) {
    console.error("Raw Gemini output:", response.text);
    throw new Error("Gemini returned invalid JSON");
  }
}

module.exports = { analyzeDocument };