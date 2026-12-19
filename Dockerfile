# Stage 1: Build React + TypeScript + Vite frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
# Empty VITE_API_URL makes the SPA call same-origin /api/* endpoints cleanly
ENV VITE_API_URL=""
RUN npm run build

# Stage 2: FastAPI + Scikit-learn + Qiskit Aer + built frontend SPA
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=7860 \
    QPULSE_ENV=production \
    QPULSE_HOST=0.0.0.0 \
    QPULSE_DB_PATH=/tmp/qpulse/qpulse.db \
    QPULSE_STATIC_DIR=/app/static

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

COPY backend/app ./app
COPY --from=frontend-builder /frontend/dist ./static

RUN mkdir -p /tmp/qpulse && chmod -R 777 /tmp/qpulse

EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
