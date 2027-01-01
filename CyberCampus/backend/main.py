from contextlib import asynccontextmanager
from datetime import datetime, timezone
import hashlib
from pathlib import Path
import time
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, get_db
from .models import (
    AuditRecordRow,
    SecurityAlertRow,
    SecurityEventRow,
    SecurityIncidentRow,
    SystemHealthRow,
)
from .seed import seed_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="CyberCampus Command Center API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _sha256(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _next_id(prefix: str, existing_ids: list[str], floor: int) -> str:
    max_num = floor
    for raw_id in existing_ids:
        if raw_id.startswith(prefix):
            suffix = raw_id[len(prefix):]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"{prefix}{max_num + 1}"


def _serialize_event(row: SecurityEventRow) -> dict:
    return {
        "id": row.id,
        "timestamp": row.timestamp,
        "userId": row.user_id,
        "eventType": row.event_type,
        "source": row.source,
        "sourceIp": row.source_ip,
        "severity": row.severity,
        "status": row.status,
        "details": row.details,
        "protocol": row.protocol,
    }


def _serialize_alert(row: SecurityAlertRow) -> dict:
    return {
        "id": row.id,
        "threatCategory": row.threat_category,
        "severity": row.severity,
        "description": row.description,
        "detectionTimestamp": row.detection_timestamp,
        "status": row.status,
        "affectedAsset": row.affected_asset,
        "relatedEventIds": row.related_event_ids or [],
        "recommendedAction": row.recommended_action,
    }


def _serialize_incident(row: SecurityIncidentRow) -> dict:
    return {
        "id": row.id,
        "associatedAlertId": row.associated_alert_id,
        "title": row.title,
        "description": row.description,
        "severity": row.severity,
        "status": row.status,
        "assignedAnalyst": row.assigned_analyst,
        "createdTimestamp": row.created_timestamp,
        "updatedTimestamp": row.updated_timestamp,
        "affectedZone": row.affected_zone,
        "notes": row.notes or [],
    }


def _serialize_audit(row: AuditRecordRow) -> dict:
    return {
        "id": row.id,
        "historicalEventId": row.historical_event_id,
        "eventSummary": row.event_summary,
        "actionPerformed": row.action_performed,
        "actor": row.actor,
        "timestamp": row.timestamp,
        "evidenceRef": row.evidence_ref,
        "evidenceType": row.evidence_type,
        "checksumSha256": row.checksum_sha256,
        "auditCategory": row.audit_category,
        "retentionDays": row.retention_days,
    }


def _serialize_node(row: SystemHealthRow) -> dict:
    return {
        "id": row.id,
        "name": row.name,
        "zone": row.zone,
        "status": row.status,
        "uptimePercent": row.uptime_percent,
        "latencyMs": row.latency_ms,
        "eventsPerMin": row.events_per_min,
        "lastHeartbeat": row.last_heartbeat,
    }


class CreateEventPayload(BaseModel):
    userId: str = Field(min_length=1, max_length=128)
    eventType: str = Field(min_length=1, max_length=128)
    source: str = Field(min_length=1, max_length=128)
    sourceIp: str = Field(min_length=1, max_length=64)
    severity: Literal["Critical", "High", "Medium", "Low", "Info"]
    status: Literal["Flagged", "Blocked", "Monitoring", "Allowed"]
    details: str = Field(min_length=1)
    protocol: str | None = None


class UpdateAlertPayload(BaseModel):
    status: Literal["Open", "Acknowledged", "Investigating", "Resolved", "Dismissed"]


class EscalateAlertPayload(BaseModel):
    alertId: str


class UpdateIncidentPayload(BaseModel):
    status: Literal["New", "Triaging", "Investigating", "Contained", "Resolved"] | None = None
    assignedAnalyst: str | None = None
    newNote: str | None = None


@app.get("/api/v1/health")
def health_check(db: Session = Depends(get_db)) -> dict:
    start = time.perf_counter()
    db.execute(text("SELECT 1"))
    latency_ms = round((time.perf_counter() - start) * 1000, 2)
    return {
        "status": "ok",
        "database": "connected",
        "dbLatencyMs": latency_ms,
        "timestamp": _now_iso(),
    }


@app.get("/api/v1/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)) -> dict:
    events = db.query(SecurityEventRow).all()
    alerts = db.query(SecurityAlertRow).all()
    incidents = db.query(SecurityIncidentRow).all()

    suspicious = [
        e for e in events
        if e.status in ("Flagged", "Blocked") or e.severity in ("Critical", "High")
    ]
    blocked = [e for e in events if e.status == "Blocked"]
    critical_alerts = [
        a for a in alerts
        if a.severity == "Critical" and a.status not in ("Resolved", "Dismissed")
    ]
    open_alerts = [a for a in alerts if a.status == "Open"]
    active_incidents = [i for i in incidents if i.status != "Resolved"]
    triaging_incidents = [
        i for i in incidents if i.status in ("Triaging", "Investigating")
    ]

    # Build real event trend buckets from persisted events (ordered chronologically)
    sorted_events = sorted(events, key=lambda e: e.timestamp)
    buckets_24h: dict[str, dict[str, int]] = {}
    for evt in sorted_events:
        try:
            dt = datetime.fromisoformat(evt.timestamp.replace("Z", "+00:00"))
            label = dt.strftime("%H:%M")
        except ValueError:
            label = evt.timestamp[:16]
        bucket = buckets_24h.setdefault(
            label, {"totalEvents": 0, "suspiciousEvents": 0, "blockedEvents": 0}
        )
        bucket["totalEvents"] += 1
        if evt.status in ("Flagged", "Blocked") or evt.severity in ("Critical", "High"):
            bucket["suspiciousEvents"] += 1
        if evt.status == "Blocked":
            bucket["blockedEvents"] += 1

    trend_24h = [{"label": k, **v} for k, v in buckets_24h.items()]

    buckets_7d: dict[str, dict[str, int]] = {}
    for evt in sorted_events:
        try:
            dt = datetime.fromisoformat(evt.timestamp.replace("Z", "+00:00"))
            label = dt.strftime("%a %m/%d")
        except ValueError:
            label = evt.timestamp[:10]
        bucket = buckets_7d.setdefault(
            label, {"totalEvents": 0, "suspiciousEvents": 0, "blockedEvents": 0}
        )
        bucket["totalEvents"] += 1
        if evt.status in ("Flagged", "Blocked") or evt.severity in ("Critical", "High"):
            bucket["suspiciousEvents"] += 1
        if evt.status == "Blocked":
            bucket["blockedEvents"] += 1

    trend_7d = [{"label": k, **v} for k, v in buckets_7d.items()]

    severity_colors = {
        "Critical": "#ef4444",
        "High": "#f97316",
        "Medium": "#f59e0b",
        "Low": "#38bdf8",
    }
    severity_rank = {"Critical": 4, "High": 3, "Medium": 2, "Low": 1}
    category_map: dict[str, dict] = {}
    for alert in alerts:
        entry = category_map.get(alert.threat_category)
        if entry is None:
            category_map[alert.threat_category] = {
                "category": alert.threat_category,
                "count": 1,
                "severity": alert.severity,
                "color": severity_colors.get(alert.severity, "#38bdf8"),
            }
        else:
            entry["count"] += 1
            if severity_rank.get(alert.severity, 0) > severity_rank.get(entry["severity"], 0):
                entry["severity"] = alert.severity
                entry["color"] = severity_colors.get(alert.severity, "#38bdf8")

    threat_distribution = sorted(
        category_map.values(), key=lambda x: x["count"], reverse=True
    )

    return {
        "totalEvents": len(events),
        "totalEventsDelta": f"{len(blocked)} blocked by controls",
        "suspiciousActivities": len(suspicious),
        "suspiciousDelta": f"{len(events) - len(suspicious)} baseline / informational",
        "criticalAlerts": len(critical_alerts),
        "criticalAlertsDelta": f"{len(open_alerts)} unacknowledged",
        "activeIncidents": len(active_incidents),
        "activeIncidentsDelta": f"{len(triaging_incidents)} under active triage",
        "eventTrend24h": trend_24h,
        "eventTrend7d": trend_7d,
        "threatDistribution": threat_distribution,
        "lastUpdated": _now_iso(),
    }


@app.get("/api/v1/events")
def list_events(db: Session = Depends(get_db)) -> list[dict]:
    rows = db.query(SecurityEventRow).order_by(SecurityEventRow.timestamp.desc()).all()
    return [_serialize_event(r) for r in rows]


@app.post("/api/v1/events", status_code=201)
def create_event(payload: CreateEventPayload, db: Session = Depends(get_db)) -> dict:
    existing_ids = [r[0] for r in db.query(SecurityEventRow.id).all()]
    new_id = _next_id("EVT-", existing_ids, 98421)
    row = SecurityEventRow(
        id=new_id,
        timestamp=_now_iso(),
        user_id=payload.userId,
        event_type=payload.eventType,
        source=payload.source,
        source_ip=payload.sourceIp,
        severity=payload.severity,
        status=payload.status,
        details=payload.details,
        protocol=payload.protocol,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _serialize_event(row)


@app.get("/api/v1/alerts")
def list_alerts(db: Session = Depends(get_db)) -> list[dict]:
    rows = (
        db.query(SecurityAlertRow)
        .order_by(SecurityAlertRow.detection_timestamp.desc())
        .all()
    )
    return [_serialize_alert(r) for r in rows]


@app.patch("/api/v1/alerts/{alert_id}")
def update_alert_status(
    alert_id: str, payload: UpdateAlertPayload, db: Session = Depends(get_db)
) -> dict:
    alert = db.query(SecurityAlertRow).filter(SecurityAlertRow.id == alert_id).first()
    if alert is None:
        raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found")

    alert.status = payload.status
    now = _now_iso()

    existing_audit_ids = [r[0] for r in db.query(AuditRecordRow.id).all()]
    audit_id = _next_id("AUD-", existing_audit_ids, 7019)
    linked_event = (alert.related_event_ids or [alert.id])[0]
    audit = AuditRecordRow(
        id=audit_id,
        historical_event_id=linked_event,
        event_summary=alert.description,
        action_performed=f"Alert {alert.id} status changed to {payload.status}",
        actor="SOC Duty Analyst",
        timestamp=now,
        evidence_ref=f"EVD-ALT-{alert.id.replace('ALT-', '')}",
        evidence_type="Audit Trail",
        checksum_sha256=_sha256(f"{alert.id}:{payload.status}:{now}"),
        audit_category="Triage",
        retention_days=365,
    )
    db.add(audit)
    db.commit()
    db.refresh(alert)
    return _serialize_alert(alert)


@app.get("/api/v1/incidents")
def list_incidents(db: Session = Depends(get_db)) -> list[dict]:
    rows = (
        db.query(SecurityIncidentRow)
        .order_by(SecurityIncidentRow.created_timestamp.desc())
        .all()
    )
    return [_serialize_incident(r) for r in rows]


@app.post("/api/v1/incidents", status_code=201)
def escalate_alert_to_incident(
    payload: EscalateAlertPayload, db: Session = Depends(get_db)
) -> dict:
    alert = (
        db.query(SecurityAlertRow)
        .filter(SecurityAlertRow.id == payload.alertId)
        .first()
    )
    if alert is None:
        raise HTTPException(status_code=404, detail=f"Alert {payload.alertId} not found")

    existing = (
        db.query(SecurityIncidentRow)
        .filter(SecurityIncidentRow.associated_alert_id == alert.id)
        .first()
    )
    if existing is not None:
        return _serialize_incident(existing)

    now = _now_iso()
    existing_inc_ids = [r[0] for r in db.query(SecurityIncidentRow.id).all()]
    inc_id = _next_id("INC-", existing_inc_ids, 409)

    incident = SecurityIncidentRow(
        id=inc_id,
        associated_alert_id=alert.id,
        title=f"{alert.threat_category}: {alert.affected_asset}",
        description=alert.description,
        severity=alert.severity,
        status="New",
        assigned_analyst="Unassigned",
        created_timestamp=now,
        updated_timestamp=now,
        affected_zone=alert.affected_asset,
        notes=[f"Escalated from {alert.id} via Security Alerts console."],
    )
    alert.status = "Investigating"

    existing_audit_ids = [r[0] for r in db.query(AuditRecordRow.id).all()]
    audit_id = _next_id("AUD-", existing_audit_ids, 7019)
    linked_event = (alert.related_event_ids or [alert.id])[0]
    audit = AuditRecordRow(
        id=audit_id,
        historical_event_id=linked_event,
        event_summary=alert.description,
        action_performed=f"Escalated {alert.id} to Incident {inc_id}",
        actor="SOC Duty Analyst",
        timestamp=now,
        evidence_ref=f"EVD-INC-{inc_id.replace('INC-', '')}",
        evidence_type="Audit Trail",
        checksum_sha256=_sha256(f"{inc_id}:{alert.id}:{now}"),
        audit_category="Triage",
        retention_days=365,
    )

    db.add(incident)
    db.add(audit)
    db.commit()
    db.refresh(incident)
    return _serialize_incident(incident)


@app.patch("/api/v1/incidents/{incident_id}")
def update_incident_record(
    incident_id: str, payload: UpdateIncidentPayload, db: Session = Depends(get_db)
) -> dict:
    incident = (
        db.query(SecurityIncidentRow)
        .filter(SecurityIncidentRow.id == incident_id)
        .first()
    )
    if incident is None:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")

    changes: list[str] = []
    if payload.status is not None and payload.status != incident.status:
        incident.status = payload.status
        changes.append(f"status -> {payload.status}")

    if (
        payload.assignedAnalyst is not None
        and payload.assignedAnalyst != incident.assigned_analyst
    ):
        incident.assigned_analyst = payload.assignedAnalyst
        changes.append(f"analyst -> {payload.assignedAnalyst}")

    if payload.newNote and payload.newNote.strip():
        notes = list(incident.notes or [])
        notes.append(payload.newNote.strip())
        incident.notes = notes
        changes.append("added investigation note")

    now = _now_iso()
    incident.updated_timestamp = now

    if changes:
        existing_audit_ids = [r[0] for r in db.query(AuditRecordRow.id).all()]
        audit_id = _next_id("AUD-", existing_audit_ids, 7019)
        category = (
            "Containment"
            if payload.status in ("Contained", "Resolved")
            else "Triage"
        )
        actor = (
            incident.assigned_analyst
            if incident.assigned_analyst != "Unassigned"
            else "SOC Duty Analyst"
        )
        audit = AuditRecordRow(
            id=audit_id,
            historical_event_id=incident.associated_alert_id,
            event_summary=incident.title,
            action_performed=f"Updated {incident.id}: {', '.join(changes)}",
            actor=actor,
            timestamp=now,
            evidence_ref=f"EVD-INC-{incident.id.replace('INC-', '')}",
            evidence_type="Audit Trail",
            checksum_sha256=_sha256(f"{incident.id}:{now}:{','.join(changes)}"),
            audit_category=category,
            retention_days=365,
        )
        db.add(audit)

    db.commit()
    db.refresh(incident)
    return _serialize_incident(incident)


@app.get("/api/v1/audit-logs")
def list_audit_logs(db: Session = Depends(get_db)) -> list[dict]:
    rows = db.query(AuditRecordRow).order_by(AuditRecordRow.timestamp.desc()).all()
    return [_serialize_audit(r) for r in rows]


@app.get("/api/v1/system-health")
def list_system_health(db: Session = Depends(get_db)) -> list[dict]:
    start = time.perf_counter()
    db.execute(text("SELECT 1"))
    db_latency = max(1, round((time.perf_counter() - start) * 1000))

    nodes = db.query(SystemHealthRow).order_by(SystemHealthRow.id.asc()).all()
    result = [_serialize_node(n) for n in nodes]
    result.append(
        {
            "id": "SYS-API-DB",
            "name": "FastAPI & Database Core",
            "zone": "SOC Backend",
            "status": "Healthy",
            "uptimePercent": 100.0,
            "latencyMs": db_latency,
            "eventsPerMin": None,
            "lastHeartbeat": _now_iso(),
        }
    )
    return result


# Serve built Vite SPA when dist/ exists (single-service production deployment)
DIST_DIR = Path(__file__).resolve().parent.parent / "dist"
ASSETS_DIR = DIST_DIR / "assets"

if ASSETS_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str, request: Request):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found")

    if DIST_DIR.is_dir():
        candidate = (DIST_DIR / full_path).resolve()
        if (
            full_path
            and candidate.is_file()
            and DIST_DIR.resolve() in candidate.parents
        ):
            return FileResponse(candidate)
        index_file = DIST_DIR / "index.html"
        if index_file.is_file():
            return FileResponse(index_file)

    return {
        "service": "CyberCampus Command Center API",
        "docs": str(request.base_url) + "docs",
    }
