import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { JourneyOption, RoadmapStep } from '../types';

interface MapViewProps {
  selectedOption?: JourneyOption;
  originCoords?: { lat: number; lon: number; name: string };
  destCoords?: { lat: number; lon: number; name: string };
  activeStep?: RoadmapStep | null;
  googleMapsUrl?: string;
  onSelectStep?: (step: RoadmapStep) => void;
}

export const MapView: React.FC<MapViewProps> = ({
  selectedOption,
  originCoords,
  destCoords,
  activeStep,
  googleMapsUrl,
  onSelectStep,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const stepMarkersMap = useRef<Map<number, { marker: maplibregl.Marker; popup: maplibregl.Popup }>>(new Map());

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize MapLibre GL map with OpenStreetMap Carto tiles
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: [
              'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
              'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
              'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
            ],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors | DMRC GTFS',
          },
        },
        layers: [
          {
            id: 'osm-tiles-layer',
            type: 'raster',
            source: 'osm-tiles',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: [77.2195, 28.6328], // Connaught Place, Delhi
      zoom: 12,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      stepMarkersMap.current.clear();
      map.remove();
    };
  }, []);

  // Update route polylines and step waypoint markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const renderRoute = () => {
      // Clear previous markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      stepMarkersMap.current.clear();

      // Collect all leg coordinates
      const allCoordinates: [number, number][] = [];

      // Remove existing route layers and source
      if (map.getLayer('route-line-glow')) map.removeLayer('route-line-glow');
      if (map.getLayer('route-line-main')) map.removeLayer('route-line-main');
      if (map.getSource('route-source')) map.removeSource('route-source');

      if (selectedOption && selectedOption.legs.length > 0) {
        const features: any[] = [];

        selectedOption.legs.forEach((leg) => {
          if (leg.polyline && leg.polyline.length > 0) {
            allCoordinates.push(...leg.polyline);
            const legColor =
              leg.mode === 'metro'
                ? leg.line_color || '#1E88E5'
                : leg.mode === 'bus'
                ? '#FF6B6B'
                : leg.mode === 'erickshaw'
                ? '#2EC4B6'
                : leg.mode === 'auto'
                ? '#FF9800'
                : '#4CC9F0';

            features.push({
              type: 'Feature',
              properties: {
                color: legColor,
                mode: leg.mode,
                line_name: leg.line_name || leg.mode,
              },
              geometry: {
                type: 'LineString',
                coordinates: leg.polyline,
              },
            });
          }
        });

        // Add GeoJSON source
        map.addSource('route-source', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features,
          },
        });

        // Glow line
        map.addLayer({
          id: 'route-line-glow',
          type: 'line',
          source: 'route-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': 10,
            'line-opacity': 0.35,
          },
        });

        // Main line
        map.addLayer({
          id: 'route-line-main',
          type: 'line',
          source: 'route-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': 5,
            'line-opacity': 0.95,
          },
        });
      }

      // Add Step Waypoint Markers if available
      const roadmapSteps = selectedOption?.roadmap_steps;
      if (roadmapSteps && roadmapSteps.length > 0) {
        roadmapSteps.forEach((step) => {
          const [lat, lon] = step.coords;
          if (!lat || !lon) return;

          allCoordinates.push([lon, lat]);

          const elStep = document.createElement('div');
          const isOrigin = step.type === 'origin';
          const isDest = step.type === 'destination';
          const isMetro = step.type === 'board_metro';
          const isAuto = step.type === 'auto_last_mile';

          const bgClass = isOrigin
            ? 'bg-sunshine text-navy border-navy'
            : isDest
            ? 'bg-coral text-white border-white'
            : isMetro
            ? 'bg-[#1E88E5] text-white border-white'
            : isAuto
            ? 'bg-[#FF9800] text-navy border-navy'
            : 'bg-mint text-navy border-white';

          elStep.className = `w-7 h-7 rounded-full ${bgClass} border-2 flex items-center justify-center font-extrabold text-xs shadow-md cursor-pointer transform hover:scale-125 transition-transform duration-200`;
          elStep.innerHTML = `${step.step_number}`;

          const popupContent = `
            <div style="font-family: inherit; font-size: 12px; padding: 4px; min-width: 170px;">
              <span style="display:inline-block; background: #FFC93C; color: #1F2A44; font-weight: 800; font-size: 10px; padding: 2px 7px; border-radius: 999px;">${step.action_badge}</span>
              <div style="font-weight: 800; color: #1F2A44; margin-top: 5px; font-size: 13px;">${step.title}</div>
              <div style="font-size: 11px; color: #444; margin-top: 3px; line-height: 1.3;">${step.description}</div>
              ${step.fare_note ? `<div style="font-weight: 800; color: #FF6B6B; margin-top: 5px; font-size: 11px;">${step.fare_note}</div>` : ''}
            </div>
          `;

          const popup = new maplibregl.Popup({ offset: 20 }).setHTML(popupContent);
          const marker = new maplibregl.Marker({ element: elStep })
            .setLngLat([lon, lat])
            .setPopup(popup)
            .addTo(map);

          elStep.addEventListener('click', () => {
            if (onSelectStep) onSelectStep(step);
          });

          markersRef.current.push(marker);
          stepMarkersMap.current.set(step.step_number, { marker, popup });
        });
      } else {
        // Fallback to Origin & Destination standard markers
        if (originCoords) {
          const elOrig = document.createElement('div');
          elOrig.className =
            'w-7 h-7 rounded-full bg-sunshine border-3 border-navy flex items-center justify-center font-bold text-xs text-navy shadow-joyful cursor-pointer';
          elOrig.innerHTML = 'A';
          const markerOrig = new maplibregl.Marker({ element: elOrig })
            .setLngLat([originCoords.lon, originCoords.lat])
            .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`<b>Origin:</b> ${originCoords.name}`))
            .addTo(map);
          markersRef.current.push(markerOrig);
        }

        if (destCoords) {
          const elDest = document.createElement('div');
          elDest.className =
            'w-7 h-7 rounded-full bg-coral border-3 border-white flex items-center justify-center font-bold text-xs text-white shadow-joyful cursor-pointer';
          elDest.innerHTML = 'B';
          const markerDest = new maplibregl.Marker({ element: elDest })
            .setLngLat([destCoords.lon, destCoords.lat])
            .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`<b>Destination:</b> ${destCoords.name}`))
            .addTo(map);
          markersRef.current.push(markerDest);
        }
      }

      // Fit map bounds to encompass all coordinates
      if (allCoordinates.length > 0) {
        const bounds = allCoordinates.reduce(
          (b, coord) => b.extend(coord),
          new maplibregl.LngLatBounds(allCoordinates[0], allCoordinates[0])
        );
        map.fitBounds(bounds, { padding: 50, maxZoom: 15, duration: 1200 });
      }
    };

    if (map.isStyleLoaded()) {
      renderRoute();
    } else {
      map.once('load', renderRoute);
    }
  }, [selectedOption, originCoords, destCoords]);

  // Handle active step focus
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeStep) return;

    const [lat, lon] = activeStep.coords;
    if (lat && lon) {
      map.flyTo({
        center: [lon, lat],
        zoom: 14.5,
        speed: 1.2,
      });

      const entry = stepMarkersMap.current.get(activeStep.step_number);
      if (entry) {
        entry.popup.addTo(map);
      }
    }
  }, [activeStep]);

  return (
    <div className="relative w-full h-[320px] md:h-[420px] rounded-3xl overflow-hidden shadow-sm border-2 border-sunshine/40 my-4">
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Google Maps Navigation Link */}
      {googleMapsUrl && (
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-sunshine/60 text-navy font-extrabold text-[11px] shadow-sm flex items-center gap-1.5 hover:bg-white hover:text-[#4285F4] transition-all transform hover:scale-105 z-10"
        >
          <span className="text-sm">📍</span>
          <span>Open Full Road Map in Google Maps</span>
          <span className="text-[9px] bg-[#4285F4] text-white px-1.5 py-0.2 rounded-full uppercase">External</span>
        </a>
      )}

      {/* Interactive Map Overlay Pill */}
      <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-sunshine/50 text-[11px] font-bold text-navy shadow-xs flex items-center gap-1.5 z-10">
        <span className="w-2 h-2 rounded-full bg-mint animate-pulse" />
        <span>Delhi-NCR OpenStreetMap & DMRC GTFS &bull; Numbered Checkpoints</span>
      </div>
    </div>
  );
};
