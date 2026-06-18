"""
HeadsApp AI Matching Microservice
- sentence-transformers (multilingual neural embeddings) for name similarity
- rapidfuzz for fuzzy string matching
- Weighted scoring with LEARNED weights from lab decisions (LogisticRegression)
- Falls back to fixed weights until enough training data is collected
"""


from __future__ import annotations

import json
import os
import re
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from prometheus_fastapi_instrumentator import Instrumentator
from prometheus_client import Counter, Histogram, Gauge
from rapidfuzz import fuzz
from sentence_transformers import SentenceTransformer
from unidecode import unidecode

# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(title="HeadsApp AI Matching", version="2.0.0")

_allowed_origins = os.environ.get("ALLOWED_ORIGINS", "http://localhost:8080").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

# ── Prometheus metrics ─────────────────────────────────────────────────────────
Instrumentator().instrument(app).expose(app)

matching_requests = Counter(
    "headsapp_matching_requests_total",
    "Total matching requests processed",
    ["confidence_level"],  # high | medium | low | none
)

matching_duration = Histogram(
    "headsapp_matching_duration_seconds",
    "Time spent computing a match",
    buckets=[0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0],
)

model_accuracy_gauge = Gauge(
    "headsapp_model_accuracy",
    "Current LogisticRegression classifier accuracy (0-1)",
)

feedback_total = Counter(
    "headsapp_feedback_total",
    "Total feedback entries received",
    ["label"],  # correct | incorrect
)

# ── Paths ──────────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).parent
TRAINING_FILE = BASE_DIR / "training_data.json"
MODEL_FILE = BASE_DIR / "classifier.pkl"
MIN_SAMPLES_TO_TRAIN = 10   # minimum decisions before we train

# ── Load sentence-transformer model ───────────────────────────────────────────
print("[AI] Loading sentence-transformer model...")
MODEL = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")
print("[AI] Model loaded.")

# ── Load or init classifier ───────────────────────────────────────────────────
CLASSIFIER = None

def load_classifier():
    global CLASSIFIER
    if MODEL_FILE.exists():
        import joblib
        try:
            clf = joblib.load(MODEL_FILE)
            clf.predict_proba([[0.0, 0.0, 0.0, 0.0, 0, 0]])  # validate compatibility
            CLASSIFIER = clf
            print(f"[AI] Classifier loaded from {MODEL_FILE}")
        except Exception as e:
            print(f"[AI] Could not load/validate classifier ({e}), deleting and retraining")
            MODEL_FILE.unlink(missing_ok=True)
            CLASSIFIER = None
            retrain_classifier()

load_classifier()

# ── Schemas ────────────────────────────────────────────────────────────────────
class Person(BaseModel):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    dateNaissance: Optional[str] = None
    carteIdentite: Optional[str] = None
    email: Optional[str] = None
    specialite: Optional[str] = None
    id: Optional[str] = None

class MatchRequest(BaseModel):
    declaration: Person
    candidates: list[Person]

class MatchScore(BaseModel):
    candidate: Person
    scoreNom: float
    scoreDateNaissance: float
    scoreCIN: float
    scoreEmail: float
    overall: float
    confidence: str

class MatchResponse(BaseModel):
    bestScore: float
    totalCandidates: int
    bestMatch: Optional[MatchScore]
    matches: list[MatchScore]
    modelUsed: str   # "learned" or "weighted"

class FeedbackRequest(BaseModel):
    scoreNom: float
    scoreDateNaissance: float
    scoreCIN: float
    scoreEmail: float
    has_dob: bool
    has_cin: bool
    label: int   # 1 = validated (match), 0 = rejected (no match)

class ModelStatus(BaseModel):
    trained: bool
    samples: int
    minSamples: int
    accuracy: Optional[float]
    modelUsed: str


class DatasetRow(BaseModel):
    row_index: int
    nom: Optional[str] = None
    prenom: Optional[str] = None
    email: Optional[str] = None
    date: Optional[str] = None
    telephone: Optional[str] = None
    specialite: Optional[str] = None
    ville: Optional[str] = None
    institution: Optional[str] = None
    fonction: Optional[str] = None


class AnalyzeDatasetRequest(BaseModel):
    rows: list[DatasetRow]

# ── Text helpers ───────────────────────────────────────────────────────────────
def normalize_text(s: Optional[str]) -> str:
    if not s:
        return ""
    s = unidecode(str(s).strip().lower())
    s = re.sub(r"[^\w\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s

def normalize_date(s: Optional[str]) -> Optional[str]:
    if not s:
        return None
    s = str(s).strip()
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%Y-%m-%dT%H:%M:%S.%fZ", "%Y-%m-%dT%H:%M:%SZ"):
        try:
            return datetime.strptime(s.split("T")[0], fmt.split("T")[0]).strftime("%Y-%m-%d")
        except ValueError:
            pass
    m = re.match(r"(\d{4}-\d{2}-\d{2})", s)
    if m:
        return m.group(1)
    return None


def looks_like_email(s: Optional[str]) -> bool:
    if not s:
        return False
    return bool(re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", str(s).strip()))


def looks_like_email_fragment(s: Optional[str]) -> bool:
    if not s:
        return False
    raw = str(s).strip().lower()
    # Example: "hassan.alami@hos" should still be treated as an email-like fragment.
    return bool(re.match(r"^[^\s@]+@[^\s@]+$", raw))


def looks_like_date_value(s: Optional[str]) -> bool:
    if not s:
        return False
    raw = str(s).strip()
    if re.match(r"^(?:\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})$", raw):
        return True
    return normalize_date(raw) is not None


def looks_like_name_text(s: Optional[str]) -> bool:
    if not s:
        return False
    raw = str(s).strip()
    if looks_like_email(raw) or looks_like_date_value(raw):
        return False
    return bool(re.search(r"[A-Za-z]", unidecode(raw)))


def looks_like_phone_number(s: Optional[str]) -> bool:
    if not s:
        return False
    raw = str(s)
    digits = re.sub(r"\D", "", raw)
    # Supports local and international formatting variants.
    return 8 <= len(digits) <= 15


SPECIALTY_KEYWORDS = {
    "cardiologie", "neurologie", "pediatrie", "chirurgie", "dermatologie",
    "radiologie", "gynecologie", "anesthesie", "psychiatrie", "ophtalmologie",
    "oncologie", "medecine generale", "medecine", "urologie", "nephrologie",
    "endocrinologie", "rhumatologie", "hematologie", "gastroenterologie",
    "pneumologie", "orl",
}


def looks_like_specialty_text(s: Optional[str]) -> bool:
    if not s:
        return False
    norm = normalize_text(s)
    if not norm:
        return False
    if norm in SPECIALTY_KEYWORDS:
        return True
    return any(norm.startswith(k + " ") or (" " + k + " ") in (" " + norm + " ") for k in SPECIALTY_KEYWORDS)


def split_email_name_parts(email: Optional[str]) -> list[str]:
    if not email or "@" not in str(email):
        return []
    local = str(email).split("@", 1)[0]
    parts = [p for p in re.split(r"[._\-\s]+", local) if p]
    return parts


def prettify_name_token(token: str) -> str:
    if not token:
        return token
    t = unidecode(token).strip()
    return t[:1].upper() + t[1:].lower() if t else token


def detect_global_column_issues(rows: list[DatasetRow]) -> list[dict[str, Any]]:
    if len(rows) < 5:
        return []

    global_issues: list[dict[str, Any]] = []

    def add_swap_issue(source_field: str, target_field: str, source_label: str, target_label: str, source_hits: int, target_hits: int, source_total: int, target_total: int):
        if source_total == 0 or target_total == 0:
            return
        source_rate = source_hits / source_total
        target_rate = target_hits / target_total
        if source_hits < 3 or target_hits < 3:
            return
        if source_rate < 0.55 or target_rate < 0.55:
            return

        confidence = max(0.65, min(0.99, (source_rate + target_rate) / 2))
        global_issues.append({
            "type": "swap_columns",
            "severity": "high" if confidence >= 0.8 else "medium",
            "confidence": round(confidence, 2),
            "problem": f"{source_label} appears to hold mostly wrong values while {target_label} contains values that belong to {source_label}.",
            "why": [
                f"{source_hits}/{source_total} rows in {source_label} match {target_label} patterns",
                f"{target_hits}/{target_total} rows in {target_label} match {source_label} patterns",
            ],
            "solution": {
                "type": "swap_columns",
                "columns": [source_field, target_field],
                "message": f"Swap {source_label} and {target_label}",
            },
        })

    nom_total = sum(1 for r in rows if (r.nom or "").strip())
    nom_email_like = sum(1 for r in rows if looks_like_email(r.nom))
    prenom_total = sum(1 for r in rows if (r.prenom or "").strip())
    prenom_email_like = sum(1 for r in rows if looks_like_email(r.prenom))
    email_total = sum(1 for r in rows if (r.email or "").strip())
    email_name_like = sum(1 for r in rows if looks_like_name_text(r.email))
    date_total = sum(1 for r in rows if (r.date or "").strip())
    date_name_like = sum(1 for r in rows if looks_like_name_text(r.date))

    add_swap_issue("nom", "email", "Last Name", "Email", nom_email_like, email_name_like, nom_total, email_total)
    add_swap_issue("prenom", "email", "First Name", "Email", prenom_email_like, email_name_like, prenom_total, email_total)

    nom_date_like = sum(1 for r in rows if looks_like_date_value(r.nom))
    prenom_date_like = sum(1 for r in rows if looks_like_date_value(r.prenom))
    add_swap_issue("nom", "dateNaissance", "Last Name", "Date of Birth", nom_date_like, date_name_like, nom_total, date_total)
    add_swap_issue("prenom", "dateNaissance", "First Name", "Date of Birth", prenom_date_like, date_name_like, prenom_total, date_total)

    return global_issues


def analyze_dataset_rows(rows: list[DatasetRow]) -> list[dict[str, Any]]:
    analyzed_rows: list[dict[str, Any]] = []

    for r in rows:
        nom = (r.nom or "").strip()
        prenom = (r.prenom or "").strip()
        email = (r.email or "").strip()
        date = (r.date or "").strip()
        telephone = (r.telephone or "").strip()
        specialite = (r.specialite or "").strip()
        nom_norm = normalize_text(nom)
        issues: list[dict[str, Any]] = []

        # Numeric first/last name recovery using email local-part.
        if re.fullmatch(r"\d{4,}", prenom or "") and looks_like_email(email):
            tokens = split_email_name_parts(email)
            recovered = None
            for tok in tokens:
                if normalize_text(tok) != nom_norm:
                    recovered = prettify_name_token(tok)
                    break
            if recovered:
                fields = {"prenom": recovered}
                # If numeric token also looks like a phone fragment, preserve it into telephone when empty.
                if not telephone and looks_like_phone_number(prenom):
                    fields["telephone"] = prenom
                issues.append({
                    "type": "numeric_name_field",
                    "severity": "high",
                    "field": ["prenom", "email"],
                    "problem": f"First Name contains numeric value '{prenom}'.",
                    "why": ["A numeric value is unlikely for a name field.", "Email local-part provides a recoverable first-name token."],
                    "solution": {
                        "type": "fix_shifted_fields",
                        "fields": fields,
                        "message": "Recover First Name from email and relocate numeric value",
                    },
                })

        if re.fullmatch(r"\d{4,}", nom or "") and looks_like_email(email):
            tokens = split_email_name_parts(email)
            recovered = None
            if tokens:
                recovered = prettify_name_token(tokens[-1])
            if recovered:
                fields = {"nom": recovered}
                if not telephone and looks_like_phone_number(nom):
                    fields["telephone"] = nom
                issues.append({
                    "type": "numeric_name_field",
                    "severity": "high",
                    "field": ["nom", "email"],
                    "problem": f"Last Name contains numeric value '{nom}'.",
                    "why": ["A numeric value is unlikely for a name field.", "Email local-part provides a recoverable last-name token."],
                    "solution": {
                        "type": "fix_shifted_fields",
                        "fields": fields,
                        "message": "Recover Last Name from email and relocate numeric value",
                    },
                })

        # Composite shift pattern (very common in dirty imports):
        # - First Name contains a date
        # - Email is valid
        # - Date field contains email-like garbage or non-date
        # Action: move prenom->dateNaissance and recover prenom from email local-part when possible.
        if looks_like_date_value(prenom) and looks_like_email(email):
            fix_fields: dict[str, str] = {"dateNaissance": prenom}

            email_tokens = split_email_name_parts(email)
            if email_tokens:
                candidate_first = None
                for tok in email_tokens:
                    if normalize_text(tok) != nom_norm:
                        candidate_first = tok
                        break
                if not candidate_first:
                    candidate_first = email_tokens[0]
                fix_fields["prenom"] = prettify_name_token(candidate_first)

            if looks_like_email_fragment(date) or looks_like_email(date):
                fix_fields["dateNaissance"] = prenom

            issues.append({
                "type": "composite_field_shift",
                "severity": "high",
                "field": ["prenom", "dateNaissance", "email"],
                "problem": "First Name appears to contain a date while Date of Birth is not a valid date value.",
                "why": [
                    "First Name matches a date pattern.",
                    "Email is valid and can help recover name ordering.",
                ],
                "solution": {
                    "type": "fix_shifted_fields",
                    "fields": fix_fields,
                    "message": "Move date to Date of Birth and recover First Name from email pattern",
                },
            })

        # Email in name fields
        if looks_like_email(nom):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if email and looks_like_name_text(email):
                solution = {
                    "type": "swap_fields",
                    "fields": {"nom": email, "email": nom},
                    "message": "Swap Last Name and Email values",
                }
            elif not email:
                solution = {
                    "type": "move_value",
                    "target_column": "email",
                    "value": nom,
                    "fields": {"nom": "", "email": nom},
                    "message": "Move value from Last Name to Email",
                }

            issues.append({
                "type": "email_in_name_field",
                "severity": "high",
                "field": ["nom", "email"],
                "problem": f"Last Name contains email '{nom}'.",
                "why": ["This value matches an email pattern but is placed in a name field."],
                "solution": solution,
            })

        if looks_like_email(prenom):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if email and looks_like_name_text(email):
                solution = {
                    "type": "swap_fields",
                    "fields": {"prenom": email, "email": prenom},
                    "message": "Swap First Name and Email values",
                }
            elif not email:
                solution = {
                    "type": "move_value",
                    "target_column": "email",
                    "value": prenom,
                    "fields": {"prenom": "", "email": prenom},
                    "message": "Move value from First Name to Email",
                }

            issues.append({
                "type": "email_in_name_field",
                "severity": "high",
                "field": ["prenom", "email"],
                "problem": f"First Name contains email '{prenom}'.",
                "why": ["This value matches an email pattern but is placed in a name field."],
                "solution": solution,
            })

        # Name in email
        if email and not looks_like_email(email) and looks_like_name_text(email):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if looks_like_email(nom):
                solution = {
                    "type": "swap_fields",
                    "fields": {"nom": email, "email": nom},
                    "message": "Swap Last Name and Email values",
                }
            elif looks_like_email(prenom):
                solution = {
                    "type": "swap_fields",
                    "fields": {"prenom": email, "email": prenom},
                    "message": "Swap First Name and Email values",
                }
            elif not nom:
                solution = {
                    "type": "move_value",
                    "target_column": "nom",
                    "value": email,
                    "fields": {"nom": email, "email": ""},
                    "message": "Move value from Email to Last Name",
                }
            elif not prenom:
                solution = {
                    "type": "move_value",
                    "target_column": "prenom",
                    "value": email,
                    "fields": {"prenom": email, "email": ""},
                    "message": "Move value from Email to First Name",
                }

            issues.append({
                "type": "name_in_email_field",
                "severity": "high",
                "field": ["email"],
                "problem": f"Email field contains non-email text '{email}'.",
                "why": ["Value looks like a person name instead of an email address."],
                "solution": solution,
            })

        # Specialty text inside email field.
        if email and not looks_like_email(email) and looks_like_specialty_text(email):
            fields: dict[str, str] = {"email": ""}
            if not specialite:
                fields["specialite"] = email
            issues.append({
                "type": "specialty_in_email_field",
                "severity": "high",
                "field": ["email", "specialite"],
                "problem": f"Email contains specialty-like text '{email}'.",
                "why": ["Medical specialty text is not a valid email pattern."],
                "solution": {
                    "type": "fix_shifted_fields",
                    "fields": fields,
                    "message": "Clear invalid Email and move specialty text when needed",
                },
            })

        # Phone field contains specialty text (common one-column shift).
        if telephone and not looks_like_phone_number(telephone) and looks_like_specialty_text(telephone):
            fields = {"telephone": ""}
            if not specialite:
                fields["specialite"] = telephone
            issues.append({
                "type": "specialty_in_phone_field",
                "severity": "medium",
                "field": ["telephone", "specialite"],
                "problem": f"Phone contains specialty-like text '{telephone}'.",
                "why": ["Phone field should contain numeric contact data."],
                "solution": {
                    "type": "fix_shifted_fields",
                    "fields": fields,
                    "message": "Clear invalid Phone and move specialty text when needed",
                },
            })

        # Date in email
        if looks_like_date_value(email):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if not date:
                solution = {
                    "type": "move_value",
                    "target_column": "dateNaissance",
                    "value": email,
                    "fields": {"email": "", "dateNaissance": email},
                    "message": "Move date from Email to Date of Birth",
                }
            elif looks_like_name_text(date):
                solution = {
                    "type": "swap_fields",
                    "fields": {"email": date, "dateNaissance": email},
                    "message": "Swap Email and Date of Birth values",
                }

            issues.append({
                "type": "date_in_email_field",
                "severity": "high",
                "field": ["email", "dateNaissance"],
                "problem": f"Email contains a date value '{email}'.",
                "why": ["Date patterns should be in Date of Birth, not in Email."],
                "solution": solution,
            })

        # Date in name fields
        if looks_like_date_value(nom):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if not date:
                solution = {
                    "type": "move_value",
                    "target_column": "dateNaissance",
                    "value": nom,
                    "fields": {"nom": "", "dateNaissance": nom},
                    "message": "Move date from Last Name to Date of Birth",
                }
            elif looks_like_name_text(date):
                solution = {
                    "type": "swap_fields",
                    "fields": {"nom": date, "dateNaissance": nom},
                    "message": "Swap Last Name and Date of Birth values",
                }

            issues.append({
                "type": "date_in_name_field",
                "severity": "high",
                "field": ["nom", "dateNaissance"],
                "problem": f"Last Name contains a date value '{nom}'.",
                "why": ["Date patterns should be in Date of Birth, not in a name field."],
                "solution": solution,
            })

        if looks_like_date_value(prenom):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if not date:
                solution = {
                    "type": "move_value",
                    "target_column": "dateNaissance",
                    "value": prenom,
                    "fields": {"prenom": "", "dateNaissance": prenom},
                    "message": "Move date from First Name to Date of Birth",
                }
            elif looks_like_name_text(date):
                solution = {
                    "type": "swap_fields",
                    "fields": {"prenom": date, "dateNaissance": prenom},
                    "message": "Swap First Name and Date of Birth values",
                }

            issues.append({
                "type": "date_in_name_field",
                "severity": "high",
                "field": ["prenom", "dateNaissance"],
                "problem": f"First Name contains a date value '{prenom}'.",
                "why": ["Date patterns should be in Date of Birth, not in a name field."],
                "solution": solution,
            })

        # Date of Birth contains email-like text while a date exists in name fields.
        if (looks_like_email(date) or looks_like_email_fragment(date)) and (looks_like_date_value(nom) or looks_like_date_value(prenom)):
            solution_fields: dict[str, str] = {}
            if looks_like_date_value(prenom):
                solution_fields = {"dateNaissance": prenom}
                if looks_like_email(email):
                    tokens = split_email_name_parts(email)
                    if tokens:
                        token = next((t for t in tokens if normalize_text(t) != nom_norm), tokens[0])
                        solution_fields["prenom"] = prettify_name_token(token)
            elif looks_like_date_value(nom):
                solution_fields = {"dateNaissance": nom, "nom": ""}

            if solution_fields:
                issues.append({
                    "type": "date_field_corrupted",
                    "severity": "high",
                    "field": ["dateNaissance", "prenom", "nom"],
                    "problem": f"Date of Birth contains email-like value '{date}' and another field contains a valid date.",
                    "why": ["Date of Birth is not in date format for this row.", "A recoverable date exists in a name field."],
                    "solution": {
                        "type": "fix_shifted_fields",
                        "fields": solution_fields,
                        "message": "Restore Date of Birth from misplaced date value",
                    },
                })

        # Email in date field
        if looks_like_email(date):
            solution = {"type": "ask_user", "message": "Review and confirm correction"}
            if not email:
                solution = {
                    "type": "move_value",
                    "target_column": "email",
                    "value": date,
                    "fields": {"dateNaissance": "", "email": date},
                    "message": "Move email from Date of Birth to Email",
                }
            elif looks_like_date_value(email):
                solution = {
                    "type": "swap_fields",
                    "fields": {"dateNaissance": email, "email": date},
                    "message": "Swap Email and Date of Birth values",
                }

            issues.append({
                "type": "email_in_date_field",
                "severity": "high",
                "field": ["dateNaissance", "email"],
                "problem": f"Date of Birth contains email '{date}'.",
                "why": ["Email patterns should be in Email, not in Date of Birth."],
                "solution": solution,
            })

        if issues:
            analyzed_rows.append({"row_index": r.row_index, "issues": issues})

    return analyzed_rows

# ── Scoring functions ──────────────────────────────────────────────────────────
def name_score_ai(full_name_a: str, full_name_b: str) -> float:
    if not full_name_a or not full_name_b:
        return 0.0
    na = normalize_text(full_name_a)
    nb = normalize_text(full_name_b)
    if not na or not nb:
        return 0.0
    rf_score = max(fuzz.token_sort_ratio(na, nb), fuzz.partial_ratio(na, nb), fuzz.WRatio(na, nb))
    emb_a, emb_b = MODEL.encode([na, nb])
    cos_sim = float(np.dot(emb_a, emb_b) / (np.linalg.norm(emb_a) * np.linalg.norm(emb_b) + 1e-9))
    st_score = max(0.0, cos_sim) * 100
    return round(0.60 * rf_score + 0.40 * st_score, 1)

def date_score(a: Optional[str], b: Optional[str]) -> float:
    da, db = normalize_date(a), normalize_date(b)
    if not da or not db:
        return 0.0
    if da == db: return 100.0
    if da[:7] == db[:7]: return 50.0
    if da[:4] == db[:4]: return 20.0
    return 0.0

def cin_score(a: Optional[str], b: Optional[str]) -> float:
    if not a or not b: return 0.0
    return float(fuzz.ratio(re.sub(r"\s+", "", str(a)).lower(), re.sub(r"\s+", "", str(b)).lower()))

def email_score(a: Optional[str], b: Optional[str]) -> float:
    if not a or not b: return 0.0
    na, nb = str(a).strip().lower(), str(b).strip().lower()
    return 100.0 if na == nb else float(fuzz.ratio(na, nb))

# ── Score → overall (fallback fixed weights with normalization) ────────────────
def compute_overall_weighted(
    score_nom: float, score_dob: float, score_cin: float, score_email: float,
    has_dob: bool = True, has_cin: bool = True
) -> float:
    weights = {"nom": 0.40, "cin": 0.30, "dob": 0.20, "email": 0.10}
    if not has_cin: weights["cin"] = 0.0
    if not has_dob: weights["dob"] = 0.0
    total = sum(weights.values())
    if total == 0: return 0.0
    for k in weights: weights[k] /= total
    return round(
        score_nom * weights["nom"] + score_cin * weights["cin"] +
        score_dob * weights["dob"] + score_email * weights["email"], 1
    )

# ── Score → overall using learned classifier ───────────────────────────────────
def compute_overall_learned(
    score_nom: float, score_dob: float, score_cin: float, score_email: float,
    has_dob: bool, has_cin: bool
) -> float:
    """Use trained LogisticRegression to predict match probability (0-100).

    Apply a cap: if critical fields (DOB, CIN) are available but significantly
    mismatched, the score cannot reach 100% — prevents overconfident results.
    """
    X = [[score_nom, score_dob, score_cin, score_email, int(has_dob), int(has_cin)]]
    prob = CLASSIFIER.predict_proba(X)[0][1]   # probability of label=1 (match)
    score = prob * 100

    # Cap: if a field is available but below threshold, limit the maximum score
    cap = 100.0
    if has_dob and score_dob < 100:
        # DOB mismatch → cap at 95 (partial) or 85 (clear mismatch)
        cap = min(cap, 95.0 if score_dob >= 50 else 80.0)
    if has_cin and score_cin < 85:
        # CIN mismatch → cap at 90 (partial) or 75 (clear mismatch)
        cap = min(cap, 90.0 if score_cin >= 60 else 75.0)

    return round(min(score, cap), 1)

def confidence_label(score: float) -> str:
    if score >= 85: return "high"
    if score >= 60: return "medium"
    if score >= 30: return "low"
    return "none"

# ── Training data helpers ──────────────────────────────────────────────────────
def load_training_data() -> list[dict]:
    if not TRAINING_FILE.exists():
        return []
    with open(TRAINING_FILE, "r") as f:
        return json.load(f)

def save_training_sample(sample: dict):
    data = load_training_data()
    data.append(sample)
    with open(TRAINING_FILE, "w") as f:
        json.dump(data, f)

def retrain_classifier():
    global CLASSIFIER
    data = load_training_data()
    if len(data) < MIN_SAMPLES_TO_TRAIN:
        return False

    import joblib
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import cross_val_score

    X = [[d["scoreNom"], d["scoreDateNaissance"], d["scoreCIN"], d["scoreEmail"],
          int(d["has_dob"]), int(d["has_cin"])] for d in data]
    y = [d["label"] for d in data]

    # Need both classes to train
    if len(set(y)) < 2:
        print(f"[AI] Cannot train yet — need both positive and negative examples (have {set(y)})")
        return False

    clf = LogisticRegression(max_iter=1000, class_weight="balanced")
    clf.fit(X, y)
    joblib.dump(clf, MODEL_FILE)
    CLASSIFIER = clf

    # Cross-val accuracy (only if enough samples)
    if len(data) >= 20:
        scores = cross_val_score(clf, X, y, cv=min(5, len(data) // 4))
        acc = scores.mean()
        model_accuracy_gauge.set(acc)
        print(f"[AI] Retrained — {len(data)} samples, CV accuracy: {acc:.2%}")
    else:
        print(f"[AI] Retrained — {len(data)} samples (need 20 for CV accuracy)")
    return True

# ── Routes ─────────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    data = load_training_data()
    return {
        "status": "ok",
        "model": "paraphrase-multilingual-MiniLM-L12-v2",
        "classifier": "trained" if CLASSIFIER else "not_trained",
        "samples": len(data)
    }

@app.get("/model-status", response_model=ModelStatus)
def model_status():
    data = load_training_data()
    n = len(data)
    accuracy = None

    if CLASSIFIER and n >= 20:
        from sklearn.model_selection import cross_val_score
        X = [[d["scoreNom"], d["scoreDateNaissance"], d["scoreCIN"], d["scoreEmail"],
              int(d["has_dob"]), int(d["has_cin"])] for d in data]
        y = [d["label"] for d in data]
        if len(set(y)) >= 2:
            try:
                scores = cross_val_score(CLASSIFIER, X, y, cv=min(5, n // 4))
                accuracy = round(float(scores.mean()) * 100, 1)
            except Exception as e:
                print(f"[AI] cross_val_score failed ({e}), accuracy unavailable")

    return ModelStatus(
        trained=CLASSIFIER is not None,
        samples=n,
        minSamples=MIN_SAMPLES_TO_TRAIN,
        accuracy=accuracy,
        modelUsed="learned" if CLASSIFIER else "weighted",
    )

@app.post("/feedback")
def feedback(req: FeedbackRequest):
    """Receive a lab decision (validate/reject) and retrain if ready."""
    feedback_total.labels(label="correct" if req.label == 1 else "incorrect").inc()
    sample = {
        "scoreNom": req.scoreNom,
        "scoreDateNaissance": req.scoreDateNaissance,
        "scoreCIN": req.scoreCIN,
        "scoreEmail": req.scoreEmail,
        "has_dob": req.has_dob,
        "has_cin": req.has_cin,
        "label": req.label,
    }
    save_training_sample(sample)
    data = load_training_data()
    n = len(data)

    retrained = False
    if n >= MIN_SAMPLES_TO_TRAIN:
        retrained = retrain_classifier()

    return {
        "success": True,
        "samples": n,
        "retrained": retrained,
        "classifierReady": CLASSIFIER is not None,
    }

@app.post("/retrain")
def retrain():
    """Force retrain from all accumulated data."""
    data = load_training_data()
    if len(data) < MIN_SAMPLES_TO_TRAIN:
        return {"success": False, "message": f"Need at least {MIN_SAMPLES_TO_TRAIN} samples, have {len(data)}"}
    ok = retrain_classifier()
    return {"success": ok, "samples": len(data), "classifierReady": CLASSIFIER is not None}

@app.post("/match")
def match(req: MatchRequest):
    import traceback, time
    from fastapi import HTTPException
    try:
        _t0 = time.perf_counter()
        decl = req.declaration
        decl_full_name = f"{decl.prenom or ''} {decl.nom or ''}".strip()
        model_used = "learned" if CLASSIFIER else "weighted"
        print(f"[AI] /match called — model_used={model_used}, candidates={len(req.candidates)}, decl={decl_full_name}")

        results: list[MatchScore] = []

        for cand in req.candidates:
            cand_full_name = f"{cand.prenom or ''} {cand.nom or ''}".strip()

            s_nom   = name_score_ai(decl_full_name, cand_full_name)
            s_dob   = date_score(decl.dateNaissance, cand.dateNaissance)
            s_cin   = cin_score(decl.carteIdentite, cand.carteIdentite)
            s_email = email_score(decl.email, cand.email)

            has_dob = bool(cand.dateNaissance)
            has_cin = bool(cand.carteIdentite)

            if CLASSIFIER:
                overall = compute_overall_learned(s_nom, s_dob, s_cin, s_email, has_dob, has_cin)
            else:
                overall = compute_overall_weighted(s_nom, s_dob, s_cin, s_email, has_dob=has_dob, has_cin=has_cin)

            results.append(MatchScore(
                candidate=cand,
                scoreNom=s_nom,
                scoreDateNaissance=s_dob,
                scoreCIN=s_cin,
                scoreEmail=s_email,
                overall=overall,
                confidence=confidence_label(overall),
            ))

        results.sort(key=lambda x: x.overall, reverse=True)
        best = results[0] if results else None
        best_score = best.overall if best else 0.0

        top = [r for r in results if r.overall >= 20][:10]
        if len(top) < min(3, len(results)):
            top = results[:3]

        _duration = time.perf_counter() - _t0
        matching_duration.observe(_duration)
        conf = confidence_label(best_score)
        matching_requests.labels(confidence_level=conf).inc()

        return MatchResponse(
            bestScore=best_score,
            totalCandidates=len(req.candidates),
            bestMatch=best,
            matches=top,
            modelUsed=model_used,
        )
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[AI] /match ERROR: {e}\n{tb}")
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")


@app.post("/analyze-dataset")
def analyze_dataset(req: AnalyzeDatasetRequest):
    rows = req.rows or []
    global_issues = detect_global_column_issues(rows)
    analyzed_rows = analyze_dataset_rows(rows)

    return {
        "total_rows": len(rows),
        "global_issues": global_issues,
        "rows": analyzed_rows,
    }

# ── Entrypoint ─────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5002, log_level="info")
