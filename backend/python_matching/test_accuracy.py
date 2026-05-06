"""
Real accuracy test for the HeadsApp AI classifier.
Generates 300 realistic training samples, trains the model, and reports metrics.
"""

import json
import random
import numpy as np
from pathlib import Path
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, StratifiedKFold, train_test_split
from sklearn.metrics import (
    classification_report, confusion_matrix, roc_auc_score, accuracy_score
)

random.seed(42)
np.random.seed(42)

BASE_DIR = Path(__file__).parent
TRAINING_FILE = BASE_DIR / "training_data.json"

# ── Realistic sample generators ────────────────────────────────────────────────

def true_match_full():
    """Same person, all fields available and matching — label=1"""
    return {
        "scoreNom": random.uniform(88, 100),
        "scoreDateNaissance": random.choice([100, 100, 100, 50]),  # mostly exact
        "scoreCIN": random.uniform(90, 100),
        "scoreEmail": random.choice([100, 100, 100, random.uniform(70, 95)]),
        "has_dob": True,
        "has_cin": True,
        "label": 1,
    }

def true_match_no_cin():
    """Same person, no CIN available — label=1"""
    return {
        "scoreNom": random.uniform(85, 100),
        "scoreDateNaissance": random.choice([100, 100, 50]),
        "scoreCIN": 0.0,
        "scoreEmail": random.choice([100, random.uniform(75, 95)]),
        "has_dob": True,
        "has_cin": False,
        "label": 1,
    }

def true_match_no_dob():
    """Same person, no DOB available — label=1"""
    return {
        "scoreNom": random.uniform(85, 100),
        "scoreDateNaissance": 0.0,
        "scoreCIN": random.uniform(88, 100),
        "scoreEmail": random.choice([100, random.uniform(75, 95)]),
        "has_dob": False,
        "has_cin": True,
        "label": 1,
    }

def true_match_name_only():
    """Same person, only name + email (no CIN, no DOB) — label=1"""
    return {
        "scoreNom": random.uniform(88, 100),
        "scoreDateNaissance": 0.0,
        "scoreCIN": 0.0,
        "scoreEmail": random.choice([100, random.uniform(80, 100)]),
        "has_dob": False,
        "has_cin": False,
        "label": 1,
    }

def false_match_same_name_diff_person():
    """Different person, similar name (e.g., brother), different DOB/CIN — label=0"""
    return {
        "scoreNom": random.uniform(78, 96),
        "scoreDateNaissance": random.choice([0, 0, 20]),  # different year
        "scoreCIN": random.uniform(0, 40),
        "scoreEmail": random.uniform(0, 35),
        "has_dob": True,
        "has_cin": True,
        "label": 0,
    }

def false_match_partial():
    """Some fields look ok but it's the wrong person — label=0"""
    return {
        "scoreNom": random.uniform(55, 82),
        "scoreDateNaissance": random.choice([0, 0, 50, 20]),
        "scoreCIN": random.uniform(20, 65),
        "scoreEmail": random.uniform(0, 50),
        "has_dob": True,
        "has_cin": True,
        "label": 0,
    }

def false_match_clear():
    """Clearly different person — low scores everywhere — label=0"""
    return {
        "scoreNom": random.uniform(10, 55),
        "scoreDateNaissance": random.choice([0, 0, 0, 20]),
        "scoreCIN": random.uniform(0, 30),
        "scoreEmail": random.uniform(0, 25),
        "has_dob": random.choice([True, False]),
        "has_cin": random.choice([True, False]),
        "label": 0,
    }

def false_match_tricky_email():
    """Same email domain, different person — common mistake — label=0"""
    return {
        "scoreNom": random.uniform(30, 65),
        "scoreDateNaissance": random.choice([0, 0, 20]),
        "scoreCIN": random.uniform(0, 20),
        "scoreEmail": random.uniform(45, 75),  # similar but not same email
        "has_dob": True,
        "has_cin": False,
        "label": 0,
    }

def noise_sample():
    """Random noisy sample near the decision boundary — label varies"""
    nom = random.uniform(60, 90)
    dob = random.choice([0, 50, 100])
    cin = random.uniform(0, 100)
    email = random.uniform(0, 100)
    # Heuristic label: if name + dob both high → likely match
    label = 1 if (nom > 80 and dob >= 50) else 0
    return {
        "scoreNom": nom,
        "scoreDateNaissance": dob,
        "scoreCIN": cin,
        "scoreEmail": email,
        "has_dob": dob > 0,
        "has_cin": cin > 0,
        "label": label,
    }

# ── Generate dataset ───────────────────────────────────────────────────────────

samples = []

# Positive examples (label=1) — 120 total
samples += [true_match_full() for _ in range(50)]
samples += [true_match_no_cin() for _ in range(25)]
samples += [true_match_no_dob() for _ in range(25)]
samples += [true_match_name_only() for _ in range(20)]

# Negative examples (label=0) — 180 total
samples += [false_match_same_name_diff_person() for _ in range(50)]
samples += [false_match_partial() for _ in range(50)]
samples += [false_match_clear() for _ in range(50)]
samples += [false_match_tricky_email() for _ in range(30)]

# Noisy boundary samples — 30 total
samples += [noise_sample() for _ in range(30)]

random.shuffle(samples)
print(f"Total samples: {len(samples)}")
print(f"  Positives (label=1): {sum(1 for s in samples if s['label'] == 1)}")
print(f"  Negatives (label=0): {sum(1 for s in samples if s['label'] == 0)}")

# ── Save to training_data.json ─────────────────────────────────────────────────
with open(TRAINING_FILE, "w") as f:
    json.dump(samples, f, indent=2)
print(f"\nSaved {len(samples)} samples to {TRAINING_FILE}")

# ── Train & evaluate ───────────────────────────────────────────────────────────
X = np.array([
    [s["scoreNom"], s["scoreDateNaissance"], s["scoreCIN"], s["scoreEmail"],
     int(s["has_dob"]), int(s["has_cin"])]
    for s in samples
])
y = np.array([s["label"] for s in samples])

# 1. Cross-validation accuracy (5-fold stratified)
clf = LogisticRegression(max_iter=1000, class_weight="balanced")
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv_scores = cross_val_score(clf, X, y, cv=cv, scoring="accuracy")
cv_auc    = cross_val_score(clf, X, y, cv=cv, scoring="roc_auc")

print("\n" + "="*55)
print("  CROSS-VALIDATION RESULTS (5-fold stratified)")
print("="*55)
print(f"  Accuracy per fold: {[f'{s:.1%}' for s in cv_scores]}")
print(f"  Mean Accuracy    : {cv_scores.mean():.2%}  ± {cv_scores.std():.2%}")
print(f"  Mean AUC-ROC     : {cv_auc.mean():.2%}  ± {cv_auc.std():.2%}")

# 2. Hold-out test set
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
clf.fit(X_train, y_train)
y_pred = clf.predict(X_test)
y_prob = clf.predict_proba(X_test)[:, 1]

print("\n" + "="*55)
print(f"  HOLD-OUT TEST SET ({len(X_test)} samples)")
print("="*55)
print(f"  Accuracy : {accuracy_score(y_test, y_pred):.2%}")
print(f"  AUC-ROC  : {roc_auc_score(y_test, y_prob):.2%}")

print("\n  Classification Report:")
print(classification_report(y_test, y_pred, target_names=["No Match", "Match"]))

cm = confusion_matrix(y_test, y_pred)
print("  Confusion Matrix:")
print(f"                Predicted No  Predicted Yes")
print(f"  Actual No   :     {cm[0][0]:3d}             {cm[0][1]:3d}")
print(f"  Actual Yes  :     {cm[1][0]:3d}             {cm[1][1]:3d}")

tn, fp, fn, tp = cm.ravel()
print(f"\n  True Positives  (correct match)    : {tp}")
print(f"  True Negatives  (correct no-match) : {tn}")
print(f"  False Positives (wrong approval)   : {fp}  << dangerous")
print(f"  False Negatives (missed match)     : {fn}")

# 3. Feature importance
clf_full = LogisticRegression(max_iter=1000, class_weight="balanced")
clf_full.fit(X, y)
features = ["Name Score", "Date of Birth", "CIN", "Email", "has_dob", "has_cin"]
coefs = clf_full.coef_[0]
print("\n" + "="*55)
print("  FEATURE IMPORTANCE (coefficients)")
print("="*55)
for feat, coef in sorted(zip(features, coefs), key=lambda x: abs(x[1]), reverse=True):
    bar = "+" * int(abs(coef * 10))
    print(f"  {feat:<18}: {coef:+.3f}  {bar}")

# 4. Save final model
import joblib
model_path = BASE_DIR / "classifier.pkl"
joblib.dump(clf_full, model_path)
print(f"\n  Classifier saved to {model_path}")

print("\n" + "="*55)
print("  SUMMARY")
print("="*55)
mean_acc = cv_scores.mean()
mean_auc = cv_auc.mean()
if mean_acc >= 0.90:
    rating = "EXCELLENT"
elif mean_acc >= 0.80:
    rating = "GOOD"
elif mean_acc >= 0.70:
    rating = "ACCEPTABLE"
else:
    rating = "NEEDS MORE DATA"
print(f"  Accuracy  : {mean_acc:.1%}  => {rating}")
print(f"  AUC-ROC   : {mean_auc:.1%}")
print(f"  Samples   : {len(samples)} ({sum(y==1)} matches / {sum(y==0)} non-matches)")
print("="*55)
