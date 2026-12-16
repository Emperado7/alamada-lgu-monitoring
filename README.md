# Mobile-Based Monitoring System of Children
## Alamada LGU Learning Center

A full-stack mobile application built with **React Native (Expo)** + **Node.js / Express** + **SQLite (sql.js)**.

---

## Features

| Module | Capabilities |
|---|---|
| **Enrollment Management** | Register children with full profile, guardian info, LRN; edit, deactivate, delete |
| **Attendance Monitoring** | Bulk daily marking (Present / Absent / Late / Excused), history by month, per-child summary with attendance rate |
| **Reports** | Total enrolled with filters by age, gender, school year; year-over-year comparison; gender split; age distribution |
| **Authentication** | Staff login with role-based access (admin / staff), password change |

---

## Project Structure

```
mobile monitoring_system/
├── backend/                    # Node.js / Express API
│   ├── src/
│   │   ├── server.js           # App entry point
│   │   ├── db/
│   │   │   ├── database.js     # sql.js wrapper (pure-JS SQLite, no native build)
│   │   │   ├── schema.js       # Table definitions + default admin seed
│   │   │   └── db.js           # Singleton accessor for routes
│   │   └── routes/
│   │       ├── auth.js         # Login, password change, user management
│   │       ├── enrollment.js   # Children CRUD
│   │       ├── attendance.js   # Attendance CRUD + bulk
│   │       └── reports.js      # Enrollment & attendance reports
│   └── package.json
│
└── frontend/                   # Expo React Native app
    ├── App.js
    ├── src/
    │   ├── navigation/
    │   │   └── AppNavigator.js # Stack + Bottom Tab navigator
    │   ├── screens/
    │   │   ├── LoginScreen.js
    │   │   ├── DashboardScreen.js
    │   │   ├── ReportsScreen.js
    │   │   ├── enrollment/
    │   │   │   ├── EnrollmentListScreen.js
    │   │   │   ├── EnrollmentFormScreen.js  (add + edit)
    │   │   │   └── ChildProfileScreen.js
    │   │   └── attendance/
    │   │       ├── AttendanceScreen.js      (daily marking)
    │   │       └── AttendanceHistoryScreen.js
    │   ├── services/
    │   │   ├── api.js          # Axios API client (all endpoints)
    │   │   └── AuthContext.js  # Auth state + AsyncStorage session
    │   └── components/
    │       ├── Header.js
    │       ├── StatCard.js
    │       ├── LoadingSpinner.js
    │       ├── EmptyState.js
    │       ├── FilterChip.js
    │       └── InfoBadge.js
    └── package.json
```

---

## Setup & Running

### 1. Install backend dependencies
```bash
cd backend
npm install
```

### 2. Start the backend server
```bash
npm start
# Server runs on http://localhost:3000
# Database file: backend/data/alamada_lgu.db (auto-created)
```

### 3. Install frontend dependencies
```bash
cd frontend
npm install
```

### 4. Configure the API URL
Edit `frontend/src/services/api.js` and set `BASE_URL` to your machine's local IP address when testing on a physical device:
```js
const BASE_URL = 'http://192.168.x.x:3000/api';  // replace with your IP
```

### 5. Start the Expo app
```bash
cd frontend
npx expo start
```
Scan the QR code with the **Expo Go** app on your Android / iOS device.

---

## Default Login

| Field | Value |
|---|---|
| Username | `admin` |
| Password | `admin123` |

---

## API Endpoints

| Method | URL | Description |
|---|---|---|
| POST | `/api/auth/login` | Login |
| GET | `/api/enrollment` | List children (search, gender, status, year filters) |
| POST | `/api/enrollment` | Enroll a new child |
| PUT | `/api/enrollment/:id` | Update child record |
| PATCH | `/api/enrollment/:id/status` | Change enrollment status |
| DELETE | `/api/enrollment/:id` | Delete child |
| GET | `/api/attendance/today` | Today's attendance snapshot |
| POST | `/api/attendance/bulk` | Save bulk daily attendance |
| GET | `/api/attendance` | List records (date, month, year, child filters) |
| GET | `/api/attendance/summary` | Per-child attendance counts |
| GET | `/api/reports/enrollment-summary` | Total enrolled with age/gender/year filters |
| GET | `/api/reports/enrollment-comparison` | Year-over-year comparison |
| GET | `/api/reports/attendance-summary` | Monthly attendance report |
| GET | `/api/reports/available-years` | List all years with data |

---

## Tech Stack

- **Frontend**: React Native (Expo ~51), React Navigation (Stack + Bottom Tabs), Axios, AsyncStorage, @expo/vector-icons
- **Backend**: Node.js, Express 4, sql.js (pure-JS SQLite — no Python / node-gyp required), CORS
- **Database**: SQLite via sql.js (file-persisted at `backend/data/alamada_lgu.db`)
