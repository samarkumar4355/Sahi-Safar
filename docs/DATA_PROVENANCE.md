# Data Provenance & Anti-Hallucination Framework

In urban mobility apps, **accuracy and safety are paramount**. A commuting app that invents bus numbers or guesses fares is dangerous.

Sahi Safar implements a strict **Zero-Hallucination Guarantee**:
- Gemma 4 is used strictly for **intent understanding**, **tool calling**, **multimodal OCR vision**, and **grounded synthesis**.
- Every single fact (bus route numbers, metro lines, fares, timings, walking distances) is computed by the routing engine and official GTFS tables.

---

## 1. Provenance Badges Explained

Every figure displayed in the Sahi Safar UI carries an explicit badge:

| Badge | Provenance Meaning | Source |
|---|---|---|
| **Verified data** | Ground truth directly from official government gazettes, GTFS schedules, or DMRC fare matrices. | Delhi Metro Rail Corporation (DMRC) & Delhi Transport Corporation (DTC) Open Transit Data Portal. |
| **Estimate** | Deterministic heuristic computed with transparent, documented formulas. | Delhi Transport Department Auto-rickshaw Notification (₹30 first 1.5km + ₹11/km) & shared e-rickshaw last-mile standard. |
| **Demo** | Offline fixture used strictly when external network APIs are mocked for unit testing. | Local test fixture. |

---

## 2. Official Transit Data Sources & Licenses

### 1. Delhi Metro (DMRC) Network & Fare Matrix
- **Agency:** Delhi Metro Rail Corporation (DMRC)
- **Data:** 10 lines (Yellow, Blue, Red, Violet, Green, Pink, Magenta, Grey, Airport Express, Aqua Line), 280+ stations, track distance slabs.
- **Tariff Source:** Official DMRC Gazetted Tariff Notification (0-2km: ₹10, 2-5km: ₹20, 5-12km: ₹30, 12-21km: ₹40, 21-32km: ₹50, >32km: ₹60; with Sunday/Holiday and Smart Card 10% discounts).
- **License:** Public utility gazette data.

### 2. Delhi Transport Corporation (DTC) Buses
- **Agency:** Delhi Government Transport Department / Delhi Open Transit Data (OTD)
- **Data:** Key trunk and ring routes (534, 502, 615, 764, etc.) and stops.
- **Tariff Source:** Gazetted fare structure (Non-AC: ₹5/10/15; AC: ₹10/15/20/25; Free travel for women with Pink Ticket).
- **License:** Government of NCT of Delhi Open Transit Data License.

### 3. Pedestrian Concourse & Map Tiles
- **Base Map:** OpenStreetMap contributors (ODbL License).
- **Pedestrian Topology:** OSRM Foot Profile with Delhi street concourses.

---

## 3. Ride-Hailing Apps (Uber / Ola / Rapido)
- Sahi Safar **NEVER scrapes** ride-hailing platforms or presents fabricated quotes.
- Instead, official deep links are generated using documented URL schemes (`uber://`, `https://book.olacabs.com`, `https://rapido.bike`) prefilling the user's pickup and drop coordinates so users see live, guaranteed quotes directly in the respective official apps.
