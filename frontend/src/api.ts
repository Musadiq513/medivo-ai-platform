const API_BASE = (import.meta as any).env?.VITE_API_URL || "http://localhost:8000";
export function getToken(): string | null { return localStorage.getItem("medivo_token"); }
export function setToken(token: string | null) {
  if (token) localStorage.setItem("medivo_token", token);
  else localStorage.removeItem("medivo_token");
}
async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = { ...(options.headers as Record<string, string>) };
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || `Request failed (${res.status})`);
  return data;
}
export const api = {
  register: (full_name: string, email: string, password: string) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify({ full_name, email, password }) }),
  login: (email: string, password: string) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => request("/api/users/me"),
  updateMe: (full_name: string) => request("/api/users/me", { method: "PUT", body: JSON.stringify({ full_name }) }),
  dashboard: () => request("/api/dashboard/summary"),
  listReports: () => request("/api/reports"),
  getReport: (id: number) => request(`/api/reports/${id}`),
  deleteReport: (id: number) => request(`/api/reports/${id}`, { method: "DELETE" }),
  createSampleReport: () => request("/api/reports/sample", { method: "POST" }),
  uploadReport: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request("/api/reports/upload", { method: "POST", body: form });
  },
  analyzeReport: (id: number) => request(`/api/analysis/${id}`, { method: "POST" }),
  listVitals: () => request("/api/vitals"),
  addVital: (payload: any) => request("/api/vitals", { method: "POST", body: JSON.stringify(payload) }),
  listMedicines: () => request("/api/medicines"),
  addMedicine: (payload: any) => request("/api/medicines", { method: "POST", body: JSON.stringify(payload) }),
  deleteMedicine: (id: number) => request(`/api/medicines/${id}`, { method: "DELETE" }),
  listNotes: () => request("/api/notes"),
  addNote: (payload: any) => request("/api/notes", { method: "POST", body: JSON.stringify(payload) }),
  deleteNote: (id: number) => request(`/api/notes/${id}`, { method: "DELETE" }),
};
