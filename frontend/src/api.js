import axios from 'axios';

// Override with VITE_API_URL (see .env.example) to point at a non-local
// backend. Defaults to the dev proxy target so local dev works out of the box.
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = axios.create({ baseURL: BASE_URL });

// Attach token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('inverted-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401 — clear session and notify the app so it can redirect via the
// router (an AuthContext listener picks this up) instead of a hard reload.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('inverted-token');
      localStorage.removeItem('inverted-user');
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

// ── Auth ────────────────────────────────────────────────────────────────────
export const login = (email, password) =>
  api.post('/login', { email, password }).then((r) => r.data);

export const logout = () =>
  api.post('/logout').then((r) => r.data).catch(() => null);

export const getMe = () =>
  api.get('/me').then((r) => r.data);

// ── Assets ──────────────────────────────────────────────────────────────────
export const getAssets = (params = {}) =>
  api.get('/assets', { params }).then((r) => r.data);

export const getAsset = (id) =>
  api.get(`/assets/${id}`).then((r) => r.data);

export const createAsset = (formData, onUploadProgress) =>
  api.post('/assets', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  }).then((r) => r.data);

export const updateAsset = (id, formData, onUploadProgress) =>
  api.put(`/assets/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  }).then((r) => r.data);

export const deleteAsset = (id) =>
  api.delete(`/assets/${id}`).then((r) => r.data);

// The file-download route only accepts the JWT via the Authorization header
// (not a query param), so <img>/<video>/<iframe> can't point at it directly.
// Fetch the file with the header attached and hand back a local blob URL
// the browser can render. Caller is responsible for URL.revokeObjectURL().
export const getAssetFileBlobUrl = (id) =>
  api.get(`/assets/${id}/file`, { responseType: 'blob' }).then((r) => URL.createObjectURL(r.data));

// ── Folders (nested under a category, e.g. an event's photo folder) ─────────
export const getFolders = (category) =>
  api.get('/folders', { params: category ? { category } : {} }).then((r) => r.data);

export const createFolder = (name, category) =>
  api.post('/folders', { name, category }).then((r) => r.data);

export const updateFolder = (id, name) =>
  api.put(`/folders/${id}`, { name }).then((r) => r.data);

export const deleteFolder = (id) =>
  api.delete(`/folders/${id}`).then((r) => r.data);

// ── Bulk asset upload (many files, shared category/folder, per-file title/keywords)
export const createAssetsBulk = (formData, onUploadProgress) =>
  api.post('/assets/bulk', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  }).then((r) => r.data);

// ── Users ────────────────────────────────────────────────────────────────────
export const getUsers = () =>
  api.get('/users').then((r) => r.data);

export const createUser = (data) =>
  api.post('/users', data).then((r) => r.data);

export const updateUser = (id, data) =>
  api.put(`/users/${id}`, data).then((r) => r.data);

export const deleteUser = (id) =>
  api.delete(`/users/${id}`).then((r) => r.data);

// ── Profile ──────────────────────────────────────────────────────────────────
export const getProfile = () =>
  api.get('/profile').then((r) => r.data);

export const updateProfile = (data) =>
  api.put('/profile', data).then((r) => r.data);

export const updatePassword = (currentPassword, newPassword) =>
  api.put('/profile/password', { currentPassword, newPassword }).then((r) => r.data);

// ── Download helper ─────────────────────────────────────────────────────────
export const downloadAssetFile = async (id, filename) => {
  const token = localStorage.getItem('inverted-token');
  const response = await fetch(`${BASE_URL}/assets/${id}/file`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error('Download failed');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `asset-${id}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
