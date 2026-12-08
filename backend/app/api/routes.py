from pathlib import Path
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models.models import User, Report, AuditLog, VitalLog, MedicineReminder, StudyNote
from app.schemas.schemas import RegisterIn, LoginIn, TokenOut, UserOut, ReportOut, AnalysisOut
from app.core.security import hash_password, verify_password, create_access_token, get_current_user, require_admin
from app.core.config import settings
from app.services.extractor import extract_text
from app.services.analyzer import analyze

router = APIRouter(prefix="/api")

def audit(db, actor, action, target_type, target_id):
    db.add(AuditLog(actor_id=actor.id if actor else None, action=action, target_type=target_type, target_id=str(target_id)))
    db.commit()

@router.post("/auth/register", response_model=TokenOut)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter(func.lower(User.email) == payload.email.lower()).first():
        raise HTTPException(409, "An account with this email already exists")
    user = User(full_name=payload.full_name.strip(), email=payload.email.lower(), password_hash=hash_password(payload.password))
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_access_token(str(user.id)), "user": user}

@router.post("/auth/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(func.lower(User.email) == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_access_token(str(user.id)), "user": user}

@router.post("/auth/logout")
def logout(user: User = Depends(get_current_user)):
    # Stateless access tokens expire naturally. Client must discard its token.
    return {"message": "Signed out. Remove the access token from this device."}

@router.get("/users/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user

@router.put("/users/me", response_model=UserOut)
def update_me(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    name = payload.get("full_name")
    if name is not None:
        if not isinstance(name, str) or not 2 <= len(name.strip()) <= 120:
            raise HTTPException(422, "Name must be 2–120 characters")
        user.full_name = name.strip()
    db.commit(); db.refresh(user)
    return user

@router.post("/reports/upload", response_model=ReportOut)
async def upload_report(file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    allowed = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png"}
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in allowed:
        raise HTTPException(415, "Only PDF, JPG, JPEG and PNG files are supported")
    content = await file.read()
    if not content or len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"File must be between 1 byte and {settings.max_upload_mb} MB")
    # Validate signature instead of trusting client-supplied MIME type.
    valid = (suffix == ".pdf" and content.startswith(b"%PDF")) or (suffix in {".jpg", ".jpeg"} and content.startswith(b"\xff\xd8")) or (suffix == ".png" and content.startswith(b"\x89PNG\r\n\x1a\n"))
    if not valid:
        raise HTTPException(400, "File content does not match its extension")
    upload_dir = Path(settings.upload_dir) / str(user.id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored = upload_dir / f"{uuid4().hex}{suffix}"
    stored.write_bytes(content)
    try:
        extracted = extract_text(str(stored), allowed[suffix])
    except Exception as exc:
        stored.unlink(missing_ok=True)
        raise HTTPException(422, f"Could not read document. Check OCR/PDF support. ({str(exc)[:120]})")
    report = Report(owner_id=user.id, filename=Path(file.filename).name[:255], content_type=allowed[suffix],
                    stored_path=str(stored), extracted_text=extracted, status="extracted",
                    report_type="Laboratory / medical report" if extracted else "Text not detected")
    db.add(report); db.commit(); db.refresh(report)
    audit(db, user, "report_uploaded", "report", report.id)
    return report


@router.post("/reports/sample", response_model=ReportOut)
def create_sample_report(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sample_text = (
        "COMPLETE BLOOD COUNT & METABOLIC PANEL\n"
        "Hemoglobin 11.4 g/dL (13.0 - 17.0)\n"
        "WBC Count 7400 /uL (4000 - 11000)\n"
        "Platelet Count 245000 /uL (150000 - 450000)\n"
        "Fasting Glucose 118 mg/dL (70 - 100)\n"
        "HbA1c 6.1 % (4.0 - 5.6)\n"
        "Total Cholesterol 218 mg/dL (125 - 200)\n"
        "LDL Cholesterol 142 mg/dL (0 - 100)\n"
        "HDL Cholesterol 44 mg/dL (40 - 60)\n"
        "TSH 2.8 mIU/L (0.4 - 4.5)\n"
        "Vitamin D 18 ng/mL (30 - 100)\n"
    )
    result = analyze(sample_text)
    report = Report(owner_id=user.id, filename="Comprehensive_Blood_Panel.pdf", content_type="application/pdf",
                    stored_path="sample://demo", extracted_text=sample_text, status="analyzed",
                    report_type="Comprehensive Blood & Metabolic Panel", analysis_json=result)
    db.add(report); db.commit(); db.refresh(report)
    return report

@router.get("/reports", response_model=list[ReportOut])
def list_reports(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Report).filter(Report.owner_id == user.id).order_by(Report.created_at.desc()).all()

def owned_report(report_id: int, user: User, db: Session):
    report = db.query(Report).filter(Report.id == report_id, Report.owner_id == user.id).first()
    if not report:
        raise HTTPException(404, "Report not found")
    return report

@router.get("/reports/{report_id}")
def get_report(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = owned_report(report_id, user, db)
    return {"id": r.id, "filename": r.filename, "content_type": r.content_type, "report_type": r.report_type,
            "status": r.status, "created_at": r.created_at, "extracted_text": r.extracted_text,
            "analysis": r.analysis_json}

@router.delete("/reports/{report_id}")
def delete_report(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = owned_report(report_id, user, db)
    Path(r.stored_path).unlink(missing_ok=True)
    db.delete(r); db.commit()
    audit(db, user, "report_deleted", "report", report_id)
    return {"message": "Report deleted"}

@router.post("/analysis/{report_id}", response_model=AnalysisOut)
def run_analysis(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = owned_report(report_id, user, db)
    result = analyze(r.extracted_text or "")
    r.analysis_json = result
    r.status = "analyzed"
    db.commit()
    audit(db, user, "analysis_created", "report", report_id)
    return {"report_id": r.id, "status": r.status, "analysis": result}

@router.get("/analysis/{report_id}", response_model=AnalysisOut)
def get_analysis(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = owned_report(report_id, user, db)
    return {"report_id": r.id, "status": r.status, "analysis": r.analysis_json}

@router.get("/dashboard/summary")
def dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reports = db.query(Report).filter(Report.owner_id == user.id).order_by(Report.created_at.desc()).all()
    return {"total_reports": len(reports), "analyzed_reports": sum(1 for r in reports if r.analysis_json),
            "recent_reports": [{"id": r.id, "filename": r.filename, "status": r.status, "created_at": r.created_at} for r in reports[:5]]}

@router.get("/admin/statistics")
def admin_stats(user: User = Depends(require_admin), db: Session = Depends(get_db)):
    return {"users": db.query(User).count(), "reports": db.query(Report).count(),
            "analyzed_reports": db.query(Report).filter(Report.status == "analyzed").count(),
            "note": "Aggregate operational metrics only; report contents are not exposed."}


@router.get("/vitals")
def list_vitals(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(VitalLog).filter(VitalLog.owner_id == user.id).order_by(VitalLog.created_at.desc()).all()
    return [{"id": v.id, "bp": v.bp, "sugar": v.sugar, "weight": v.weight, "heart_rate": v.heart_rate, "created_at": v.created_at} for v in rows]

@router.post("/vitals")
def add_vital(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    v = VitalLog(owner_id=user.id, bp=payload.get("bp", "120/80"), sugar=payload.get("sugar", "95 mg/dL"), weight=payload.get("weight", "72 kg"), heart_rate=payload.get("heart_rate", "74 bpm"))
    db.add(v); db.commit(); db.refresh(v)
    return {"id": v.id, "bp": v.bp, "sugar": v.sugar, "weight": v.weight, "heart_rate": v.heart_rate, "created_at": v.created_at}

@router.get("/medicines")
def list_medicines(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(MedicineReminder).filter(MedicineReminder.owner_id == user.id).order_by(MedicineReminder.created_at.desc()).all()
    return [{"id": m.id, "name": m.name, "dosage": m.dosage, "schedule": m.schedule} for m in rows]

@router.post("/medicines")
def add_medicine(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    m = MedicineReminder(owner_id=user.id, name=payload.get("name", "Vitamin D3"), dosage=payload.get("dosage", "60,000 IU"), schedule=payload.get("schedule", "After Breakfast"))
    db.add(m); db.commit(); db.refresh(m)
    return {"id": m.id, "name": m.name, "dosage": m.dosage, "schedule": m.schedule}

@router.delete("/medicines/{med_id}")
def delete_medicine(med_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    m = db.query(MedicineReminder).filter(MedicineReminder.id == med_id, MedicineReminder.owner_id == user.id).first()
    if m: db.delete(m); db.commit()
    return {"message": "Deleted"}


@router.get("/notes")
def list_notes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(StudyNote).filter(StudyNote.owner_id == user.id).order_by(StudyNote.created_at.desc()).all()
    return [{"id": n.id, "subject": n.subject, "title": n.title, "content": n.content, "created_at": n.created_at} for n in rows]

@router.post("/notes")
def add_note(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = StudyNote(owner_id=user.id, subject=payload.get("subject", "Anatomy"), title=payload.get("title", "Clinical Note"), content=payload.get("content", ""))
    db.add(n); db.commit(); db.refresh(n)
    return {"id": n.id, "subject": n.subject, "title": n.title, "content": n.content, "created_at": n.created_at}

@router.delete("/notes/{note_id}")
def delete_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.query(StudyNote).filter(StudyNote.id == note_id, StudyNote.owner_id == user.id).first()
    if n: db.delete(n); db.commit()
    return {"message": "Deleted"}
