"""BhookLagi ETA API: serves the ML 4.1 scikit-learn model on Cloud Run.

The model eats 7 numbers in a fixed order. This file turns a friendly JSON order into those
7 numbers. AREAS and the feature order MUST match features.sql from ML 4.1, or the model
quietly gives wrong answers (training-serving skew).
"""
import os
import time

import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

# Same list, same order as the UNNEST([...]) in features.sql
AREAS = ["Ballupur", "Bidholi", "Clement Town", "Clock Tower", "Dalanwala", "ISBT", "Jakhan",
         "Patel Nagar", "Prem Nagar", "Race Course", "Rajpur Road", "Sahastradhara Road"]

_t0 = time.time()
MODEL = joblib.load(os.path.join(os.path.dirname(__file__), "model.joblib"))
LOAD_SECONDS = round(time.time() - _t0, 3)
MODEL_VERSION = os.environ.get("MODEL_VERSION", "v1")
STARTED_AT = time.time()

app = FastAPI(title="BhookLagi ETA API", version=MODEL_VERSION)


class Order(BaseModel):
    area: str = Field(examples=["Bidholi"])
    hour: int = Field(ge=0, le=23, examples=[20])
    day_of_week: int = Field(ge=1, le=7, description="BigQuery DAYOFWEEK: 1 = Sunday … 7 = Saturday")
    is_match_day: bool = False
    item_count: int = Field(ge=1, le=50)
    amount: float = Field(ge=0)
    avg_prep_min: float = Field(ge=0, le=120)


def to_vector(o: Order) -> list[float]:
    area_idx = AREAS.index(o.area) if o.area in AREAS else -1  # -1 = unknown area, same as the SQL
    return [float(o.hour), float(o.day_of_week), 1.0 if o.is_match_day else 0.0,
            float(o.item_count), float(o.amount), float(o.avg_prep_min), float(area_idx)]


@app.get("/")
def health():
    return {"ok": True, "model_version": MODEL_VERSION, "model_load_seconds": LOAD_SECONDS,
            "instance_age_seconds": round(time.time() - STARTED_AT, 1)}


@app.post("/predict")
def predict(order: Order):
    if order.area not in AREAS:
        raise HTTPException(status_code=422, detail=f"Unknown area. Use one of: {AREAS}")
    eta = float(MODEL.predict([to_vector(order)])[0])
    return {"eta_min": round(eta, 1), "model_version": MODEL_VERSION}
