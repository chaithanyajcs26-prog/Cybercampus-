import React from 'react';
import type {
  AlertStatus,
  EventStatus,
  IncidentStatus,
  Severity,
  SystemHealthStatus,
} from '../../types/security';

type BadgeVariant = 'critical' | 'high' | 'medium' | 'low' | 'healthy' | 'info' | 'neutral';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  critical: 'border-rose-500/35 bg-rose-500/12 text-rose-300',
  high: 'border-orange-500/35 bg-orange-500/12 text-orange-300',
  medium: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  low: 'border-sky-500/35 bg-sky-500/12 text-sky-300',
  healthy: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
  info: 'border-slate-500/35 bg-slate-500/15 text-slate-300',
  neutral: 'border-slate-700 bg-slate-800/80 text-slate-300',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  critical: 'bg-rose-400',
  high: 'bg-orange-400',
  medium: 'bg-amber-400',
  low: 'bg-sky-400',
  healthy: 'bg-emerald-400',
  info: 'bg-slate-400',
  neutral: 'bg-slate-400',
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-wide whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[variant]}`} />}
      {children}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const map: Record<Severity, BadgeVariant> = {
    Critical: 'critical',
    High: 'high',
    Medium: 'medium',
    Low: 'low',
    Info: 'info',
  };
  return (
    <Badge variant={map[severity]} dot>
      {severity}
    </Badge>
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const map: Record<EventStatus, BadgeVariant> = {
    Flagged: 'critical',
    Blocked: 'high',
    Monitoring: 'medium',
    Allowed: 'healthy',
  };
  return <Badge variant={map[status]}>{status}</Badge>;
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const map: Record<AlertStatus, BadgeVariant> = {
    Open: 'critical',
    Investigating: 'high',
    Acknowledged: 'medium',
    Resolved: 'healthy',
    Dismissed: 'neutral',
  };
  return <Badge variant={map[status]}>{status}</Badge>;
}

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  const map: Record<IncidentStatus, BadgeVariant> = {
    New: 'critical',
    Triaging: 'high',
    Investigating: 'medium',
    Contained: 'low',
    Resolved: 'healthy',
  };
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  );
}

export function SystemHealthBadge({ status }: { status: SystemHealthStatus }) {
  const map: Record<SystemHealthStatus, BadgeVariant> = {
    Healthy: 'healthy',
    Degraded: 'medium',
    Critical: 'critical',
    Unknown: 'neutral',
    'Not Connected': 'neutral',
  };
  return (
    <Badge variant={map[status]} dot>
      {status}
    </Badge>
  );
}
