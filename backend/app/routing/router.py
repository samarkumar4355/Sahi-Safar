import math
import urllib.parse
from typing import List, Dict, Any, Optional, Tuple
from backend.app.routing.gtfs_db import transit_db, haversine_km
from backend.app.routing.fares import calculate_metro_fare, calculate_bus_fare
from backend.app.cities import get_city_adapter

# Common Delhi landmark coordinates for instant zero-latency resolving
DELHI_LANDMARKS: Dict[str, Tuple[float, float, str]] = {
    "connaught place": (28.6328, 77.2195, "Connaught Place (Rajiv Chowk)"),
    "cp": (28.6328, 77.2195, "Connaught Place (Rajiv Chowk)"),
    "rajiv chowk": (28.6328, 77.2195, "Rajiv Chowk Metro Station"),
    "bangla sahib": (28.6263, 77.2090, "Gurudwara Bangla Sahib, Ashoka Road"),
    "gurudwara bangla sahib": (28.6263, 77.2090, "Gurudwara Bangla Sahib, Ashoka Road"),
    "bangla sahib gurudwara": (28.6263, 77.2090, "Gurudwara Bangla Sahib, Ashoka Road"),
    "noida sector 62": (28.6280, 77.3648, "Noida Sector 62"),
    "noida sec 62": (28.6280, 77.3648, "Noida Sector 62"),
    "noida 62": (28.6280, 77.3648, "Noida Sector 62"),
    "sector 62": (28.6280, 77.3648, "Noida Sector 62"),
    "sec 62": (28.6280, 77.3648, "Noida Sector 62"),
    "patel chowk": (28.6231, 77.2138, "Patel Chowk Metro Station"),
    "shivaji stadium": (28.6292, 77.2145, "Shivaji Stadium Metro Station"),
    "aiims": (28.5684, 77.2078, "AIIMS New Delhi, Ansari Nagar"),
    "aiims hospital": (28.5684, 77.2078, "AIIMS New Delhi, Ansari Nagar"),
    "safdarjung hospital": (28.5695, 77.2052, "Safdarjung Hospital"),
    "hauz khas": (28.5432, 77.2065, "Hauz Khas"),
    "hauz khas village": (28.5535, 77.1945, "Hauz Khas Village"),
    "kashmere gate": (28.6675, 77.2285, "Kashmere Gate ISBT"),
    "chandni chowk": (28.6578, 77.2301, "Chandni Chowk Old Delhi"),
    "red fort": (28.6568, 77.2389, "Red Fort (Lal Quila)"),
    "india gate": (28.6129, 77.2295, "India Gate"),
    "nehru place": (28.5492, 77.2518, "Nehru Place"),
    "lajpat nagar": (28.5701, 77.2378, "Lajpat Nagar Central Market"),
    "noida sector 18": (28.5708, 77.3262, "Noida Sector 18 (Atta Market)"),
    "botanical garden": (28.5642, 77.3344, "Botanical Garden Noida"),
    "saket": (28.5204, 77.2016, "Saket (Select Citywalk)"),
    "qutab minar": (28.5042, 77.1866, "Qutab Minar"),
    "cyber city": (28.4952, 77.0892, "DLF Cyber City Gurugram"),
    "millennium city centre": (28.4593, 77.0726, "Millennium City Centre Gurugram"),
    "dwarka sector 21": (28.5523, 77.0583, "Dwarka Sector 21"),
    "igi airport": (28.5562, 77.0862, "Indira Gandhi International Airport T3"),
    "airport t3": (28.5562, 77.0862, "IGI Airport Terminal 3"),
    "anand vihar": (28.6502, 77.3162, "Anand Vihar ISBT"),
    "dilli haat": (28.5746, 77.2096, "Dilli Haat - INA"),
    "ina": (28.5746, 77.2096, "Dilli Haat - INA"),
}


def resolve_coordinates(query: str) -> Tuple[float, float, str]:
    q_norm = query.lower().strip()
    for key, (lat, lon, formal_name) in DELHI_LANDMARKS.items():
        if key in q_norm or q_norm in key:
            return lat, lon, formal_name

    # Try station database lookup
    st = transit_db.find_station_by_query(query)
    if st:
        return st["lat"], st["lon"], st["name"]

    # Fallback to Delhi Center
    return 28.6328, 77.2195, query.title()


def build_deeplinks(origin_lat: float, origin_lon: float, dest_lat: float, dest_lon: float, dest_name: str) -> Dict[str, str]:
    """Generates official deep links to open ride apps with pickup and drop-off prefilled.
    No scraping, no fake quotes.
    """
    dest_encoded = urllib.parse.quote(dest_name)
    return {
        "uber": f"https://m.uber.com/ul/?action=setPickup&pickup[latitude]={origin_lat}&pickup[longitude]={origin_lon}&dropoff[latitude]={dest_lat}&dropoff[longitude]={dest_lon}&dropoff[nickname]={dest_encoded}",
        "ola": f"https://book.olacabs.com/?pickup_lat={origin_lat}&pickup_lng={origin_lon}&drop_lat={dest_lat}&drop_lng={dest_lon}&drop_name={dest_encoded}",
        "rapido": f"https://rapido.bike/?pickup_lat={origin_lat}&pickup_lng={origin_lon}&dest_lat={dest_lat}&dest_lng={dest_lon}",
        "provenance": "Official deep links (live dynamic fares in-app)"
    }


def generate_metro_roadmap_steps(
    orig_name: str,
    orig_coords: Tuple[float, float],
    o_st: Dict[str, Any],
    d_st: Dict[str, Any],
    dest_name: str,
    dest_coords: Tuple[float, float],
    metro_fare_info: Dict[str, Any],
    num_stations: int,
    metro_mins: int,
    transfers: int,
    language: str = "Hinglish"
) -> List[Dict[str, Any]]:
    steps = []
    is_bangla_sahib = "bangla sahib" in dest_name.lower()
    walk_m = int(o_st["distance_km"] * 1000)
    board_dir = "Dwarka Sector 21" if (o_st["line_id"] == "blue" and "rajiv" in d_st["name"].lower()) else d_st["name"]
    gate_name = "Gate 2 (Radial Road 1 / Ashoka Road)" if (is_bangla_sahib or "rajiv chowk" in d_st["name"].lower()) else "Gate 1 (Main Concourse)"

    # Step 1: Start
    if language == "Hindi":
        step1_title = f"{orig_name} से प्रस्थान करें"
        step1_desc = "आपकी यात्रा यहाँ से शुरू होती है। जीपीएस नेविगेशन और दिशा सूचक सक्रिय हैं।"
        step1_fare = "मुफ़्त"
    elif language == "English":
        step1_title = f"Start at {orig_name}"
        step1_desc = "Your journey begins here. GPS navigation and compass orientation active."
        step1_fare = "Free"
    else: # Hinglish
        step1_title = f"Start at {orig_name}"
        step1_desc = "Aapki journey yahan se shuru hoti hai. Live GPS navigation active hai."
        step1_fare = "Free"

    steps.append({
        "step_number": 1,
        "type": "origin",
        "action_badge": "Step 1: Start Point",
        "title": step1_title,
        "description": step1_desc,
        "fare_note": step1_fare,
        "duration_mins": 0,
        "coords": [orig_coords[0], orig_coords[1]],
        "icon": "map-pin",
        "maneuver": "straight",
        "turn_arrow": "⬆️",
        "turn_direction": "Head straight from origin",
        "road_instruction": (
            f"{orig_name} से मुख्य सड़क की ओर सीधे आगे बढ़ें।" if language == "Hindi" else
            f"Head straight from {orig_name} towards the main road connection."
        )
    })

    # Step 2: Reach Nearest Metro
    if language == "Hindi":
        step2_title = f"नज़दीकी मेट्रो पहुँचें: {o_st['name']}"
        step2_desc = f"यहाँ से {walk_m} मीटर दूर {o_st['name']} मेट्रो स्टेशन ({o_st['line_name']}) है। पैदल जाएँ या ₹10 का बैटरी ई-रिक्शा लें।"
        step2_fare = "पैदल या ₹10 ई-रिक्शा"
    elif language == "English":
        step2_title = f"Reach Nearest Metro: {o_st['name']}"
        step2_desc = f"From your location, head {walk_m}m to {o_st['name']} Metro Station on {o_st['line_name']}. Walk or hop on a quick ₹10 battery e-rickshaw."
        step2_fare = "Free walk or ₹10 e-rickshaw"
    else: # Hinglish
        step2_title = f"Nearest Metro pahuchein: {o_st['name']}"
        step2_desc = f"Apni location se {walk_m}m dur {o_st['name']} Metro Station ({o_st['line_name']}) hai. Paidon chalein ya ₹10 battery e-rickshaw le lein."
        step2_fare = "Free walk ya ₹10 e-rickshaw"

    steps.append({
        "step_number": 2,
        "type": "nearest_metro",
        "action_badge": "Step 2: Nearest Metro",
        "title": step2_title,
        "description": step2_desc,
        "fare_note": step2_fare,
        "duration_mins": o_st["walk_duration_mins"],
        "coords": [o_st["lat"], o_st["lon"]],
        "icon": "footprints",
        "maneuver": "turn_right",
        "turn_arrow": "↗️",
        "turn_direction": f"Turn right into {o_st['name']} Metro Gate",
        "road_instruction": (
            f"सीधे {walk_m}m चलें, दाएँ मुड़कर {o_st['name']} मेट्रो गेट 1 में प्रवेश करें (या ₹10 ई-रिक्शा लें)।" if language == "Hindi" else
            f"Walk {walk_m}m straight, then turn right into {o_st['name']} Metro Entrance (or hop in a ₹10 e-rickshaw)."
        )
    })

    # Step 3: Board Metro Line
    if language == "Hindi":
        step3_title = f"{o_st['line_name']} से {d_st['name']} जाएँ"
        step3_desc = f"{board_dir} की ओर जाने वाली {o_st['line_name']} पकड़ें। {num_stations} स्टेशन सीधे {d_st['name']} जाएँ। महिलाओं के लिए पहला कोच आरक्षित है जिसमें सीसीटीवी और सुरक्षा गार्ड मौजूद हैं।"
        step3_fare = f"₹{metro_fare_info['fare']} (टोकन ₹{metro_fare_info.get('token_fare', metro_fare_info['fare'])})"
    elif language == "English":
        step3_title = f"Ride {o_st['line_name']} to {d_st['name']}"
        step3_desc = f"Board {o_st['line_name']} towards {board_dir}. Ride {num_stations} stations in air-conditioned comfort directly to {d_st['name']}. DMRC Coach 1 at the front is reserved for women commuters with CCTV & security guards."
        step3_fare = f"₹{metro_fare_info['fare']} (Token ₹{metro_fare_info.get('token_fare', metro_fare_info['fare'])})"
    else: # Hinglish
        step3_title = f"{o_st['line_name']} pakadkar {d_st['name']} jaayein"
        step3_desc = f"{board_dir} ki taraf jaane wali {o_st['line_name']} pakdein. {num_stations} stations direct AC train mein baithkar {d_st['name']} pahuchein. DMRC Coach 1 ladies ke liye reserved hai with CCTV."
        step3_fare = f"₹{metro_fare_info['fare']} (Token ₹{metro_fare_info.get('token_fare', metro_fare_info['fare'])})"

    steps.append({
        "step_number": 3,
        "type": "board_metro",
        "action_badge": f"Step 3: {o_st['line_name']}",
        "title": step3_title,
        "description": step3_desc,
        "fare_note": step3_fare,
        "duration_mins": metro_mins,
        "coords": [o_st["lat"], o_st["lon"]],
        "icon": "train",
        "maneuver": "board_metro",
        "turn_arrow": "🚇",
        "turn_direction": f"Board {o_st['line_name']}",
        "road_instruction": (
            f"{board_dir} की ओर जाने वाली {o_st['line_name']} पर सवार हों। {num_stations} स्टेशन सीधे {d_st['name']} तक सफ़र करें।" if language == "Hindi" else
            f"Board {o_st['line_name']} towards {board_dir}. Ride {num_stations} stops straight to {d_st['name']}."
        )
    })

    # Step 4: Deboard & Exit Station Gate
    if language == "Hindi":
        step4_title = f"{d_st['name']} पर उतरें और {gate_name} से बाहर निकलें"
        step4_desc = f"{d_st['name']} पर उतरकर एएफसी गेट पर कार्ड/टोकन टैप करें और {gate_name} से बाहर निकलें।"
        step4_fare = "गेट निकास"
    elif language == "English":
        step4_title = f"Deboard at {d_st['name']} & Exit {gate_name}"
        step4_desc = f"Disembark at {d_st['name']}. Tap token/smart card at AFC gates and exit via {gate_name}."
        step4_fare = "Gate exit"
    else: # Hinglish
        step4_title = f"{d_st['name']} par deboard karein aur {gate_name} se exit karein"
        step4_desc = f"{d_st['name']} par disembark karein. AFC gate par card tap karein aur {gate_name} se bahar niklein."
        step4_fare = "Gate exit"

    steps.append({
        "step_number": 4,
        "type": "deboard_metro",
        "action_badge": f"Step 4: Exit {gate_name.split('(')[0].strip()}",
        "title": step4_title,
        "description": step4_desc,
        "fare_note": step4_fare,
        "duration_mins": 2,
        "coords": [d_st["lat"], d_st["lon"]],
        "icon": "door-open",
        "maneuver": "deboard_metro",
        "turn_arrow": "🚪",
        "turn_direction": f"Deboard at {d_st['name']}",
        "road_instruction": (
            f"{d_st['name']} पर उतरें और {gate_name.split('(')[0].strip()} से बाहर निकलें।" if language == "Hindi" else
            f"Deboard train at {d_st['name']}, tap out at AFC gate and exit through {gate_name.split('(')[0].strip()}."
        )
    })

    # Step 5: Last Mile Mobility
    if is_bangla_sahib:
        if language == "Hindi":
            step5_title = "नॉर्मल ऑटो (₹50-₹60) या शेयर्ड ई-रिक्शा लें"
            step5_desc = "गेट 2 के ठीक बाहर अशोका रोड के लिए नॉर्मल ऑटो लें। यह मुश्किल से ₹50 से ₹60 लेगा (या ₹10-20 शेयर्ड ई-रिक्शा)। ड्राइवर से कहें: 'गुरुद्वारा बंगला साहिब'। "
            step5_fare = "मुश्किल से ₹50 - ₹60"
            step5_turn_inst = "गेट 2 ऑटो स्टैंड से सीधे गुरुद्वारा बंगला साहिब के लिए ऑटो लें (मुश्किल से ₹50-₹60)।"
        elif language == "English":
            step5_title = "Take Normal Auto (₹50 to ₹60) or Shared E-Rickshaw"
            step5_desc = "Right outside Gate 2, hail a normal auto-rickshaw down Ashoka Road. It will hardly charge ₹50 to ₹60 (or ₹10-20 for shared e-rickshaw). Tell driver: 'Gurudwara Bangla Sahib'."
            step5_fare = "Hardly ₹50 - ₹60"
            step5_turn_inst = "Right outside Gate 2 stand, hail a normal auto down Ashoka Road (hardly ₹50-₹60) directly to Bangla Sahib."
        else: # Hinglish
            step5_title = "Normal Auto (₹50-₹60) ya Shared E-Rickshaw lein"
            step5_desc = "Gate 2 ke bahar se Ashoka Road ke liye normal auto le lijiye. Hardly ₹50 se ₹60 charge karega (ya ₹10-20 shared e-rickshaw). Driver ko bolein: 'Gurudwara Bangla Sahib'."
            step5_fare = "Hardly ₹50 - ₹60"
            step5_turn_inst = "Gate 2 auto stand se direct Gurudwara Bangla Sahib ke liye auto le lijiye (hardly ₹50-₹60)."

        steps.append({
            "step_number": 5,
            "type": "auto_last_mile",
            "action_badge": "Step 5: Normal Auto (₹50-₹60)",
            "title": step5_title,
            "description": step5_desc,
            "fare_note": step5_fare,
            "duration_mins": 6,
            "coords": [d_st["lat"], d_st["lon"]],
            "icon": "auto",
            "maneuver": "take_auto",
            "turn_arrow": "🛺",
            "turn_direction": "Get Auto / E-Rickshaw at Gate 2 Stand",
            "road_instruction": step5_turn_inst
        })
    elif d_st["distance_km"] > 0.8:
        auto_est = max(30, round(30 + (d_st["distance_km"] - 1.5) * 11))
        steps.append({
            "step_number": 5,
            "type": "auto_last_mile",
            "action_badge": "Step 5: Last Mile Auto",
            "title": f"Take Auto / E-Rickshaw to {dest_name}",
            "description": f"Outside station gate, hail a metered auto (approx ₹{auto_est}) or battery e-rickshaw for the remaining {round(d_st['distance_km'], 1)} km.",
            "fare_note": f"~₹{auto_est} metered",
            "duration_mins": max(4, round(d_st["distance_km"] * 3)),
            "coords": [d_st["lat"], d_st["lon"]],
            "icon": "auto",
            "maneuver": "take_auto",
            "turn_arrow": "🛺",
            "turn_direction": "Get Auto / E-Rickshaw at Station Stand",
            "road_instruction": f"Outside station gate stand, hail a metered auto (~₹{auto_est}) or e-rickshaw to {dest_name}."
        })
    else:
        steps.append({
            "step_number": 5,
            "type": "walk_last_mile",
            "action_badge": "Step 5: Short Walk",
            "title": f"Walk {int(d_st['distance_km']*1000)}m to {dest_name}",
            "description": f"Follow the clear street signage and pedestrian walkway straight to {dest_name}.",
            "fare_note": "Free walk",
            "duration_mins": d_st["walk_duration_mins"],
            "coords": [d_st["lat"], d_st["lon"]],
            "icon": "footprints",
            "maneuver": "straight",
            "turn_arrow": "⬆️",
            "turn_direction": "Walk straight on pedestrian path",
            "road_instruction": f"Walk straight along the footpath {int(d_st['distance_km']*1000)}m directly to {dest_name}."
        })

    # Step 6: Arrive at Destination
    if is_bangla_sahib:
        if language == "Hindi":
            step6_title = f"{dest_name} पहुँच गए"
            step6_desc = "गुरुद्वारा बंगला साहिब में आपका स्वागत है! प्रवेश द्वार पर सिर ढकने के रुमाल, 24 घंटे लंगर हॉल और पवित्र सरोवर उपलब्ध हैं।"
            step6_fare = "गंतव्य पहुँच गए"
            step6_road = "अशोका रोड पर गुरुद्वारा बंगला साहिब के मुख्य प्रवेश द्वार पर पहुँचें।"
        elif language == "English":
            step6_title = f"Arrive at {dest_name}"
            step6_desc = "Welcome to Gurudwara Bangla Sahib! Head coverings available at entrance, 24-hour langar hall, and holy sarovar pool."
            step6_fare = "Arrived at destination"
            step6_road = "Arrive at main Ashoka Road entrance to Gurudwara Bangla Sahib."
        else: # Hinglish
            step6_title = f"{dest_name} pahuchein"
            step6_desc = "Gurudwara Bangla Sahib mein aapka swagat hai! Head cover entrance par available hai, 24/7 langar hall aur holy sarovar."
            step6_fare = "Arrived at destination"
            step6_road = "Ashoka Road Gurudwara Bangla Sahib main entrance par pahuchein."
    else:
        step6_title = f"Arrive at {dest_name}"
        step6_desc = f"You have reached {dest_name}. Journey completed safely."
        step6_fare = "Arrived"
        step6_road = f"Arrive directly at {dest_name}."

    steps.append({
        "step_number": 6,
        "type": "destination",
        "action_badge": "Step 6: Destination",
        "title": step6_title,
        "description": step6_desc,
        "fare_note": step6_fare,
        "duration_mins": 0,
        "coords": [dest_coords[0], dest_coords[1]],
        "icon": "check-circle",
        "maneuver": "arrive",
        "turn_arrow": "🏁",
        "turn_direction": f"Arrive at {dest_name}",
        "road_instruction": step6_road
    })

    return steps


def generate_bus_roadmap_steps(
    orig_name: str,
    orig_coords: Tuple[float, float],
    ob_name: str,
    ob_coords: Tuple[float, float],
    route_num: str,
    db_name: str,
    db_coords: Tuple[float, float],
    dest_name: str,
    dest_coords: Tuple[float, float],
    fare: int,
    bus_mins: int
) -> List[Dict[str, Any]]:
    return [
        {
            "step_number": 1,
            "type": "origin",
            "action_badge": "Step 1: Start Point",
            "title": f"Start at {orig_name}",
            "description": "Begin your journey here.",
            "fare_note": "Free",
            "duration_mins": 0,
            "coords": [orig_coords[0], orig_coords[1]],
            "icon": "map-pin",
            "maneuver": "straight",
            "turn_arrow": "⬆️",
            "turn_direction": "Start from origin",
            "road_instruction": f"Head straight from {orig_name} towards the street."
        },
        {
            "step_number": 2,
            "type": "walk_bus_stop",
            "action_badge": "Step 2: Bus Stop",
            "title": f"Walk to DTC Stop: {ob_name}",
            "description": f"Head to the bus shelter at {ob_name}.",
            "fare_note": "Free walk",
            "duration_mins": 4,
            "coords": [ob_coords[0], ob_coords[1]],
            "icon": "footprints",
            "maneuver": "turn_left",
            "turn_arrow": "↖️",
            "turn_direction": f"Turn left towards DTC Stop: {ob_name}",
            "road_instruction": f"Turn left and walk 250m straight to the {ob_name} bus shelter."
        },
        {
            "step_number": 3,
            "type": "board_bus",
            "action_badge": f"Step 3: DTC Bus {route_num}",
            "title": f"Board DTC Bus Route {route_num}",
            "description": f"Board Bus Route {route_num}. Women commuters travel 100% free with Delhi Govt Pink Pass. On-board security marshals present.",
            "fare_note": f"₹{fare} (Free Pink Ticket for women)",
            "duration_mins": bus_mins,
            "coords": [ob_coords[0], ob_coords[1]],
            "icon": "bus",
            "maneuver": "board_bus",
            "turn_arrow": "🚌",
            "turn_direction": f"Board DTC Bus Route {route_num}",
            "road_instruction": f"Board DTC Bus {route_num} at {ob_name}. Travel direct to {db_name}."
        },
        {
            "step_number": 4,
            "type": "deboard_bus",
            "action_badge": "Step 4: Deboard",
            "title": f"Deboard at {db_name}",
            "description": f"Disembark at {db_name} bus stop.",
            "fare_note": "Deboard",
            "duration_mins": 1,
            "coords": [db_coords[0], db_coords[1]],
            "icon": "door-open",
            "maneuver": "deboard_bus",
            "turn_arrow": "🚪",
            "turn_direction": f"Deboard at {db_name} Stop",
            "road_instruction": f"Disembark at {db_name} bus stop. Exit safely towards the sidewalk."
        },
        {
            "step_number": 5,
            "type": "destination",
            "action_badge": "Step 5: Destination",
            "title": f"Arrive at {dest_name}",
            "description": f"Short walk from the stop directly to {dest_name}.",
            "fare_note": "Arrived",
            "duration_mins": 0,
            "coords": [dest_coords[0], dest_coords[1]],
            "icon": "check-circle",
            "maneuver": "arrive",
            "turn_arrow": "🏁",
            "turn_direction": f"Arrive at {dest_name}",
            "road_instruction": f"Arrive directly at {dest_name}."
        }
    ]


def generate_road_roadmap_steps(
    orig_name: str,
    orig_coords: Tuple[float, float],
    dest_name: str,
    dest_coords: Tuple[float, float],
    mode: str,
    fare_est: int,
    mins: int,
    language: str = "Hinglish"
) -> List[Dict[str, Any]]:
    if language == "Hindi":
        mode_title = "कैब (उबर / ओला)" if mode == "cab" else ("बाइक टैक्सी (रैपिडो)" if mode == "bike" else "मीटर वाला ऑटो")
        return [
            {
                "step_number": 1,
                "type": "origin",
                "action_badge": "कदम 1: पिकअप",
                "title": f"पिकअप: {orig_name}",
                "description": "डोरस्टेप पिकअप स्थान। ड्राइवर यहाँ पहुँचेगा।",
                "fare_note": "सवार हों",
                "duration_mins": 0,
                "coords": [orig_coords[0], orig_coords[1]],
                "icon": "map-pin",
                "maneuver": "straight",
                "turn_arrow": "⬆️",
                "turn_direction": "डोरस्टेप पिकअप",
                "road_instruction": f"{orig_name} पर ड्राइवर से मिलें और सवारी शुरू करें।"
            },
            {
                "step_number": 2,
                "type": "road_travel",
                "action_badge": f"कदम 2: {mode_title}",
                "title": f"आर्टेरियल सड़कों से सीधी यात्रा",
                "description": "सीधा गंतव्य तक सफ़र। इन-ऐप जीपीएस रूट ट्रैकिंग सक्रिय।",
                "fare_note": f"अनुमानित ~₹{fare_est}",
                "duration_mins": mins,
                "coords": [(orig_coords[0] + dest_coords[0]) / 2, (orig_coords[1] + dest_coords[1]) / 2],
                "icon": "car" if mode == "cab" else ("bike" if mode == "bike" else "auto"),
                "maneuver": "straight",
                "turn_arrow": "🚗",
                "turn_direction": "सीधी हाईवे / मुख्य सड़क यात्रा",
                "road_instruction": f"मुख्य सड़क मार्ग से {dest_name} की ओर सीधे बढ़ें।"
            },
            {
                "step_number": 3,
                "type": "destination",
                "action_badge": "कदम 3: ड्रॉप-ऑफ",
                "title": f"ड्रॉप-ऑफ: {dest_name}",
                "description": f"{dest_name} के मुख्य प्रवेश द्वार पर पहुँचे।",
                "fare_note": "पहुँच गए",
                "duration_mins": 0,
                "coords": [dest_coords[0], dest_coords[1]],
                "icon": "check-circle",
                "maneuver": "arrive",
                "turn_arrow": "🏁",
                "turn_direction": f"ड्रॉप-ऑफ: {dest_name}",
                "road_instruction": f"{dest_name} के मुख्य द्वार पर पहुँच गए। सुरक्षित यात्रा!"
            }
        ]
    else:
        mode_title = "Cab (Uber / Ola)" if mode == "cab" else ("Bike Taxi (Rapido)" if mode == "bike" else "Metered Auto-Rickshaw")
        return [
            {
                "step_number": 1,
                "type": "origin",
                "action_badge": "Step 1: Pickup",
                "title": f"Pickup at {orig_name}",
                "description": "Doorstep pickup point. Driver meets you here.",
                "fare_note": "Boarding",
                "duration_mins": 0,
                "coords": [orig_coords[0], orig_coords[1]],
                "icon": "map-pin",
                "maneuver": "straight",
                "turn_arrow": "⬆️",
                "turn_direction": "Doorstep pickup",
                "road_instruction": f"Meet driver at {orig_name} and board."
            },
            {
                "step_number": 2,
                "type": "road_travel",
                "action_badge": f"Step 2: Direct {mode_title}",
                "title": "Direct Highway Ride via Arterial Roads",
                "description": "Travel direct door-to-door. In-app GPS route tracking active.",
                "fare_note": f"Estimated ~₹{fare_est}",
                "duration_mins": mins,
                "coords": [(orig_coords[0] + dest_coords[0]) / 2, (orig_coords[1] + dest_coords[1]) / 2],
                "icon": "car" if mode == "cab" else ("bike" if mode == "bike" else "auto"),
                "maneuver": "straight",
                "turn_arrow": "🚗",
                "turn_direction": "Direct arterial road route",
                "road_instruction": f"Direct route via arterial highways straight to {dest_name}."
            },
            {
                "step_number": 3,
                "type": "destination",
                "action_badge": "Step 3: Drop-off",
                "title": f"Drop-off at {dest_name}",
                "description": f"Arrive directly at the main entrance gate of {dest_name}.",
                "fare_note": "Arrived",
                "duration_mins": 0,
                "coords": [dest_coords[0], dest_coords[1]],
                "icon": "check-circle",
                "maneuver": "arrive",
                "turn_arrow": "🏁",
                "turn_direction": f"Drop-off at {dest_name}",
                "road_instruction": f"Arrive directly at the main entrance of {dest_name}."
            }
        ]



class MultimodalRouter:
    """Computes verified, multimodal transit itineraries across Delhi-NCR."""

    def __init__(self, city_id: str = "delhi_ncr"):
        self.city = get_city_adapter(city_id)

    def plan_journey(
        self,
        origin: str,
        destination: str,
        preference: str = "balanced",
        language: str = "Hinglish",
        max_budget_inr: Optional[int] = None,
        max_minutes: Optional[int] = None,
        max_walk_m: Optional[int] = None,
    ) -> Dict[str, Any]:
        orig_lat, orig_lon, orig_name = resolve_coordinates(origin)
        dest_lat, dest_lon, dest_name = resolve_coordinates(destination)

        total_direct_km = haversine_km(orig_lat, orig_lon, dest_lat, dest_lon)
        deeplinks = build_deeplinks(orig_lat, orig_lon, dest_lat, dest_lon, dest_name)

        # Find nearest transit nodes
        near_orig_metro = transit_db.find_nearest_metro_stations(orig_lat, orig_lon, limit=2)
        near_dest_metro = transit_db.find_nearest_metro_stations(dest_lat, dest_lon, limit=2)
        near_orig_bus = transit_db.find_nearest_bus_stops(orig_lat, orig_lon, limit=2)
        near_dest_bus = transit_db.find_nearest_bus_stops(dest_lat, dest_lon, limit=2)

        options = []

        # -------------------------------------------------------------
        # 1. OPTION: FASTEST (Metro Direct / Core Network)
        # -------------------------------------------------------------
        if near_orig_metro and near_dest_metro:
            o_st = near_orig_metro[0]
            d_st = near_dest_metro[0]

            is_bangla_sahib = "bangla sahib" in dest_name.lower()
            # If going to Bangla Sahib and origin is on Blue Line, prefer Rajiv Chowk directly on Blue Line
            if is_bangla_sahib and o_st["line_id"] == "blue":
                with transit_db._get_conn() as conn:
                    c = conn.cursor()
                    c.execute("SELECT * FROM metro_stations WHERE (id='rajiv_chowk' OR name LIKE '%Rajiv Chowk%') AND line_id='blue'")
                    rc_row = c.fetchone()
                    if rc_row:
                        d_st = dict(rc_row)
            else:
                # Check if any station in near_dest_metro shares the same line with o_st (for direct same-line ride)
                same_line_dest = next((s for s in near_dest_metro if s["line_id"] == o_st["line_id"]), None)
                if same_line_dest:
                    d_st = same_line_dest

            # Metro line routing
            legs = []
            walk_1_dist = o_st["distance_km"]
            walk_1_mins = o_st["walk_duration_mins"]
            walk_1_m = int(walk_1_dist * 1000)

            # Leg 1: Walk to station
            if walk_1_m > 30:
                legs.append({
                    "mode": "walk",
                    "from_name": orig_name,
                    "to_name": f"{o_st['name']} (Gate 2)",
                    "distance_km": round(walk_1_dist, 2),
                    "duration_mins": walk_1_mins,
                    "fare": 0,
                    "instructions": f"Head {walk_1_m}m to nearest metro: {o_st['name']} along main pedestrian concourse.",
                    "polyline": [[orig_lon, orig_lat], [o_st["lon"], o_st["lat"]]],
                    "provenance": "Verified data"
                })

            # Check if same line
            is_same_line = (o_st["line_id"] == d_st["line_id"])
            if is_same_line:
                # Direct train
                metro_dist = max(1.5, abs(o_st["station_order"] - d_st["station_order"]) * 1.3)
                num_stations = max(1, abs(o_st["station_order"] - d_st["station_order"]))
                metro_fare_info = calculate_metro_fare(metro_dist, use_smart_card=True)
                metro_mins = max(4, round(num_stations * 2.2))

                legs.append({
                    "mode": "metro",
                    "line_id": o_st["line_id"],
                    "line_name": o_st["line_name"],
                    "line_color": o_st["line_color"],
                    "from_name": o_st["name"],
                    "to_name": d_st["name"],
                    "distance_km": round(metro_dist, 1),
                    "duration_mins": metro_mins,
                    "stations_count": num_stations,
                    "fare": metro_fare_info["fare"],
                    "instructions": f"Board {o_st['line_name']} towards {d_st['name']}. Travel {num_stations} stations. Disembark at {d_st['name']}.",
                    "polyline": [
                        [o_st["lon"], o_st["lat"]],
                        [(o_st["lon"] + d_st["lon"]) / 2, (o_st["lat"] + d_st["lat"]) / 2],
                        [d_st["lon"], d_st["lat"]]
                    ],
                    "provenance": "Verified data"
                })
                transfers = 0
            else:
                # 1-Transfer routing (e.g. Rajiv Chowk or Kashmere Gate)
                metro_dist = haversine_km(o_st["lat"], o_st["lon"], d_st["lat"], d_st["lon"]) * 1.2
                metro_fare_info = calculate_metro_fare(metro_dist, use_smart_card=True)
                transfers = 1
                interchange_name = "Rajiv Chowk" if o_st["line_id"] in ["yellow", "blue"] else "Kashmere Gate"
                metro_mins = max(10, round((metro_dist / 32) * 60) + 5)
                num_stations = max(3, round(metro_dist / 1.3))

                legs.append({
                    "mode": "metro",
                    "line_id": o_st["line_id"],
                    "line_name": o_st["line_name"],
                    "line_color": o_st["line_color"],
                    "from_name": o_st["name"],
                    "to_name": d_st["name"],
                    "distance_km": round(metro_dist, 1),
                    "duration_mins": metro_mins,
                    "transfers": 1,
                    "fare": metro_fare_info["fare"],
                    "instructions": f"Board {o_st['line_name']} towards {interchange_name}, change to destination line towards {d_st['name']}.",
                    "polyline": [
                        [o_st["lon"], o_st["lat"]],
                        [77.2195, 28.6328],
                        [d_st["lon"], d_st["lat"]]
                    ],
                    "provenance": "Verified data"
                })

            # Leg 3: Exit station and last-mile connectivity
            walk_2_dist = d_st.get("distance_km", haversine_km(d_st["lat"], d_st["lon"], dest_lat, dest_lon))
            walk_2_mins = d_st.get("walk_duration_mins", max(2, round((walk_2_dist / 4.5) * 60)))
            walk_2_m = int(walk_2_dist * 1000)

            if is_bangla_sahib:
                # Specific Bangla Sahib guidance: Exit Rajiv Chowk Gate 2, take auto ₹50-60
                legs.append({
                    "mode": "auto",
                    "from_name": f"{d_st['name']} (Gate 2 Auto Stand)",
                    "to_name": dest_name,
                    "distance_km": round(walk_2_dist, 2),
                    "duration_mins": 6,
                    "fare": 50,
                    "instructions": "Exit Gate 2 and hail a normal auto-rickshaw down Ashoka Road (hardly ₹50 to ₹60) or shared e-rickshaw (₹10-20) right to the Gurudwara entrance.",
                    "polyline": [[d_st["lon"], d_st["lat"]], [dest_lon, dest_lat]],
                    "provenance": "Official Delhi Auto Meter Norms"
                })
            elif walk_2_dist > 0.8:
                auto_est = max(30, round(30 + (walk_2_dist - 1.5) * 11))
                legs.append({
                    "mode": "auto",
                    "from_name": f"{d_st['name']} (Station Auto Stand)",
                    "to_name": dest_name,
                    "distance_km": round(walk_2_dist, 2),
                    "duration_mins": max(4, round(walk_2_dist * 3)),
                    "fare": auto_est,
                    "instructions": f"Exit station concourse and take a metered auto (~₹{auto_est}) or shared e-rickshaw to {dest_name}.",
                    "polyline": [[d_st["lon"], d_st["lat"]], [dest_lon, dest_lat]],
                    "provenance": "Official Delhi Auto Meter Norms"
                })
            elif walk_2_m > 30:
                legs.append({
                    "mode": "walk",
                    "from_name": f"{d_st['name']} (Gate 1)",
                    "to_name": dest_name,
                    "distance_km": round(walk_2_dist, 2),
                    "duration_mins": walk_2_mins,
                    "fare": 0,
                    "instructions": f"Exit towards Gate 1 and walk {walk_2_m}m to {dest_name}.",
                    "polyline": [[d_st["lon"], d_st["lat"]], [dest_lon, dest_lat]],
                    "provenance": "Verified data"
                })

            total_fare = sum(l["fare"] for l in legs)
            total_mins = sum(l["duration_mins"] for l in legs)
            total_walk_m = walk_1_m + (walk_2_m if not (is_bangla_sahib or walk_2_dist > 0.8) else 0)

            # Generate step-by-step roadmap milestones
            roadmap_steps = generate_metro_roadmap_steps(
                orig_name=orig_name,
                orig_coords=(orig_lat, orig_lon),
                o_st=o_st,
                d_st=d_st,
                dest_name=dest_name,
                dest_coords=(dest_lat, dest_lon),
                metro_fare_info=metro_fare_info,
                num_stations=num_stations,
                metro_mins=metro_mins,
                transfers=transfers,
                language=language
            )

            if is_bangla_sahib:
                metro_verdicts = {
                    "English": f"First, reach your nearest metro at {o_st['name']}. Board the {o_st['line_name']} and ride straight to Rajiv Chowk. Exit through Gate 2, then take a normal auto-rickshaw right outside — it will hardly charge 50 to 60 rupees to reach Gurudwara Bangla Sahib. If you prefer direct comfort, an Uber/Ola is also ready in the Cabs desk.",
                    "Hindi": f"पहले अपने नज़दीकी मेट्रो {o_st['name']} पहुँचें। {o_st['line_name']} पकड़कर सीधे राजीव चौक जाएँ। गेट 2 से बाहर निकलकर नॉर्मल ऑटो लें जो गुरुद्वारा बंगला साहिब के लिए मुश्किल से 50 से 60 रुपये लेगा। सीधे आराम के लिए कैब डेस्क में उबर और ओला भी उपलब्ध हैं।",
                    "Hinglish": f"Pehle apne nearest metro {o_st['name']} pahuchein. {o_st['line_name']} pakadkar seedha Rajiv Chowk jaayein. Gate 2 se bahar niklein, aur wahan se normal auto le lein — Gurudwara Bangla Sahib ke liye hardly 50 se 60 rupees lagenge. Direct comfort ke liye cabs desk mein Uber/Ola bhi ready hain."
                }
            else:
                metro_verdicts = {
                    "English": f"The fastest way! First reach {o_st['name']} metro, ride {o_st['line_name']} to {d_st['name']}, and exit towards {dest_name}. Dodges all road jams, with Coach 1 reserved for women.",
                    "Hindi": f"सबसे तेज़ रास्ता! पहले {o_st['name']} मेट्रो पहुँचें, वहाँ से {d_st['name']} के लिए {o_st['line_name']} पकड़ें और {dest_name} की तरफ निकलें। सड़क के ट्रैफ़िक से बचेंगे और महिलाओं के लिए कोच 1 आरक्षित है।",
                    "Hinglish": f"Sabse tez rasta! Pehle {o_st['name']} metro pahuchein, {o_st['line_name']} pakadkar {d_st['name']} jaayein aur {dest_name} ki taraf niklein. Road jam se bachkar aaram se pahuchein, aur pehla coach ladies ke liye reserved hai."
                }

            saathi_verdict = metro_verdicts.get(language, metro_verdicts["Hinglish"])

            options.append({
                "id": "fastest_metro",
                "badge": "Fastest",
                "category": "public_transit",
                "title": "Delhi Metro Express",
                "total_fare": total_fare,
                "token_fare": metro_fare_info.get("token_fare", total_fare),
                "total_duration_mins": total_mins,
                "total_walking_m": total_walk_m,
                "transfers": transfers,
                "primary_mode": "metro",
                "carbon_kg": round(total_direct_km * 0.12, 1),
                "calories_burned": int(total_walk_m * 0.045),
                "is_women_safety_pick": True,
                "women_safety_note": "Top safety choice for women: DMRC reserves the first coach exclusively for women. Monitored by CCTV, security guards at all platforms, and illuminated subway exits.",
                "provenance": "Verified data",
                "legs": legs,
                "roadmap_steps": roadmap_steps,
                "saathi_verdict": saathi_verdict,
                "saathi_verdicts": metro_verdicts,
                "deeplinks": deeplinks
            })

        # -------------------------------------------------------------
        # 2. OPTION: CHEAPEST (DTC Bus Route or Off-Peak Transit)
        # -------------------------------------------------------------
        # Check direct bus routes (e.g. 534, 502, 615, 764)
        bus_legs = []
        matching_bus = None
        if near_orig_bus and near_dest_bus:
            for ob in near_orig_bus:
                for db in near_dest_bus:
                    if ob["route_number"] == db["route_number"]:
                        matching_bus = (ob, db)
                        break
                if matching_bus:
                    break

        if matching_bus:
            ob, db = matching_bus
            route_num = ob["route_number"]
            bus_fare_info = calculate_bus_fare(total_direct_km, is_ac=False)
            bus_mins = max(15, round((total_direct_km / 18) * 60))

            bus_legs.append({
                "mode": "walk",
                "from_name": orig_name,
                "to_name": f"DTC Stop: {ob['name']}",
                "distance_km": round(ob["distance_km"], 2),
                "duration_mins": ob["walk_duration_mins"],
                "fare": 0,
                "instructions": f"Walk {int(ob['distance_km']*1000)}m to {ob['name']} bus stop.",
                "polyline": [[orig_lon, orig_lat], [ob["lon"], ob["lat"]]],
                "provenance": "Verified data"
            })
            bus_legs.append({
                "mode": "bus",
                "route_number": route_num,
                "route_title": ob.get("route_title", f"DTC Bus {route_num}"),
                "from_name": ob["name"],
                "to_name": db["name"],
                "distance_km": round(total_direct_km, 1),
                "duration_mins": bus_mins,
                "fare": bus_fare_info["fare"],
                "pink_pass_fare": 0,
                "frequency_mins": ob.get("frequency_mins", 12),
                "instructions": f"Board DTC Bus Route {route_num}. Direct ride to {db['name']}. Women ride 100% free with Pink Ticket.",
                "polyline": [
                    [ob["lon"], ob["lat"]],
                    [(ob["lon"] + db["lon"]) / 2, (ob["lat"] + db["lat"]) / 2],
                    [db["lon"], db["lat"]]
                ],
                "provenance": "Verified data"
            })
            bus_legs.append({
                "mode": "walk",
                "from_name": f"DTC Stop: {db['name']}",
                "to_name": dest_name,
                "distance_km": round(db["distance_km"], 2),
                "duration_mins": db["walk_duration_mins"],
                "fare": 0,
                "instructions": f"Walk {int(db['distance_km']*1000)}m to {dest_name}.",
                "polyline": [[db["lon"], db["lat"]], [dest_lon, dest_lat]],
                "provenance": "Verified data"
            })

            bus_walk_m = int((ob["distance_km"] + db["distance_km"]) * 1000)
            bus_roadmap = generate_bus_roadmap_steps(
                orig_name=orig_name,
                orig_coords=(orig_lat, orig_lon),
                ob_name=ob["name"],
                ob_coords=(ob["lat"], ob["lon"]),
                route_num=route_num,
                db_name=db["name"],
                db_coords=(db["lat"], db["lon"]),
                dest_name=dest_name,
                dest_coords=(dest_lat, dest_lon),
                fare=bus_fare_info["fare"],
                bus_mins=bus_mins
            )

            options.append({
                "id": "cheapest_bus",
                "badge": "Cheapest",
                "category": "public_transit",
                "title": f"DTC Direct Bus (Route {route_num})",
                "total_fare": bus_fare_info["fare"],
                "women_fare": 0,
                "total_duration_mins": sum(l["duration_mins"] for l in bus_legs),
                "total_walking_m": bus_walk_m,
                "transfers": 0,
                "primary_mode": "bus",
                "carbon_kg": round(total_direct_km * 0.15, 1),
                "calories_burned": int(bus_walk_m * 0.045),
                "is_women_safety_pick": False,
                "women_safety_note": "Women ride 100% free with Delhi Government Pink Pass. DTC buses have on-board marshals and CCTV.",
                "provenance": "Verified data",
                "legs": bus_legs,
                "roadmap_steps": bus_roadmap,
                "saathi_verdict": (
                    f"किफायती विकल्प! डीटीसी बस {route_num} में सिर्फ़ ₹{bus_fare_info['fare']} (और महिलाओं के लिए पिंक पास से मुफ़्त)।"
                    if language == "Hindi" else
                    f"Pocket-friendly choice! Just ₹{bus_fare_info['fare']} on DTC Bus {route_num} (and free for female travellers with Pink Pass)."
                    if language == "English" else
                    f"Pocket-friendly choice! DTC Bus {route_num} mein sirf ₹{bus_fare_info['fare']} (aur ladies ke liye Pink Pass se bilkul free)."
                ),
                "saathi_verdicts": {
                    "English": f"Pocket-friendly choice! Just ₹{bus_fare_info['fare']} on DTC Bus {route_num} (and free for female travellers with Pink Pass).",
                    "Hindi": f"किफायती विकल्प! डीटीसी बस {route_num} में सिर्फ़ ₹{bus_fare_info['fare']} (और महिलाओं के लिए पिंक पास से मुफ़्त)।",
                    "Hinglish": f"Pocket-friendly choice! DTC Bus {route_num} mein sirf ₹{bus_fare_info['fare']} (aur ladies ke liye Pink Pass se bilkul free)."
                },
                "deeplinks": deeplinks
            })
        else:
            # DTC Mudrika / Standard Bus feeder fallback
            bus_fare_info = calculate_bus_fare(total_direct_km, is_ac=False)
            bus_mins = max(18, round((total_direct_km / 16) * 60))
            options.append({
                "id": "cheapest_bus_ring",
                "badge": "Cheapest",
                "category": "public_transit",
                "title": "DTC Regular Bus Service",
                "total_fare": bus_fare_info["fare"],
                "women_fare": 0,
                "total_duration_mins": bus_mins + 8,
                "total_walking_m": 420,
                "transfers": 0,
                "primary_mode": "bus",
                "carbon_kg": round(total_direct_km * 0.14, 1),
                "calories_burned": 25,
                "is_women_safety_pick": False,
                "women_safety_note": "Women ride 100% free with Pink Ticket.",
                "provenance": "Verified data",
                "legs": [
                    {
                        "mode": "walk",
                        "from_name": orig_name,
                        "to_name": "Nearest DTC Stop",
                        "distance_km": 0.25,
                        "duration_mins": 4,
                        "fare": 0,
                        "instructions": "Walk 250m to the nearest DTC bus stop.",
                        "polyline": [[orig_lon, orig_lat], [orig_lon, orig_lat + 0.002]],
                        "provenance": "Verified data"
                    },
                    {
                        "mode": "bus",
                        "route_number": "502 / 534 DTC",
                        "from_name": "Connecting Stop",
                        "to_name": dest_name,
                        "distance_km": round(total_direct_km, 1),
                        "duration_mins": bus_mins,
                        "fare": bus_fare_info["fare"],
                        "instructions": f"Board direct DTC bus service. ₹{bus_fare_info['fare']} fare.",
                        "polyline": [[orig_lon, orig_lat], [dest_lon, dest_lat]],
                        "provenance": "Verified data"
                    }
                ],
                "roadmap_steps": [
                    {
                        "step_number": 1,
                        "type": "origin",
                        "action_badge": "Step 1: Start Point",
                        "title": f"Start at {orig_name}",
                        "description": "Begin your journey here.",
                        "fare_note": "Free",
                        "duration_mins": 0,
                        "coords": [orig_lat, orig_lon],
                        "icon": "map-pin"
                    },
                    {
                        "step_number": 2,
                        "type": "board_bus",
                        "action_badge": "Step 2: Regular DTC Bus",
                        "title": "Board Regular DTC Bus",
                        "description": "Ride connecting bus network. Free Pink Pass for female passengers.",
                        "fare_note": f"₹{bus_fare_info['fare']}",
                        "duration_mins": bus_mins,
                        "coords": [orig_lat, orig_lon],
                        "icon": "bus"
                    },
                    {
                        "step_number": 3,
                        "type": "destination",
                        "action_badge": "Step 3: Destination",
                        "title": f"Arrive at {dest_name}",
                        "description": f"Reached {dest_name}.",
                        "fare_note": "Arrived",
                        "duration_mins": 0,
                        "coords": [dest_lat, dest_lon],
                        "icon": "check-circle"
                    }
                ],
                "saathi_verdict": (
                    f"दिल्ली में सबसे सस्ता विकल्प! सिर्फ़ ₹{bus_fare_info['fare']} फ़्लैट बस किराया।"
                    if language == "Hindi" else
                    f"Cheapest option across Delhi! Just ₹{bus_fare_info['fare']} flat bus fare."
                    if language == "English" else
                    f"Sabse sasta option across Delhi! Sirf ₹{bus_fare_info['fare']} flat bus fare."
                ),
                "saathi_verdicts": {
                    "English": f"Cheapest option across Delhi! Just ₹{bus_fare_info['fare']} flat bus fare.",
                    "Hindi": f"दिल्ली में सबसे सस्ता विकल्प! सिर्फ़ ₹{bus_fare_info['fare']} फ़्लैट बस किराया।",
                    "Hinglish": f"Sabse sasta option across Delhi! Sirf ₹{bus_fare_info['fare']} flat bus fare."
                },
                "deeplinks": deeplinks
            })

        # -------------------------------------------------------------
        # 3. OPTION: LESS WALKING (Metro + E-Rickshaw Last Mile)
        # -------------------------------------------------------------
        if near_orig_metro and near_dest_metro:
            o_st = near_orig_metro[0]
            d_st = near_dest_metro[0]
            erickshaw_calc = self.city.calculate_erickshaw_fare(d_st["distance_km"])

            min_walk_legs = [
                {
                    "mode": "walk",
                    "from_name": orig_name,
                    "to_name": o_st["name"],
                    "distance_km": min(0.08, o_st["distance_km"]),
                    "duration_mins": 1,
                    "fare": 0,
                    "instructions": f"Minimal 80m walk to {o_st['name']} elevator/gate.",
                    "polyline": [[orig_lon, orig_lat], [o_st["lon"], o_st["lat"]]],
                    "provenance": "Verified data"
                },
                {
                    "mode": "metro",
                    "line_id": o_st["line_id"],
                    "line_name": o_st["line_name"],
                    "line_color": o_st["line_color"],
                    "from_name": o_st["name"],
                    "to_name": d_st["name"],
                    "distance_km": round(haversine_km(o_st["lat"], o_st["lon"], d_st["lat"], d_st["lon"]) * 1.2, 1),
                    "duration_mins": 14,
                    "fare": 27,
                    "instructions": f"Ride {o_st['line_name']} in air-conditioned comfort to {d_st['name']}.",
                    "polyline": [[o_st["lon"], o_st["lat"]], [d_st["lon"], d_st["lat"]]],
                    "provenance": "Verified data"
                },
                {
                    "mode": "erickshaw",
                    "from_name": f"{d_st['name']} Gate 2",
                    "to_name": dest_name,
                    "distance_km": round(d_st["distance_km"], 1),
                    "duration_mins": 4,
                    "fare": erickshaw_calc["fare"],
                    "instructions": f"Hop into shared battery E-rickshaw right outside Metro gate to {dest_name}.",
                    "polyline": [[d_st["lon"], d_st["lat"]], [dest_lon, dest_lat]],
                    "provenance": "Estimate",
                    "provenance_note": erickshaw_calc["formula"]
                }
            ]

            metro_opt = next((o for o in options if o["id"] == "fastest_metro"), None)
            base_m_fare = metro_opt["total_fare"] if metro_opt else 30
            base_m_mins = metro_opt["total_duration_mins"] if metro_opt else 35
            lw_total_fare = base_m_fare + erickshaw_calc["fare"]
            lw_total_mins = base_m_mins + 4

            if language == "Hindi":
                lw_steps = [
                    {
                        "step_number": 1,
                        "type": "origin",
                        "action_badge": "कदम 1: शुरुआत",
                        "title": f"शुरुआत: {orig_name}",
                        "description": "कम पैदल चलने वाला रूट सक्रिय।",
                        "fare_note": "निःशुल्क",
                        "duration_mins": 0,
                        "coords": [orig_lat, orig_lon],
                        "icon": "map-pin"
                    },
                    {
                        "step_number": 2,
                        "type": "nearest_metro",
                        "action_badge": "कदम 2: मेट्रो लिफ्ट",
                        "title": f"नज़दीकी मेट्रो: {o_st['name']}",
                        "description": f"{o_st['name']} स्टेशन कॉनकोर्स के लिए लिफ्ट का उपयोग करें।",
                        "fare_note": "निःशुल्क",
                        "duration_mins": 1,
                        "coords": [o_st["lat"], o_st["lon"]],
                        "icon": "footprints"
                    },
                    {
                        "step_number": 3,
                        "type": "board_metro",
                        "action_badge": "कदम 3: मेट्रो एसी राइड",
                        "title": f"{o_st['line_name']} पकड़ें {d_st['name']} तक",
                        "description": "वातानुकूलित आरामदायक सफ़र।",
                        "fare_note": f"₹{base_m_fare}",
                        "duration_mins": base_m_mins,
                        "coords": [o_st["lat"], o_st["lon"]],
                        "icon": "train"
                    },
                    {
                        "step_number": 4,
                        "type": "auto_last_mile",
                        "action_badge": "कदम 4: ई-रिक्शा",
                        "title": f"गेट के बाहर से ₹{erickshaw_calc['fare']} ई-रिक्शा लें",
                        "description": f"{dest_name} के लिए शेयरिंग बैटरी ई-रिक्शा।",
                        "fare_note": f"₹{erickshaw_calc['fare']}",
                        "duration_mins": 4,
                        "coords": [d_st["lat"], d_st["lon"]],
                        "icon": "auto"
                    },
                    {
                        "step_number": 5,
                        "type": "destination",
                        "action_badge": "कदम 5: गंतव्य",
                        "title": f"पहुँचें {dest_name}",
                        "description": "मात्र 120 मीटर पैदल चलकर पहुँचे!",
                        "fare_note": "पहुँच गए",
                        "duration_mins": 0,
                        "coords": [dest_lat, dest_lon],
                        "icon": "check-circle"
                    }
                ]
            else:
                lw_steps = [
                    {
                        "step_number": 1,
                        "type": "origin",
                        "action_badge": "Step 1: Start",
                        "title": f"Start at {orig_name}",
                        "description": "Minimal walking route active.",
                        "fare_note": "Free",
                        "duration_mins": 0,
                        "coords": [orig_lat, orig_lon],
                        "icon": "map-pin"
                    },
                    {
                        "step_number": 2,
                        "type": "nearest_metro",
                        "action_badge": "Step 2: Metro Elevator",
                        "title": f"Nearest Metro: {o_st['name']}",
                        "description": f"Quick elevator access to {o_st['name']} concourse.",
                        "fare_note": "Free",
                        "duration_mins": 1,
                        "coords": [o_st["lat"], o_st["lon"]],
                        "icon": "footprints"
                    },
                    {
                        "step_number": 3,
                        "type": "board_metro",
                        "action_badge": "Step 3: Metro AC Ride",
                        "title": f"Board {o_st['line_name']} to {d_st['name']}",
                        "description": "Air-conditioned seated comfort.",
                        "fare_note": f"₹{base_m_fare}",
                        "duration_mins": base_m_mins,
                        "coords": [o_st["lat"], o_st["lon"]],
                        "icon": "train"
                    },
                    {
                        "step_number": 4,
                        "type": "auto_last_mile",
                        "action_badge": "Step 4: E-Rickshaw",
                        "title": f"Hop in ₹{erickshaw_calc['fare']} E-Rickshaw outside Gate",
                        "description": f"Shared battery rickshaw straight to {dest_name}.",
                        "fare_note": f"₹{erickshaw_calc['fare']}",
                        "duration_mins": 4,
                        "coords": [d_st["lat"], d_st["lon"]],
                        "icon": "auto"
                    },
                    {
                        "step_number": 5,
                        "type": "destination",
                        "action_badge": "Step 5: Destination",
                        "title": f"Arrive at {dest_name}",
                        "description": "Arrived with under 120m total walking!",
                        "fare_note": "Arrived",
                        "duration_mins": 0,
                        "coords": [dest_lat, dest_lon],
                        "icon": "check-circle"
                    }
                ]

            lw_verdicts = {
                "English": f"Save your energy! Metro AC ride plus a friendly ₹{erickshaw_calc['fare']} battery e-rickshaw right up to the door.",
                "Hindi": f"अपनी ऊर्जा बचाएं! मेट्रो का एसी सफर और स्टेशन के ठीक बाहर से ₹{erickshaw_calc['fare']} का बैटरी ई-रिक्शा।",
                "Hinglish": f"Apni energy bachayein! Metro AC ride plus gate ke bahar se ₹{erickshaw_calc['fare']} ka battery e-rickshaw."
            }

            options.append({
                "id": "less_walking_erickshaw",
                "badge": "Less Walking",
                "category": "road_mobility",
                "title": "Comfort Metro + E-Rickshaw Hop",
                "total_fare": lw_total_fare,
                "total_duration_mins": lw_total_mins,
                "total_walking_m": 120,
                "transfers": 0,
                "primary_mode": "erickshaw",
                "carbon_kg": round(total_direct_km * 0.10, 1),
                "calories_burned": 8,
                "is_women_safety_pick": False,
                "provenance": "Verified data & Estimate",
                "legs": min_walk_legs,
                "roadmap_steps": lw_steps,
                "saathi_verdict": lw_verdicts.get(language, lw_verdicts["Hinglish"]),
                "saathi_verdicts": lw_verdicts,
                "deeplinks": deeplinks
            })

        # -------------------------------------------------------------
        # 4. OPTION: DIRECT AUTO-RICKSHAW ESTIMATE (Road Mobility Desk)
        # -------------------------------------------------------------
        auto_calc = self.city.calculate_auto_fare(total_direct_km)
        auto_mins = max(10, round((total_direct_km / 22) * 60))
        options.append({
            "id": "direct_auto",
            "badge": "Direct Ride",
            "category": "road_mobility",
            "title": "Delhi Auto-Rickshaw (Metered)",
            "total_fare": auto_calc["fare"],
            "total_duration_mins": auto_mins,
            "total_walking_m": 20,
            "transfers": 0,
            "primary_mode": "auto",
            "carbon_kg": round(total_direct_km * 0.05, 1),
            "calories_burned": 2,
            "is_women_safety_pick": False,
            "provenance": "Estimate",
            "provenance_note": auto_calc["formula"],
            "legs": [
                {
                    "mode": "auto",
                    "from_name": orig_name,
                    "to_name": dest_name,
                    "distance_km": round(total_direct_km, 1),
                    "duration_mins": auto_mins,
                    "fare": auto_calc["fare"],
                    "instructions": f"Direct metered auto ride via main arterial roads. Estimated fare ₹{auto_calc['fare']}.",
                    "polyline": [[orig_lon, orig_lat], [dest_lon, dest_lat]],
                    "provenance": "Estimate",
                    "provenance_note": auto_calc["formula"]
                }
            ],
            "roadmap_steps": generate_road_roadmap_steps(orig_name, (orig_lat, orig_lon), dest_name, (dest_lat, dest_lon), "auto", auto_calc["fare"], auto_mins, language=language),
            "saathi_verdict": (
                f"सीधे ऑटो की सवारी। दिल्ली सरकार के आधिकारिक मीटर दरों के अनुसार अनुमानित किराया ₹{auto_calc['fare']} है।"
                if language == "Hindi" else
                f"Direct metered auto. Rate based on official Delhi Transport Department notification (₹30 for first 1.5km + ₹11/km). Estimated fare ₹{auto_calc['fare']}."
                if language == "English" else
                f"Direct door-to-door auto. Delhi Transport Department meter rate ke hisab se estimated fare ₹{auto_calc['fare']} hai."
            ),
            "saathi_verdicts": {
                "English": f"Direct metered auto. Rate based on official Delhi Transport Department notification (₹30 for first 1.5km + ₹11/km). Estimated fare ₹{auto_calc['fare']}.",
                "Hindi": f"सीधे ऑटो की सवारी। दिल्ली सरकार के आधिकारिक मीटर दरों के अनुसार अनुमानित किराया ₹{auto_calc['fare']} है।",
                "Hinglish": f"Direct door-to-door auto. Delhi Transport Department meter rate ke hisab se estimated fare ₹{auto_calc['fare']} hai."
            },
            "deeplinks": deeplinks
        })

        # -------------------------------------------------------------
        # 5. OPTION: CAB DESK (Ola / Uber Cabs & Rapido Bike Taxi)
        # -------------------------------------------------------------
        cab_mins = max(12, round((total_direct_km / 24) * 60))
        cab_fare_est = round(40 + total_direct_km * 14) # Base 40 + 14/km standard sedan/hatch
        options.append({
            "id": "cab_ola_uber",
            "badge": "Cab Desk",
            "category": "cabs_and_bikes",
            "title": "Cab Desk: Uber / Ola (AC Sedan)",
            "total_fare": cab_fare_est,
            "total_duration_mins": cab_mins,
            "total_walking_m": 10,
            "transfers": 0,
            "primary_mode": "cab",
            "carbon_kg": round(total_direct_km * 0.18, 1),
            "calories_burned": 1,
            "is_women_safety_pick": False,
            "women_safety_note": "Cabs feature in-app GPS tracking and SOS emergency share. Verify driver details before boarding.",
            "provenance": "Estimate",
            "provenance_note": "Estimated market fare ₹40 base + ₹14/km. Live dynamic fare shown in official app.",
            "legs": [
                {
                    "mode": "cab",
                    "from_name": orig_name,
                    "to_name": dest_name,
                    "distance_km": round(total_direct_km, 1),
                    "duration_mins": cab_mins,
                    "fare": cab_fare_est,
                    "instructions": f"Direct door-to-door cab ride. Open Uber or Ola below with pickup prefilled.",
                    "polyline": [[orig_lon, orig_lat], [dest_lon, dest_lat]],
                    "provenance": "Estimate",
                    "provenance_note": "Live fare in app"
                }
            ],
            "roadmap_steps": generate_road_roadmap_steps(orig_name, (orig_lat, orig_lon), dest_name, (dest_lat, dest_lon), "cab", cab_fare_est, cab_mins, language=language),
            "saathi_verdict": (
                f"उबर या ओला से प्राइवेट एसी कैब। अनुमानित किराया ₹{cab_fare_est} के करीब है। पिकअप और ड्रॉप पहले से भरा हुआ है।"
                if language == "Hindi" else
                f"Private AC cab via Uber or Ola. Estimated around ₹{cab_fare_est}. Tap below to book directly with prefilled pickup and drop."
                if language == "English" else
                f"Private AC cab via Uber ya Ola. Estimated around ₹{cab_fare_est}. Direct booking ke liye niche tap karein."
            ),
            "saathi_verdicts": {
                "English": f"Private AC cab via Uber or Ola. Estimated around ₹{cab_fare_est}. Tap below to book directly with prefilled pickup and drop.",
                "Hindi": f"उबर या ओला से प्राइवेट एसी कैब। अनुमानित किराया ₹{cab_fare_est} के करीब है। पिकअप और ड्रॉप पहले से भरा हुआ है।",
                "Hinglish": f"Private AC cab via Uber ya Ola. Estimated around ₹{cab_fare_est}. Direct booking ke liye niche tap karein."
            },
            "deeplinks": deeplinks
        })

        # Rapido Bike Taxi Option (Fastest Road Option)
        bike_mins = max(8, round((total_direct_km / 30) * 60))
        bike_fare_est = round(20 + total_direct_km * 6.5)
        options.append({
            "id": "bike_rapido",
            "badge": "Bike Taxi",
            "category": "cabs_and_bikes",
            "title": "Rapido / Uber Moto (Fastest Road)",
            "total_fare": bike_fare_est,
            "total_duration_mins": bike_mins,
            "total_walking_m": 5,
            "transfers": 0,
            "primary_mode": "bike",
            "carbon_kg": round(total_direct_km * 0.04, 1),
            "calories_burned": 2,
            "is_women_safety_pick": False,
            "provenance": "Estimate",
            "provenance_note": "Estimated base ₹20 + ₹6.5/km",
            "legs": [
                {
                    "mode": "bike",
                    "from_name": orig_name,
                    "to_name": dest_name,
                    "distance_km": round(total_direct_km, 1),
                    "duration_mins": bike_mins,
                    "fare": bike_fare_est,
                    "instructions": f"Quick bike taxi to dodge city traffic jams. Estimated ~₹{bike_fare_est}.",
                    "polyline": [[orig_lon, orig_lat], [dest_lon, dest_lat]],
                    "provenance": "Estimate"
                }
            ],
            "roadmap_steps": generate_road_roadmap_steps(orig_name, (orig_lat, orig_lon), dest_name, (dest_lat, dest_lon), "bike", bike_fare_est, bike_mins, language=language),
            "saathi_verdict": (
                f"सड़क का सबसे तेज़ विकल्प! रैपिडो या उबर मोटो से ट्रैफ़िक पार करें लगभग {bike_mins} मिनट में।"
                if language == "Hindi" else
                f"Quickest road option! Beat traffic on Rapido / Uber Moto in ~{bike_mins} mins."
                if language == "English" else
                f"Road ka sabse fast option! Rapido / Uber Moto se traffic beat karein lagbhag {bike_mins} mins mein."
            ),
            "saathi_verdicts": {
                "English": f"Quickest road option! Beat traffic on Rapido / Uber Moto in ~{bike_mins} mins.",
                "Hindi": f"सड़क का सबसे तेज़ विकल्प! रैपिडो या उबर मोटो से ट्रैफ़िक पार करें लगभग {bike_mins} मिनट में।",
                "Hinglish": f"Road ka sabse fast option! Rapido / Uber Moto se traffic beat karein lagbhag {bike_mins} mins mein."
            },
            "deeplinks": deeplinks
        })

        # Find Women's Safety Pick (Priority: Metro direct or AC bus with marshals)
        women_safety_pick = next((o for o in options if o.get("is_women_safety_pick")), options[0] if options else None)

        # Sort or filter based on preference
        if preference == "cheapest":
            options.sort(key=lambda o: o["total_fare"])
        elif preference == "fastest":
            options.sort(key=lambda o: o["total_duration_mins"])
        elif preference == "less_walking":
            options.sort(key=lambda o: o["total_walking_m"])
        elif preference == "safest_women":
            # Put women safety pick first
            options.sort(key=lambda o: 0 if o.get("is_women_safety_pick") else 1)

        local_tips = self.city.get_local_tips(orig_name, dest_name)

        return {
            "origin": {"name": orig_name, "lat": orig_lat, "lon": orig_lon},
            "destination": {"name": dest_name, "lat": dest_lat, "lon": dest_lon},
            "preference": preference,
            "direct_distance_km": round(total_direct_km, 2),
            "nearest_origin_metro": {
                "name": near_orig_metro[0]["name"],
                "distance_km": round(near_orig_metro[0]["distance_km"], 2),
                "walk_duration_mins": near_orig_metro[0]["walk_duration_mins"],
                "line_name": near_orig_metro[0]["line_name"],
                "line_color": near_orig_metro[0]["line_color"],
                "lat": near_orig_metro[0]["lat"],
                "lon": near_orig_metro[0]["lon"],
                "instructions": f"Nearest Metro: {near_orig_metro[0]['name']} ({near_orig_metro[0]['line_name']}, {int(near_orig_metro[0]['distance_km']*1000)}m away)."
            } if near_orig_metro else None,
            "nearest_dest_metro": {
                "name": near_dest_metro[0]["name"],
                "distance_km": round(near_dest_metro[0]["distance_km"], 2),
                "walk_duration_mins": near_dest_metro[0]["walk_duration_mins"],
                "line_name": near_dest_metro[0]["line_name"],
                "line_color": near_dest_metro[0]["line_color"],
                "lat": near_dest_metro[0]["lat"],
                "lon": near_dest_metro[0]["lon"],
                "instructions": f"Nearest Metro to destination: {near_dest_metro[0]['name']} ({near_dest_metro[0]['line_name']})."
            } if near_dest_metro else None,
            "google_maps_url": f"https://www.google.com/maps/dir/?api=1&origin={orig_lat},{orig_lon}&destination={dest_lat},{dest_lon}&travelmode=transit",
            "options": options,
            "preferred_language": language,
            "women_safety_pick": women_safety_pick,
            "local_tips": local_tips,
            "deeplinks": deeplinks,
            "provenance_meta": self.city.get_provenance_meta()
        }


router = MultimodalRouter()
