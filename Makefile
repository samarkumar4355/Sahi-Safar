.PHONY: setup ingest dev test build docker-build clean

setup:
	@echo "Setting up Sahi Safar Python environment..."
	python3 -m venv backend/venv
	./backend/venv/bin/pip install --upgrade pip
	./backend/venv/bin/pip install -r backend/requirements.txt
	@echo "Installing frontend dependencies..."
	cd frontend && npm install
	@echo "Setup complete! Copy backend/.env.example to backend/.env and add your GOOGLE_API_KEY."

ingest:
	@echo "Ingesting Delhi-NCR GTFS data..."
	PYTHONPATH=. ./backend/venv/bin/python3 scripts/ingest_gtfs.py

dev-backend:
	PYTHONPATH=. ./backend/venv/bin/uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload

dev-frontend:
	cd frontend && npm run dev

test:
	@echo "Running backend test suite (Golden tests + Router + Gemma loop)..."
	PYTHONPATH=. ./backend/venv/bin/pytest backend/tests/ -v
	@echo "Validating frontend build & TypeScript..."
	cd frontend && npm run build

docker-build:
	docker build -t sahi-safar:latest .

clean:
	rm -rf backend/venv frontend/node_modules frontend/dist .pytest_cache
