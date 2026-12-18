import { useEffect, useState } from "react";
import {
  analyzePdf,
  deleteDocument,
  getDocumentById,
  getDocuments,
} from "./api";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB (matches backend)

const BADGE_COLORS = {
  high: { background: "#fee2e2", color: "#991b1b" },
  medium: { background: "#fef3c7", color: "#92400e" },
  low: { background: "#dcfce7", color: "#166534" },
};

function App() {
  const [file, setFile] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 1. Load saved documents when the page opens
  useEffect(() => {
    async function loadHistory() {
      try {
        const docs = await getDocuments();
        setHistory(docs);
      } catch (err) {
        setError(err.response?.data?.error || "Failed to load history");
      }
    }
    loadHistory();
  }, []);

  // 2. Upload & analyze a new PDF
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }
    if (file.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("File is too large. Maximum size is 5 MB.");
      return;
    }

    setLoading(true);
    try {
      const savedDoc = await analyzePdf(file);
      setSelectedDoc(savedDoc);
      setHistory((prev) => [savedDoc, ...prev]);
      setFile(null);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to analyze PDF");
    } finally {
      setLoading(false);
    }
  }

  // 3. View a document from history
  async function handleSelect(id) {
    setError("");
    try {
      const doc = await getDocumentById(id);
      setSelectedDoc(doc);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load document");
    }
  }

  // 4. Delete a document from history
  async function handleDelete(id) {
    setError("");
    try {
      await deleteDocument(id);
      setHistory((prev) => prev.filter((doc) => doc._id !== id));
      if (selectedDoc?._id === id) {
        setSelectedDoc(null);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete document");
    }
  }

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px", fontFamily: "sans-serif" }}>
      <h1>Legal & Policy Document Simplifier</h1>

      {/* Upload Form */}
      <form onSubmit={handleSubmit} style={{ margin: "20px 0", display: "flex", gap: "12px", alignItems: "center" }}>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => setFile(e.target.files[0] || null)}
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Analyzing..." : "Analyze PDF"}
        </button>
      </form>

      {/* Error Message */}
      {error && (
        <div style={{ padding: "12px", marginBottom: "16px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px" }}>
          {error}
        </div>
      )}

      {/* Results View */}
      {selectedDoc && (
        <section style={{ padding: "16px", border: "1px solid #ddd", borderRadius: "8px", marginBottom: "24px" }}>
          <h2>{selectedDoc.fileName}</h2>
          <p style={{ color: "#666", fontSize: "13px" }}>
            Analyzed on {new Date(selectedDoc.createdAt).toLocaleString()}
          </p>

          <h3>Summary</h3>
          <p>{selectedDoc.analysis?.summary}</p>

          <h3>Key Points</h3>
          <ul>
            {selectedDoc.analysis?.keyPoints?.map((point, index) => (
              <li key={index}>{point}</li>
            ))}
          </ul>

          <h3>Risks</h3>
          {selectedDoc.analysis?.risks?.length === 0 && <p>No major risks flagged.</p>}
          {selectedDoc.analysis?.risks?.map((risk, index) => {
            const badgeStyle = BADGE_COLORS[risk.severity] || BADGE_COLORS.low;
            return (
              <div key={index} style={{ padding: "12px", border: "1px solid #eee", borderRadius: "6px", marginBottom: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{risk.title}</strong>
                  <span style={{ ...badgeStyle, padding: "2px 8px", borderRadius: "999px", fontSize: "12px", textTransform: "uppercase" }}>
                    {risk.severity}
                  </span>
                </div>
                <p style={{ margin: "8px 0" }}>{risk.explanation}</p>
                {risk.clauseQuote && (
                  <blockquote style={{ margin: 0, paddingLeft: "10px", borderLeft: "3px solid #ccc", color: "#555", fontSize: "14px" }}>
                    "{risk.clauseQuote}"
                  </blockquote>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* History List */}
      <section>
        <h2>History</h2>
        {history.length === 0 ? (
          <p style={{ color: "#666" }}>No documents analyzed yet.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {history.map((doc) => (
              <li
                key={doc._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px",
                  borderBottom: "1px solid #eee",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleSelect(doc._id)}
                  style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", fontSize: "15px" }}
                >
                  <strong>{doc.fileName}</strong>{" "}
                  <span style={{ color: "#666", fontSize: "13px" }}>
                    ({new Date(doc.createdAt).toLocaleDateString()})
                  </span>
                </button>
                <button type="button" onClick={() => handleDelete(doc._id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default App;