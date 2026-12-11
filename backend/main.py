import os
import re
import json
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import firebase_admin
from firebase_admin import auth as firebase_auth, credentials
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
from google.genai import types

import models, database

# Load environment variables (API keys, storage settings)
load_dotenv()


def init_firebase():
    if firebase_admin._apps:
        return
    raw = os.getenv("FIREBASE_CREDENTIALS_JSON")
    project_id = os.getenv("FIREBASE_PROJECT_ID")
    if raw:
        cred = credentials.Certificate(json.loads(raw))
        firebase_admin.initialize_app(cred)
    elif os.getenv("GOOGLE_APPLICATION_CREDENTIALS"):
        firebase_admin.initialize_app(credentials.ApplicationDefault())
    elif project_id:
        firebase_admin.initialize_app(options={"projectId": project_id})
    else:
        firebase_admin.initialize_app()


init_firebase()

# Initialize Gemini Client
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

STORAGE_BACKEND = os.getenv("STORAGE_BACKEND", "sqlite").strip().lower()  # "sqlite" or "firestore"

if STORAGE_BACKEND == "sqlite":
    models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="DeadlineHub API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()


def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    try:
        decoded_token = firebase_auth.verify_id_token(creds.credentials)
        return decoded_token["uid"]
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token")


@app.get("/")
def root():
    return {"status": "running", "storage": STORAGE_BACKEND}


# --- Storage backends ---
class SqlStore:
    MODELS = {"tasks": models.Task, "study_sessions": models.StudySession}

    @staticmethod
    def _dict(row):
        data = {c.name: getattr(row, c.name) for c in row.__table__.columns}
        data["id"] = str(data["id"])
        return data

    def _one(self, db, name, doc_id, user_id):
        M = self.MODELS[name]
        if not str(doc_id).isdigit():
            return None
        return db.query(M).filter(M.id == int(doc_id), M.user_id == user_id).first()

    def list(self, name, user_id):
        M = self.MODELS[name]
        with database.SessionLocal() as db:
            return [self._dict(r) for r in db.query(M).filter(M.user_id == user_id).all()]

    def create(self, name, data):
        with database.SessionLocal() as db:
            row = self.MODELS[name](**data)
            db.add(row)
            db.commit()
            db.refresh(row)
            return self._dict(row)

    def update(self, name, doc_id, user_id, changes):
        with database.SessionLocal() as db:
            row = self._one(db, name, doc_id, user_id)
            if not row:
                return None
            for key, value in changes.items():
                setattr(row, key, value)
            db.commit()
            db.refresh(row)
            return self._dict(row)

    def delete(self, name, doc_id, user_id):
        with database.SessionLocal() as db:
            row = self._one(db, name, doc_id, user_id)
            if not row:
                return False
            db.delete(row)
            db.commit()
            return True

    def delete_all(self, name, user_id):
        M = self.MODELS[name]
        with database.SessionLocal() as db:
            db.query(M).filter(M.user_id == user_id).delete()
            db.commit()


class FirestoreStore:
    def __init__(self):
        from firebase_admin import firestore
        init_firebase()
        self.db = firestore.client()

    @staticmethod
    def _clean(doc):
        data = doc.to_dict()
        for key, value in data.items():
            if isinstance(value, datetime) and value.tzinfo:
                data[key] = value.astimezone(timezone.utc).replace(tzinfo=None)
        data["id"] = doc.id
        return data

    def _query(self, name, user_id):
        from google.cloud.firestore_v1.base_query import FieldFilter
        return self.db.collection(name).where(filter=FieldFilter("user_id", "==", user_id))

    def _owned(self, name, doc_id, user_id):
        ref = self.db.collection(name).document(doc_id)
        snap = ref.get()
        if not snap.exists or snap.to_dict().get("user_id") != user_id:
            return None
        return ref

    def list(self, name, user_id):
        return [self._clean(d) for d in self._query(name, user_id).stream()]

    def create(self, name, data):
        ref = self.db.collection(name).document()
        ref.set(data)
        return {**data, "id": ref.id}

    def update(self, name, doc_id, user_id, changes):
        ref = self._owned(name, doc_id, user_id)
        if not ref:
            return None
        if changes:
            ref.update(changes)
        return self._clean(ref.get())

    def delete(self, name, doc_id, user_id):
        ref = self._owned(name, doc_id, user_id)
        if not ref:
            return False
        ref.delete()
        return True

    def delete_all(self, name, user_id):
        for doc in self._query(name, user_id).stream():
            doc.reference.delete()


store = FirestoreStore() if STORAGE_BACKEND == "firestore" else SqlStore()


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


# --- Schemas ---
class TaskSchema(BaseModel):
    id: str
    title: str
    category: str = "Academic"
    priority: str = "Medium"
    due_date: Optional[str] = None
    estimated_hours: int = 1
    submission_link: Optional[str] = None
    is_completed: bool = False
    completed_at: Optional[datetime] = None


class TaskCreate(BaseModel):
    title: str
    category: str = "Academic"
    priority: str = "Medium"
    due_date: Optional[str] = None
    estimated_hours: int = 1
    submission_link: Optional[str] = None
    is_completed: bool = False


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
    estimated_hours: Optional[int] = None
    submission_link: Optional[str] = None
    is_completed: Optional[bool] = None


class PromptSchema(BaseModel):
    prompt: str


class StudySessionCreate(BaseModel):
    session_type: str
    duration_seconds: int
    started_at: datetime
    completed_at: datetime


class StudySessionSchema(StudySessionCreate):
    id: str


# --- Study sessions ---
@app.post("/api/study-sessions", response_model=StudySessionSchema)
def create_study_session(
    session: StudySessionCreate,
    user_id: str = Depends(get_current_user),
):
    if session.duration_seconds <= 0:
        raise HTTPException(status_code=400, detail="Duration must be positive")

    started_at = session.started_at
    completed_at = session.completed_at

    # Store timestamps consistently in UTC
    if started_at.tzinfo:
        started_at = started_at.astimezone(timezone.utc).replace(tzinfo=None)
    if completed_at.tzinfo:
        completed_at = completed_at.astimezone(timezone.utc).replace(tzinfo=None)

    return store.create("study_sessions", {
        "user_id": user_id,
        "session_type": session.session_type,
        "duration_seconds": session.duration_seconds,
        "started_at": started_at,
        "completed_at": completed_at,
    })


@app.get("/api/study-sessions", response_model=List[StudySessionSchema])
def get_study_sessions(user_id: str = Depends(get_current_user)):
    sessions = store.list("study_sessions", user_id)
    return sorted(sessions, key=lambda s: s["completed_at"], reverse=True)


@app.get("/api/study-sessions/monthly")
def get_monthly_study_stats(
    year: int,
    month: int,
    user_id: str = Depends(get_current_user),
):
    if month < 1 or month > 12:
        raise HTTPException(status_code=400, detail="Month must be between 1 and 12")
    if year < 2000 or year > 2100:
        raise HTTPException(status_code=400, detail="Invalid year")

    start_date = datetime(year, month, 1)
    end_date = datetime(year + 1, 1, 1) if month == 12 else datetime(year, month + 1, 1)

    by_day = {}
    for s in store.list("study_sessions", user_id):
        if start_date <= s["completed_at"] < end_date:
            key = s["completed_at"].date().isoformat()
            day = by_day.setdefault(
                key, {"date": key, "total_seconds": 0, "session_count": 0}
            )
            day["total_seconds"] += s["duration_seconds"]
            day["session_count"] += 1

    days = sorted(by_day.values(), key=lambda d: d["date"])
    return {
        "year": year,
        "month": month,
        "total_seconds": sum(d["total_seconds"] for d in days),
        "days_studied": len(days),
        "daily_stats": days,
    }


# --- Tasks ---
@app.get("/api/tasks", response_model=List[TaskSchema])
def get_tasks(user_id: str = Depends(get_current_user)):
    return store.list("tasks", user_id)


@app.post("/api/tasks", response_model=TaskSchema)
def create_task(task: TaskCreate, user_id: str = Depends(get_current_user)):
    data = {**task.model_dump(), "user_id": user_id, "completed_at": None}
    if task.is_completed:
        data["completed_at"] = utc_now()
    return store.create("tasks", data)


@app.patch("/api/tasks/{task_id}", response_model=TaskSchema)
def update_task(
    task_id: str,
    updates: TaskUpdate,
    user_id: str = Depends(get_current_user),
):
    changes = updates.model_dump(exclude_unset=True)

    # Record when a task was completed (cleared again if it is un-completed)
    if "is_completed" in changes:
        changes["completed_at"] = utc_now() if changes["is_completed"] else None

    task = store.update("tasks", task_id, user_id, changes)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, user_id: str = Depends(get_current_user)):
    if not store.delete("tasks", task_id, user_id):
        raise HTTPException(status_code=404, detail="Task not found")


@app.delete("/api/tasks", status_code=204)
def clear_tasks(user_id: str = Depends(get_current_user)):
    store.delete_all("tasks", user_id)


# --- AI Endpoint ---
@app.post("/api/ai-parse")
def parse_task_with_ai(
    payload: PromptSchema,
    user_id: str = Depends(get_current_user),
):
    # Use local date context (IST = UTC+5:30) with weekday so relative days resolve accurately
    ist = timezone(timedelta(hours=5, minutes=30))
    now_local = datetime.now(ist)
    today_context = now_local.strftime("%A, %Y-%m-%d")

    system_instruction = f"""
    You are a task management assistant. Today is {today_context}.
    Extract the task details from the user's prompt.
    If the user mentions a relative day or date (such as "today", "tomorrow", "by Friday", or "next week"), calculate the exact calendar date based on today ({today_context}) and return it in YYYY-MM-DD format.
    Return ONLY a JSON object with these keys:
    - title (string)
    - category (string: strictly "Academic", "Club", or "Personal")
    - priority (string: strictly "High", "Medium", or "Low")
    - due_date (string in YYYY-MM-DD format, or null if no date/day is mentioned)
    - estimated_hours (integer: estimate based on task complexity if not mentioned, default 1)
    """
    if client is None:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is not configured",
        )
    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=payload.prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )
        data = json.loads(response.text)

        # Ensure due_date is strictly YYYY-MM-DD or None for <input type="date">
        raw_date = str(data.get("due_date") or "").strip()
        data["due_date"] = raw_date if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_date) else None

        return data
    except Exception as e:
        print(f"Gemini parse error: {e}")
        raise HTTPException(
            status_code=502,
            detail="Failed to parse task with AI. Please try again or fill manually.",
        )