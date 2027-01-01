# CyberCampus Command Center

A modern Security Operations Center (SOC) dashboard for monitoring campus cybersecurity events, suspicious activities, threat alerts, incident investigations, and forensic audit trails.

## Tech Stack

- **React 18** + **TypeScript**
- **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Recharts** for telemetry visualizations
- **Lucide React** for UI iconography

## Running Locally

```powershell
# 1. Install dependencies (if not already installed)
npm.cmd install

# 2. Start the local Vite development server
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

> **Note for Windows PowerShell users:** Using `npm.cmd` avoids `.ps1` execution policy restrictions.

## Production Build Check

```powershell
npm.cmd run lint
npm.cmd run build
```

## Project Structure

```text
src/
├── components/
│   ├── layout/          # AppShell, Sidebar navigation, TopBar
│   └── ui/              # Reusable Badge, Card, StatCard, SlideOver, Loading/Empty/Error states
├── pages/
│   ├── OverviewPage.tsx
│   ├── LiveMonitoringPage.tsx
│   ├── SecurityAlertsPage.tsx
│   ├── IncidentManagementPage.tsx
│   └── AuditEvidencePage.tsx
├── services/
│   └── api.ts           # FastAPI client (getDashboardStats, getSecurityEvents, getSecurityAlerts, getIncidents, getAuditLogs, getSystemHealth)
├── types/
│   └── security.ts      # Shared domain interfaces
├── utils/
│   └── formatters.ts    # Timestamp and severity ordering utilities
├── App.tsx
├── index.css
└── main.tsx
```

## Connecting Python FastAPI Later

Before backend integration, the dashboard displays genuine `0` counts, empty states, and `Not Connected` status indicators with no fabricated data.

To connect to your Python FastAPI backend:

1. Set `VITE_API_BASE_URL` (e.g. `VITE_API_BASE_URL=http://localhost:8000/api/v1`) in `.env.local`.
2. Restart the Vite dev server (`npm.cmd run dev`).
3. Ensure your FastAPI service exposes:
   - `GET /dashboard/stats`
   - `GET /events`
   - `GET /alerts` (plus `PATCH /alerts/{alertId}`)
   - `GET /incidents` (plus `POST /incidents`, `PATCH /incidents/{incidentId}`)
   - `GET /audit-logs`
   - `GET /system-health`
