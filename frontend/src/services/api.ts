import { JourneyData, VisionResult } from '../types';

export async function fetchPlaceSuggestions(query: string): Promise<Array<{ name: string; type: string; lat: number; lon: number }>> {
  if (!query || query.trim().length === 0) return [];
  try {
    const res = await fetch(`/api/places/suggest?q=${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.suggestions || [];
  } catch (e) {
    console.warn('Failed to fetch place suggestions:', e);
    return [];
  }
}

export async function reverseGeocodeLocation(lat: number, lon: number): Promise<{ name: string; lat: number; lon: number }> {
  try {
    const res = await fetch(`/api/places/reverse?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error('Reverse geocode failed');
    return await res.json();
  } catch (e) {
    console.warn('Reverse geocode fallback:', e);
    return { name: `Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`, lat, lon };
  }
}

export async function fetchDirectPlan(
  origin: string,
  destination: string,
  preference: string = 'balanced',
  language: string = 'Hinglish'
): Promise<JourneyData> {
  const res = await fetch('/api/plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ origin, destination, preference, language }),
  });
  if (!res.ok) {
    throw new Error(`Failed to calculate route: ${res.statusText}`);
  }
  return res.json();
}

export async function uploadVisionImage(
  imageBase64: string,
  mimeType: string = 'image/jpeg',
  userContext?: string
): Promise<VisionResult> {
  const res = await fetch('/api/vision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_base64: imageBase64,
      mime_type: mimeType,
      user_context: userContext,
    }),
  });
  if (!res.ok) {
    throw new Error(`Vision verification failed: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchSystemHealth(): Promise<Record<string, any>> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Health check endpoint unavailable');
  return res.json();
}
