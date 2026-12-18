import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
});

export async function analyzePdf(file) {
    const formData = new FormData();
    formData.append("file", file); // must be "file" to match upload.single("file")
    const { data } = await api.post("/api/analyze", formData);
    return data;
}

export async function getDocuments() {
    const { data } = await api.get("/api/documents");
    return data;
}

export async function getDocumentById(id) {
    const { data } = await api.get(`/api/documents/${id}`);
    return data;
}

export async function deleteDocument(id) {
    const { data } = await api.delete(`/api/documents/${id}`);
    return data;
}