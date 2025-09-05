// frontend/src/api.js
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"; // backend origin

export const api = axios.create({
  baseURL: API_URL,
});

export function adminHeaders() {
  return { "X-ADMIN-TOKEN": import.meta.env.VITE_ADMIN_TOKEN };
}

// -------------------- Reports --------------------
export async function getReports() {
  const { data } = await api.get(`/reports/`);
  return data;
}

export async function submitReport(payload) {
  // payload: { title, description, category, department, urgency, latitude, longitude, location_name, image (File) }
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      fd.append(k, v);
    }
  });

  const { data } = await api.post(`/reports/`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

// -------------------- AI Assist --------------------
export async function aiAssist({ title, description, category, department, urgency, image }) {
  const fd = new FormData();
  if (title) fd.append("title", title);
  if (description) fd.append("description", description);
  if (category) fd.append("category", category);
  if (department) fd.append("department", department);
  if (urgency) fd.append("urgency", urgency);
  if (image) fd.append("image", image);

  const { data } = await api.post(`/ai/assist`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

// -------------------- Admin --------------------
export async function adminListReports(params = {}) {
  const { data } = await api.get(`/admin/reports`, {
    params,
    headers: adminHeaders(),
  });
  return data;
}
