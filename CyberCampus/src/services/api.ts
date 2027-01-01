import type {
  AlertStatus,
  AuditRecord,
  DashboardStats,
  IncidentStatus,
  SecurityAlert,
  SecurityEvent,
  SecurityIncident,
  SystemHealthNode,
} from '../types/security';

const configuredEnvUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const resolvedBaseUrl = configuredEnvUrl || (import.meta.env.PROD ? '/api/v1' : '');

/**
 * Backend configuration for Python FastAPI integration.
 * - In local dev: uses `VITE_API_BASE_URL` (e.g. `http://localhost:8000/api/v1`).
 * - In single-service production (Railway): defaults to same-origin `/api/v1`.
 */
export const API_CONFIG = {
  baseUrl: resolvedBaseUrl,
} as const;

export function isBackendConfigured(): boolean {
  return API_CONFIG.baseUrl.length > 0;
}

export class ApiError extends Error {
  status?: number;
  endpoint?: string;

  constructor(message: string, status?: number, endpoint?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

const EMPTY_DASHBOARD_STATS: DashboardStats = {
  totalEvents: 0,
  totalEventsDelta: null,
  suspiciousActivities: 0,
  suspiciousDelta: null,
  criticalAlerts: 0,
  criticalAlertsDelta: null,
  activeIncidents: 0,
  activeIncidentsDelta: null,
  eventTrend24h: [],
  eventTrend7d: [],
  threatDistribution: [],
  lastUpdated: null,
};

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_CONFIG.baseUrl}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch (err) {
    throw new ApiError(
      err instanceof Error
        ? `Unable to reach CyberCampus API (${err.message})`
        : 'Unable to reach CyberCampus API',
      undefined,
      path,
    );
  }

  if (!response.ok) {
    let detail = response.statusText || 'Request failed';
    try {
      const body = (await response.json()) as { detail?: string; message?: string };
      detail = body.detail ?? body.message ?? detail;
    } catch {
      // Preserve HTTP status text when error body is not JSON.
    }
    throw new ApiError(`API error ${response.status}: ${detail}`, response.status, path);
  }

  return (await response.json()) as T;
}

/**
 * Fetch aggregated SOC dashboard statistics.
 * FastAPI endpoint: `GET /dashboard/stats`
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  if (!isBackendConfigured()) {
    return { ...EMPTY_DASHBOARD_STATS };
  }
  return requestJson<DashboardStats>('/dashboard/stats');
}

/**
 * Fetch campus security events.
 * FastAPI endpoint: `GET /events`
 */
export async function getSecurityEvents(): Promise<SecurityEvent[]> {
  if (!isBackendConfigured()) {
    return [];
  }
  return requestJson<SecurityEvent[]>('/events');
}

/**
 * Fetch security alerts.
 * FastAPI endpoint: `GET /alerts`
 */
export async function getSecurityAlerts(): Promise<SecurityAlert[]> {
  if (!isBackendConfigured()) {
    return [];
  }
  return requestJson<SecurityAlert[]>('/alerts');
}

/**
 * Update an alert's triage status.
 * FastAPI endpoint: `PATCH /alerts/{alertId}`
 */
export async function updateSecurityAlertStatus(
  alertId: string,
  status: AlertStatus,
): Promise<SecurityAlert> {
  if (!isBackendConfigured()) {
    throw new ApiError('Backend API is not connected. Alert status cannot be updated.');
  }
  return requestJson<SecurityAlert>(`/alerts/${encodeURIComponent(alertId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

/**
 * Escalate an alert into a security incident.
 * FastAPI endpoint: `POST /incidents`
 */
export async function escalateAlertToIncident(alertId: string): Promise<SecurityIncident> {
  if (!isBackendConfigured()) {
    throw new ApiError('Backend API is not connected. Alert cannot be escalated.');
  }
  return requestJson<SecurityIncident>('/incidents', {
    method: 'POST',
    body: JSON.stringify({ alertId }),
  });
}

/**
 * Fetch security incidents.
 * FastAPI endpoint: `GET /incidents`
 */
export async function getIncidents(): Promise<SecurityIncident[]> {
  if (!isBackendConfigured()) {
    return [];
  }
  return requestJson<SecurityIncident[]>('/incidents');
}

/**
 * Update an incident's status, assigned analyst, or notes.
 * FastAPI endpoint: `PATCH /incidents/{incidentId}`
 */
export async function updateIncident(
  incidentId: string,
  updates: {
    status?: IncidentStatus;
    assignedAnalyst?: string;
    newNote?: string;
  },
): Promise<SecurityIncident> {
  if (!isBackendConfigured()) {
    throw new ApiError('Backend API is not connected. Incident updates require the backend API.');
  }
  return requestJson<SecurityIncident>(`/incidents/${encodeURIComponent(incidentId)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

/**
 * Fetch audit logs and forensic evidence references.
 * FastAPI endpoint: `GET /audit-logs`
 */
export async function getAuditLogs(): Promise<AuditRecord[]> {
  if (!isBackendConfigured()) {
    return [];
  }
  return requestJson<AuditRecord[]>('/audit-logs');
}

/**
 * Fetch verified campus infrastructure health checks.
 * FastAPI endpoint: `GET /system-health`
 */
export async function getSystemHealth(): Promise<SystemHealthNode[]> {
  if (!isBackendConfigured()) {
    return [];
  }
  return requestJson<SystemHealthNode[]>('/system-health');
}
