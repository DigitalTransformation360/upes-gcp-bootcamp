FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# main.py + model.joblib (copied in from gs://upes-de-$ME-clean/models/eta/v1/ before deploying)
COPY . .

# Cloud Run tells the container which port to listen on through $PORT (8080 by default)
CMD exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}
