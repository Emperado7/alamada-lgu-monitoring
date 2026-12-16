import axios from 'axios';

// Production backend hosted on Render.
// For local development, replace with your machine's local IP:
//   const BASE_URL = 'http://192.168.100.26:3000/api';
const BASE_URL = 'https://alamada-child-monitoring-system-1.onrender.com/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (username, password) =>
  api.post('/auth/login', { username, password });

export const changePassword = (user_id, old_password, new_password) =>
  api.post('/auth/change-password', { user_id, old_password, new_password });

// ── Enrollment ────────────────────────────────────────────────────────────────
export const getChildren = (params = {}) =>
  api.get('/enrollment', { params });

export const getChild = (id) =>
  api.get(`/enrollment/${id}`);

export const createChild = (data) =>
  api.post('/enrollment', data);

export const updateChild = (id, data) =>
  api.put(`/enrollment/${id}`, data);

export const updateChildStatus = (id, status) =>
  api.patch(`/enrollment/${id}/status`, { status });

export const deleteChild = (id) =>
  api.delete(`/enrollment/${id}`);

// ── Attendance ────────────────────────────────────────────────────────────────
export const getAttendance = (params = {}) =>
  api.get('/attendance', { params });

export const getTodayAttendance = () =>
  api.get('/attendance/today');

export const getAttendanceSummary = (params = {}) =>
  api.get('/attendance/summary', { params });

export const recordAttendance = (data) =>
  api.post('/attendance', data);

export const bulkRecordAttendance = (date, records, recorded_by) =>
  api.post('/attendance/bulk', { date, records, recorded_by });

export const updateAttendance = (id, data) =>
  api.put(`/attendance/${id}`, data);

export const deleteAttendance = (id) =>
  api.delete(`/attendance/${id}`);

// ── Reports ───────────────────────────────────────────────────────────────────
export const getEnrollmentSummary = (params = {}) =>
  api.get('/reports/enrollment-summary', { params });

export const getEnrollmentComparison = (params = {}) =>
  api.get('/reports/enrollment-comparison', { params });

export const getAttendanceReport = (params = {}) =>
  api.get('/reports/attendance-summary', { params });

export const getAgeDistribution = (params = {}) =>
  api.get('/reports/age-distribution', { params });

export const getAvailableYears = () =>
  api.get('/reports/available-years');

export default api;
