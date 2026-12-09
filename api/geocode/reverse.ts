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
    const lat = Number(req.query?.lat ?? urlObj.searchParams.get('lat'));
    const lon = Number(req.query?.lon ?? urlObj.searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return sendJson(res, 400, { error: '유효한 위도/경도 값이 필요합니다.' });
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&accept-language=ko`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'ko',
        'User-Agent': 'BoonriFit-EcoApp/1.0 (https://boonrifit.kr)',
      },
    });

    if (!response.ok) {
      return sendJson(res, 502, { error: '주소 변환 서버 응답 오류' });
    }

    const data = (await response.json()) as {
      address?: Record<string, string>;
      display_name?: string;
    };

    const addr = data.address ?? {};
    const province = addr.province || addr.state || '';
    const city = addr.city || province || '';
    const gu = addr.borough || addr.county || addr.city_district || addr.district || '';
    const dongCandidates = [
      addr.quarter,
      addr.neighbourhood,
      addr.suburb,
      addr.village,
      addr.town,
      addr.hamlet,
    ].filter((v): v is string => Boolean(v && v.trim()));
    const dong = dongCandidates[0] || '';

    const parts = [province && province !== city ? province : '', city, gu, dong].filter(Boolean);
    const fullAddress = parts.length > 0 ? parts.join(' ') : (data.display_name ?? '대한민국 현재 위치');

    return sendJson(res, 200, {
      fullAddress,
      province,
      city,
      gu,
      dong: dong || gu || city || '현재 동네',
      dongCandidates,
      lat,
      lon,
    });
  } catch {
    return sendJson(res, 500, { error: '현재 위치를 주소로 변환하지 못했습니다.' });
  }
}
