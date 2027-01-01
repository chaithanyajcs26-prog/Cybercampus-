export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';

export type AlertSeverityFilter = 'All' | 'Critical' | 'High' | 'Medium' | 'Low';

export type EventStatus = 'Flagged' | 'Blocked' | 'Monitoring' | 'Allowed';

export type AlertStatus =
  | 'Open'
  | 'Acknowledged'
  | 'Investigating'
  | 'Resolved'
  | 'Dismissed';

export type IncidentStatus =
  | 'New'
  | 'Triaging'
  | 'Investigating'
  | 'Contained'
  | 'Resolved';

export type SystemHealthStatus =
  | 'Healthy'
  | 'Degraded'
  | 'Critical'
  | 'Unknown'
  | 'Not Connected';

export type NavPage =
  | 'overview'
  | 'live-monitoring'
  | 'security-alerts'
  | 'incident-management'
  | 'audit-evidence';

export interface EventTrendPoint {
  label: string;
  totalEvents: number;
  suspiciousEvents: number;
  blockedEvents: number;
}

export interface ThreatDistributionItem {
  category: string;
  count: number;
  severity: Exclude<Severity, 'Info'>;
  color: string;
}

export interface SystemHealthNode {
  id: string;
  name: string;
  zone: string;
  status: SystemHealthStatus;
  uptimePercent: number | null;
  latencyMs: number | null;
  eventsPerMin: number | null;
  lastHeartbeat: string | null;
}

export interface DashboardStats {
  totalEvents: number;
  totalEventsDelta: string | null;
  suspiciousActivities: number;
  suspiciousDelta: string | null;
  criticalAlerts: number;
  criticalAlertsDelta: string | null;
  activeIncidents: number;
  activeIncidentsDelta: string | null;
  eventTrend24h: EventTrendPoint[];
  eventTrend7d: EventTrendPoint[];
  threatDistribution: ThreatDistributionItem[];
  lastUpdated: string | null;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  userId: string;
  eventType: string;
  source: string;
  sourceIp: string;
  severity: Severity;
  status: EventStatus;
  details: string;
  protocol?: string;
}

export interface SecurityAlert {
  id: string;
  threatCategory: string;
  severity: Exclude<Severity, 'Info'>;
  description: string;
  detectionTimestamp: string;
  status: AlertStatus;
  affectedAsset: string;
  relatedEventIds: string[];
  recommendedAction: string;
}

export interface SecurityIncident {
  id: string;
  associatedAlertId: string;
  title: string;
  description: string;
  severity: Exclude<Severity, 'Info'>;
  status: IncidentStatus;
  assignedAnalyst: string;
  createdTimestamp: string;
  updatedTimestamp: string;
  affectedZone: string;
  notes: string[];
}

export interface AuditRecord {
  id: string;
  historicalEventId: string;
  eventSummary: string;
  actionPerformed: string;
  actor: string;
  timestamp: string;
  evidenceRef: string;
  evidenceType: 'PCAP Capture' | 'Auth Log' | 'EDR Snapshot' | 'Firewall Dump' | 'Audit Trail';
  checksumSha256: string;
  auditCategory: 'Containment' | 'Triage' | 'Policy' | 'Forensics' | 'System';
  retentionDays: number;
}
