# ML 4.2 — Put your model live on Cloud Run

> ⏱ **45 min** · 👤 Solo · 💸 about ₹1 (scales to zero) · 📶 Easy–medium · ML Day 4 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Tanya wants the app to show *"Your food arrives in 23 min"* the moment someone taps **Order**. That
means a model that answers over HTTPS in milliseconds. Riya's rule: *"If nobody is ordering, it
should cost nothing."* A 24×7 prediction endpoint for every intern would eat the budget by lunch, so
you ship it the startup way: a tiny FastAPI app on **Cloud Run**, which scales to zero.

**By the end you will have** a private HTTPS API, `eta-api-$ME`, that returns a delivery-time
prediction, and you will have measured its cold start.

> 🏷️ Vertex AI is now **Gemini Enterprise Agent Platform**. Today's serving happens on Cloud Run, but
> `gcloud ai` and `google-cloud-aiplatform` keep the old names if you meet them.

## You will build

```mermaid
flowchart LR
  A[gs://upes-de-$ME-clean<br/>models/eta/v1/model.joblib] --> B[~/day4/eta-api<br/>main.py + Dockerfile]
  B -- gcloud run deploy --source --> C[Cloud Build]
  C --> D[Artifact Registry<br/>cloud-run-source-deploy]
  D --> E[Cloud Run<br/>eta-api-$ME<br/>min 0, max 2]
  F[You in Cloud Shell<br/>curl + identity token] -- POST /predict --> E
```

## Before you start

- [ ] `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] `source ~/eta-venv/bin/activate` works (made in ML 4.1, step 1)
- [ ] 🩹 **Catch-up:** run this. If it says `MISSING`, do ML 4.1 steps 1–4 first (about 8 minutes).

```bash
gcloud storage ls gs://upes-de-$ME-clean/models/eta/v1/model.joblib && echo "model READY" || echo "model MISSING"
```

## Steps

### 1. Make the app folder and bring the model in

```bash
mkdir -p ~/day4/eta-api && cd ~/day4/eta-api
gcloud storage cp gs://upes-de-$ME-clean/models/eta/v1/model.joblib .
ls -lh
```

✅ **Check:** `model.joblib` is listed. It is small (a few MB at most).

### 2. Write the API

The model eats 7 numbers in a fixed order. The API accepts friendly JSON and turns it into those 7
numbers **the same way `features.sql` does**. The `AREAS` list is a copy of the SQL list, in the same
order.

```bash
cd ~/day4/eta-api
cat > main.py <<'EOF'
import os, time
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
    area: str
    hour: int = Field(ge=0, le=23)
    day_of_week: int = Field(ge=1, le=7, description="BigQuery DAYOFWEEK: 1 = Sunday ... 7 = Saturday")
    is_match_day: bool = False
    item_count: int = Field(ge=1, le=50)
    amount: float = Field(ge=0)
    avg_prep_min: float = Field(ge=0, le=120)

def to_vector(o):
    area_idx = AREAS.index(o.area) if o.area in AREAS else -1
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
EOF

cat > requirements.txt <<'EOF'
fastapi==0.115.*
uvicorn==0.32.*
scikit-learn==1.5.2
numpy==1.26.4
joblib>=1.4
EOF

cat > Dockerfile <<'EOF'
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}
EOF

cat > order.json <<'EOF'
{"area": "Bidholi", "hour": 20, "day_of_week": 1, "is_match_day": true,
 "item_count": 3, "amount": 450, "avg_prep_min": 18}
EOF
ls
```

✅ **Check:** `ls` shows `Dockerfile  main.py  model.joblib  order.json  requirements.txt`.

> 💡 Notice `requirements.txt` pins **the same** scikit-learn and numpy as training. That is the whole
> trick to "it loads in production".

### 3. Test it on your own machine first (free, 10 seconds)

```bash
source ~/eta-venv/bin/activate
cd ~/day4/eta-api
pip install -q "fastapi==0.115.*" "uvicorn==0.32.*"
uvicorn main:app --port 8080 > /tmp/uvicorn.log 2>&1 &
sleep 3
curl -s -X POST localhost:8080/predict -H "Content-Type: application/json" -d @order.json; echo
kill %1
```

✅ **Check:** you see something like `{"eta_min":31.4,"model_version":"v1"}` (your number will differ).
It failed? Read `/tmp/uvicorn.log`. Fixing it here is much faster than after a cloud build.

### 4. Deploy it, private by default

Two ways to protect an API: **public** (`--allow-unauthenticated`, anyone on the internet can call it
and run up *your* bill) or **private** (`--no-allow-unauthenticated`, callers need a Google identity
token and the `run.invoker` permission). Internal ML APIs should be private. Many companies' policies
block public services entirely. We go private.

```bash
cd ~/day4/eta-api
gcloud run deploy eta-api-$ME \
  --source . \
  --region $REGION \
  --no-allow-unauthenticated \
  --min-instances 0 \
  --max-instances 2 \
  --cpu 1 \
  --memory 512Mi \
  --set-env-vars MODEL_VERSION=v1 \
  --labels owner=$ME,lab=ml-4-2 \
  --quiet
```

`--source .` uploads the folder, **Cloud Build** builds the Dockerfile into an image, stores it in
Artifact Registry, and Cloud Run runs it. The first build takes 2–4 minutes. Fine time for chai.

✅ **Check:** the command ends with `Service [eta-api-$ME] revision [eta-api-$ME-00001-xxx] has been
deployed and is serving 100 percent of traffic.` and prints a `Service URL: https://eta-api-…run.app`.

### 5. Call it like a real client

```bash
URL=$(gcloud run services describe eta-api-$ME --region $REGION --format='value(status.url)')
TOKEN=$(gcloud auth print-identity-token)
echo $URL

curl -s $URL/; echo                                   # no token
curl -s -H "Authorization: Bearer $TOKEN" $URL/; echo  # with token
curl -s -X POST $URL/predict \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d @order.json; echo
```

✅ **Check:** the first call returns an HTML **403 Forbidden** page (good, the door is locked). The
second returns `{"ok":true,"model_version":"v1",...}`. The third returns the **same `eta_min` as your
local test** in step 3. Same model, same features, same answer.

> ⚠️ VERIFY-ON-GCP: that `roles/run.developer` lets the deployer invoke their own private service. If
> you get 403 *with* the token, see *When it breaks*.

### 6. Feel the cold start

With `--min-instances 0`, Cloud Run shuts your container down when it is idle. The next request has
to start a container and load the model: that is a **cold start**. A new revision always starts cold,
so we force one:

```bash
gcloud run services update eta-api-$ME --region $REGION --update-env-vars COLD=$(date +%s) --quiet
TOKEN=$(gcloud auth print-identity-token)
for i in 1 2 3 4 5; do
  curl -s -o /dev/null -w "request $i: %{time_total}s\n" \
    -H "Authorization: Bearer $TOKEN" $URL/
done
```

✅ **Check:** request 1 is clearly slower (often 2–6 s), requests 2–5 are fast (well under 0.5 s).
Write both numbers down: that gap is the price of costing ₹0 while idle.

Three ways to shrink it, and what each costs:

| Fix | Effect | Cost |
|---|---|---|
| `--min-instances 1` | one container always warm, no cold start for the first user | billed all day, even at 4 a.m. |
| `--cpu-boost` (startup CPU boost) | extra CPU while the container starts | tiny, only during start-up |
| Smaller image, load the model once at import (we do) | less to start | free |

### 7. See it in the Console

Left menu → **Cloud Run** → `eta-api-$ME` → **Metrics** (request count, latency, *container instance
count* dropping back to 0) and **Logs** (one line per request).

✅ **Check:** the instance-count chart shows 1 while you were curling. Come back in ~15 minutes and it
is back at 0.

## 🧠 Why this matters

Online serving is a trade between **latency, cost and effort**. Cloud Run is the cheapest way to put a
small model online: pay per request, scale to zero, HTTPS and IAM built in. Agent Platform endpoints
add things Cloud Run doesn't (GPUs, traffic split between model versions, built-in model monitoring)
but they bill per node-hour even when idle, which is why only the trainer runs one today (ML 4.5).
Pinning the library versions and copying the feature logic exactly is what keeps serving honest.

## 🔥 Boss level

Serve **v2** from the same service without sending it any users yet: deploy a new revision with the v2
model, `--no-traffic` and `--tag v2`, and call it on its own tagged URL. Hint:
`gcloud run deploy ... --no-traffic --tag v2`, then look at `status.traffic` in `services describe`.
(ML 4.5's Boss level turns this into a real canary.)

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `PERMISSION_DENIED: ... cloudbuild.builds.create` | You can't start builds | Mentor adds `roles/cloudbuild.builds.editor` (see `TESTING.md`) |
| `Deploying from source requires an Artifact Registry Docker repository ... Do you want to continue?` then a permission error | The shared `cloud-run-source-deploy` repo isn't there yet | Trainer creates it once (see `TESTING.md`); re-run the deploy |
| Build fails: `service account ... is missing required IAM permissions` | The build service account lacks roles | Trainer grants `roles/run.builder` to it (see `TESTING.md`) |
| `Container failed to start and listen on the port defined by PORT=8080` | The app crashed at start, usually the model failed to load | Check **Logs**. `ModuleNotFoundError: numpy._core` = model saved with numpy 2: retrain in `~/eta-venv` (ML 4.1 step 3) |
| 403 **with** a token | You have no invoker permission on the service | Try `gcloud run services proxy eta-api-$ME --region $REGION --port 8081` and curl `localhost:8081`; else ask a mentor to grant `roles/run.invoker` |
| `422 Unprocessable Entity` | Your JSON is missing a field or has a bad value (e.g. `hour: 25`) | Read the `detail` in the response: FastAPI tells you which field |
| `Memory limit of 512 MiB exceeded` | A much bigger model than ours | `--memory 1Gi` |

## 🧹 Clean up

Doing **ML 4.5's Boss level today**? Skip this now; ML 4.5's clean-up deletes the service. Otherwise:

```bash
gcloud run services delete eta-api-$ME --region $REGION --quiet
gcloud artifacts docker images delete \
  $REGION-docker.pkg.dev/$PROJECT_ID/cloud-run-source-deploy/eta-api-$ME \
  --delete-tags --quiet
```

✅ **Check:** `gcloud run services list --region $REGION --filter="metadata.name=eta-api-$ME"` prints
nothing.

## 📌 You can now say

"I containerised a scikit-learn model behind a FastAPI service and deployed it to Cloud Run with
IAM-protected access, scale-to-zero and measured cold-start latency."
Maps to: *PMLE §4.1 Serving models (online inference, custom containers)* and *§4.2 Scaling online
model serving (latency vs cost trade-offs)*.

## Docs

Written without live doc access; uncertain items are marked ⚠️ VERIFY-ON-GCP and listed in
`../TESTING.md`.

- Deploy from source: https://cloud.google.com/run/docs/deploying-source-code
- Authenticating service-to-service / developers: https://cloud.google.com/run/docs/authenticating/developers
- Min instances and cold starts: https://cloud.google.com/run/docs/configuring/min-instances
- Startup CPU boost: https://cloud.google.com/run/docs/configuring/services/cpu#startup-boost
- Container runtime contract (`$PORT`): https://cloud.google.com/run/docs/container-contract
- Rollouts, tags and traffic: https://cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration
