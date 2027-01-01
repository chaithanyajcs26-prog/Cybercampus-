from sqlalchemy import Float, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class SecurityEventRow(Base):
    __tablename__ = "security_events"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    timestamp: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    event_type: Mapped[str] = mapped_column(String(128), nullable=False)
    source: Mapped[str] = mapped_column(String(128), nullable=False)
    source_ip: Mapped[str] = mapped_column(String(64), nullable=False)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    details: Mapped[str] = mapped_column(Text, nullable=False)
    protocol: Mapped[str | None] = mapped_column(String(64), nullable=True)


class SecurityAlertRow(Base):
    __tablename__ = "security_alerts"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    threat_category: Mapped[str] = mapped_column(String(128), nullable=False)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    detection_timestamp: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    affected_asset: Mapped[str] = mapped_column(String(128), nullable=False)
    related_event_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    recommended_action: Mapped[str] = mapped_column(Text, nullable=False)


class SecurityIncidentRow(Base):
    __tablename__ = "security_incidents"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    associated_alert_id: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    assigned_analyst: Mapped[str] = mapped_column(String(128), nullable=False)
    created_timestamp: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_timestamp: Mapped[str] = mapped_column(String(64), nullable=False)
    affected_zone: Mapped[str] = mapped_column(String(128), nullable=False)
    notes: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)


class AuditRecordRow(Base):
    __tablename__ = "audit_records"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    historical_event_id: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    event_summary: Mapped[str] = mapped_column(Text, nullable=False)
    action_performed: Mapped[str] = mapped_column(Text, nullable=False)
    actor: Mapped[str] = mapped_column(String(128), nullable=False)
    timestamp: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    evidence_ref: Mapped[str] = mapped_column(String(64), nullable=False)
    evidence_type: Mapped[str] = mapped_column(String(48), nullable=False)
    checksum_sha256: Mapped[str] = mapped_column(String(128), nullable=False)
    audit_category: Mapped[str] = mapped_column(String(32), nullable=False)
    retention_days: Mapped[int] = mapped_column(Integer, nullable=False, default=365)


class SystemHealthRow(Base):
    __tablename__ = "system_health_nodes"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    zone: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    uptime_percent: Mapped[float | None] = mapped_column(Float, nullable=True)
    latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    events_per_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_heartbeat: Mapped[str | None] = mapped_column(String(64), nullable=True)
