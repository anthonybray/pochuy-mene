# ---- Stage 1: build the React frontend ----
FROM node:22-slim AS frontend
WORKDIR /fe
COPY frontend/package*.json ./
RUN npm ci || npm install
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: FastAPI backend, serving the built frontend ----
FROM python:3.12-slim
WORKDIR /app

RUN pip install --no-cache-dir fastapi uvicorn pyyaml

# App code + data. BASE in backend/main.py resolves to /app, so the tree config
# and seed must sit at /app/config and /app/docs respectively.
COPY backend/ ./backend/
COPY config/ ./config/
COPY docs/seed-data.yaml ./docs/seed-data.yaml
COPY --from=frontend /fe/dist ./frontend/dist

EXPOSE 8000
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]