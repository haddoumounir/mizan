# Build from the repository root, like the others.
FROM python:3.14-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY services/forecast/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY services/forecast/forecast.py services/forecast/main.py ./
USER nobody
EXPOSE 4200
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "4200", "--no-access-log"]
