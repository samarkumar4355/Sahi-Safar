# Contributing to Sahi Safar

We welcome contributions from engineers, transit enthusiasts, and designers across India and the global open-source community!

## How to Contribute
1. **Add Your City:** Check out [`docs/ADD_YOUR_CITY.md`](./docs/ADD_YOUR_CITY.md) to implement a `CityAdapter` for your city (Mumbai, Pune, Bengaluru, Kolkata, etc.).
2. **Improve Routing:** Help enhance graph algorithms, GTFS feed updates, or multi-modal transfer penalties.
3. **Frontend & Accessibility:** Improve WCAG AA screen reader support, voice animations, and PWA offline caching.
4. **DevOps:** Improve DigitalOcean deployment templates and automated CI pipelines.

## Development Workflow
```bash
# 1. Clone repository
git clone https://github.com/your-username/CitySathi.git
cd CitySathi

# 2. Run automated setup
make setup

# 3. Configure environment
cp backend/.env.example backend/.env
# Add your GOOGLE_API_KEY from https://aistudio.google.com

# 4. Ingest GTFS data
make ingest

# 5. Run tests
make test
```

## Pull Request Guidelines
- Always ensure all tests pass (`make test`).
- Never commit secrets or API keys.
- Preserve provenance badges on any new data fields.
- Write unit tests for new `CityAdapter` methods.
