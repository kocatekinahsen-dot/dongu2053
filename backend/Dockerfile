# DÖNGÜ2053 backend — basit üretim imajı (SQLite; kalıcı veri için DONGU_DATABASE_URL ile PostgreSQL verin)
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd -m dongu && chown -R dongu /app
USER dongu
EXPOSE 8000
CMD ["sh", "-c", "python -m app.cli setup && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
