import json
import math
import sqlite3
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple

import os
import tempfile

DB_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "delhi_transit.db"
if os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"):
    DB_PATH = Path(tempfile.gettempdir()) / "delhi_transit.db"

METRO_JSON_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "delhi_metro_network.json"
BUS_JSON_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "delhi_bus_routes.json"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great circle distance between two points in kilometres."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2.0) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2.0) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


class TransitDatabase:
    """In-memory or SQLite GTFS & Network Transit Database for Delhi-NCR."""

    def __init__(self, db_path: Optional[Path] = None):
        self.db_path = db_path or DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        with self._get_conn() as conn:
            cursor = conn.cursor()
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS metro_stations (
                id TEXT,
                name TEXT,
                line_id TEXT,
                line_name TEXT,
                line_color TEXT,
                lat REAL,
                lon REAL,
                interchanges TEXT,
                station_order INTEGER,
                PRIMARY KEY (id, line_id)
            )
            """)
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS bus_routes (
                route_number TEXT PRIMARY KEY,
                name TEXT,
                type TEXT,
                frequency_mins INTEGER
            )
            """)
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS bus_stops (
                stop_id TEXT,
                route_number TEXT,
                name TEXT,
                lat REAL,
                lon REAL,
                stop_sequence INTEGER,
                PRIMARY KEY (stop_id, route_number)
            )
            """)
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_metro_coords ON metro_stations (lat, lon)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_metro_name ON metro_stations (name)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_bus_stops_coords ON bus_stops (lat, lon)")
            conn.commit()

        # Seed data if tables are empty
        self.seed_if_empty()

    def seed_if_empty(self, force: bool = False):
        with self._get_conn() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM metro_stations")
            if (force or cursor.fetchone()[0] == 0) and METRO_JSON_PATH.exists():
                cursor.execute("DELETE FROM metro_stations")
                with open(METRO_JSON_PATH, "r", encoding="utf-8") as f:
                    metro_data = json.load(f)
                for line in metro_data.get("lines", []):
                    for idx, st in enumerate(line.get("stations", [])):
                        interchanges_str = ",".join(st.get("interchanges", []))
                        cursor.execute("""
                        INSERT OR REPLACE INTO metro_stations
                        (id, name, line_id, line_name, line_color, lat, lon, interchanges, station_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, (
                            st["id"],
                            st["name"],
                            line["id"],
                            line["name"],
                            line["color"],
                            st["lat"],
                            st["lon"],
                            interchanges_str,
                            idx
                        ))

            cursor.execute("SELECT COUNT(*) FROM bus_routes")
            if cursor.fetchone()[0] == 0 and BUS_JSON_PATH.exists():
                with open(BUS_JSON_PATH, "r", encoding="utf-8") as f:
                    bus_data = json.load(f)
                for route in bus_data.get("routes", []):
                    cursor.execute("""
                    INSERT OR REPLACE INTO bus_routes (route_number, name, type, frequency_mins)
                    VALUES (?, ?, ?, ?)
                    """, (
                        route["route_number"],
                        route["name"],
                        route.get("type", "Standard"),
                        route.get("frequency_mins", 15)
                    ))
                    for seq, stop in enumerate(route.get("stops", [])):
                        cursor.execute("""
                        INSERT OR REPLACE INTO bus_stops (stop_id, route_number, name, lat, lon, stop_sequence)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """, (
                            stop["id"],
                            route["route_number"],
                            stop["name"],
                            stop["lat"],
                            stop["lon"],
                            seq
                        ))
            conn.commit()

    def find_nearest_metro_stations(self, lat: float, lon: float, limit: int = 3) -> List[Dict[str, Any]]:
        with self._get_conn() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM metro_stations")
            rows = cursor.fetchall()

        stations_with_dist = []
        for r in rows:
            dist = haversine_km(lat, lon, r["lat"], r["lon"])
            stations_with_dist.append({
                "id": r["id"],
                "name": r["name"],
                "line_id": r["line_id"],
                "line_name": r["line_name"],
                "line_color": r["line_color"],
                "lat": r["lat"],
                "lon": r["lon"],
                "interchanges": r["interchanges"].split(",") if r["interchanges"] else [],
                "station_order": r["station_order"],
                "distance_km": round(dist, 2),
                "walk_duration_mins": max(1, round((dist / 4.8) * 60)),  # 4.8 km/h walking
            })

        stations_with_dist.sort(key=lambda s: s["distance_km"])
        # Deduplicate stations that appear on multiple lines for top list
        seen_names = set()
        deduped = []
        for st in stations_with_dist:
            if st["name"] not in seen_names:
                seen_names.add(st["name"])
                deduped.append(st)
                if len(deduped) >= limit:
                    break
        return deduped

    def find_nearest_bus_stops(self, lat: float, lon: float, limit: int = 3) -> List[Dict[str, Any]]:
        with self._get_conn() as conn:
            cursor = conn.cursor()
            cursor.execute("""
            SELECT s.*, r.name as route_title, r.frequency_mins 
            FROM bus_stops s 
            JOIN bus_routes r ON s.route_number = r.route_number
            """)
            rows = cursor.fetchall()

        stops_with_dist = []
        for r in rows:
            dist = haversine_km(lat, lon, r["lat"], r["lon"])
            stops_with_dist.append({
                "stop_id": r["stop_id"],
                "route_number": r["route_number"],
                "route_title": r["route_title"],
                "name": r["name"],
                "lat": r["lat"],
                "lon": r["lon"],
                "stop_sequence": r["stop_sequence"],
                "frequency_mins": r["frequency_mins"],
                "distance_km": round(dist, 2),
                "walk_duration_mins": max(1, round((dist / 4.8) * 60)),
            })

        stops_with_dist.sort(key=lambda s: s["distance_km"])
        seen_stops = set()
        deduped = []
        for s in stops_with_dist:
            key = (s["name"], s["route_number"])
            if key not in seen_stops:
                seen_stops.add(key)
                deduped.append(s)
                if len(deduped) >= limit:
                    break
        return deduped

    def find_station_by_query(self, query: str) -> Optional[Dict[str, Any]]:
        q = query.lower().strip()
        # Aliases mapping
        aliases = {
            "cp": "Rajiv Chowk (Connaught Place)",
            "connaught place": "Rajiv Chowk (Connaught Place)",
            "rajiv chowk": "Rajiv Chowk (Connaught Place)",
            "aiims": "AIIMS",
            "hauz khas": "Hauz Khas",
            "kashmere gate": "Kashmere Gate",
            "chandni chowk": "Chandni Chowk",
            "noida 18": "Noida Sector 18 (Atta Market)",
            "atta market": "Noida Sector 18 (Atta Market)",
            "botanical garden": "Botanical Garden",
            "dwarka 21": "Dwarka Sector 21",
            "ina": "Dilli Haat - INA",
            "dilli haat": "Dilli Haat - INA",
            "delhi university": "Vishwavidyalaya (Delhi University)",
            "du": "Vishwavidyalaya (Delhi University)",
            "central secretariat": "Central Secretariat",
            "lajpat nagar": "Lajpat Nagar",
            "nehru place": "Nehru Place",
        }

        target_name = aliases.get(q)

        with self._get_conn() as conn:
            cursor = conn.cursor()
            if target_name:
                cursor.execute("SELECT * FROM metro_stations WHERE name LIKE ? LIMIT 1", (f"%{target_name}%",))
                row = cursor.fetchone()
                if row:
                    return dict(row)

            # Fuzzy substring
            cursor.execute("SELECT * FROM metro_stations WHERE lower(name) LIKE ? OR lower(id) LIKE ? LIMIT 1", (f"%{q}%", f"%{q}%"))
            row = cursor.fetchone()
            if row:
                return dict(row)
        return None

    def get_stations_on_line(self, line_id: str) -> List[Dict[str, Any]]:
        with self._get_conn() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM metro_stations WHERE line_id = ? ORDER BY station_order ASC", (line_id,))
            return [dict(r) for r in cursor.fetchall()]

    def get_all_lines(self) -> List[str]:
        with self._get_conn() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT DISTINCT line_id FROM metro_stations")
            return [r[0] for r in cursor.fetchall()]


# Singleton instance
transit_db = TransitDatabase()
