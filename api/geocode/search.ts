import type { IncomingMessage, ServerResponse } from 'http';

type ApiRequest = IncomingMessage & { query?: Record<string, string | string[]> };

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const rawQ = req.query?.q ?? urlObj.searchParams.get('q') ?? '';
    const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ).trim();
    if (!q || q.length > 60) {
      return sendJson(res, 200, { results: [] });
    }

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=kr&addressdetails=1&limit=8&accept-language=ko`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'ko',
        'User-Agent': 'BoonriFit-EcoApp/1.0 (https://boonrifit.kr)',
      },
    });

    if (!response.ok) {
      return sendJson(res, 200, { results: [] });
    }

    const items = (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      address?: Record<string, string>;
    }>;

    const results = items.map((item) => {
      const addr = item.address ?? {};
      const city = addr.city || addr.province || addr.state || '';
      const gu = addr.borough || addr.county || addr.city_district || addr.district || '';
      const dong = addr.quarter || addr.neighbourhood || addr.suburb || addr.town || addr.village || '';
      const fullName = [city, gu, dong].filter(Boolean).join(' ') || item.display_name.split(',').slice(0, 3).join(' ');
      return {
        fullName,
        dong: dong || gu || fullName,
        lat: Number(item.lat),
        lon: Number(item.lon),
      };
    });

    return sendJson(res, 200, { results });
  } catch {
    return sendJson(res, 200, { results: [] });
  }
}
