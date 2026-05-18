## Запуск бэкенда

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

## Запуск фронтенда

```bash
cd frontend
npm install
npm run dev
```
