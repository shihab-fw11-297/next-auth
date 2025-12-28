// @ts-nocheck
import { NextResponse } from 'next/server';

const FINAGE_BASE_URL = 'https://api.finage.co.uk/agg/forex';

async function fetchWithRetry(url, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return response;
      }
      if (response.status === 429) { // Rate limit
        console.warn(`Rate limit hit. Retrying in ${delay / 1000}s...`);
        await new Promise(res => setTimeout(res, delay));
        delay *= 2; // Exponential backoff
        continue;
      }
      // Try to get error from Finage response
      const errorResponse = await response.json().catch(() => null);
      if (errorResponse && errorResponse.error) {
          throw new Error(`Finage API responded with error: ${errorResponse.error}`);
      }
      throw new Error(`Finage API responded with status: ${response.status}`);
    } catch (error) {
      if (i === retries - 1) throw error;
      console.warn(`Fetch failed. Retrying in ${delay / 1000}s...`, error.message);
      await new Promise(res => setTimeout(res, delay));
      delay *= 2;
    }
  }
}

function mapTimeframeToFinage(timeframe) {
    const mapping = {
        '1m': { interval: '1', period: 'minute' },
        '5m': { interval: '5', period: 'minute' },
        '15m': { interval: '15', period: 'minute' },
        '1h': { interval: '1', period: 'hour' },
        '4h': { interval: '4', period: 'hour' },
        '1D': { interval: '1', period: 'day' },
    };
    return mapping[timeframe] || mapping['1h']; // Default to 1h
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol');
  const timeframe = searchParams.get('timeframe');
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  if (!symbol || !timeframe || !start || !end) {
    return NextResponse.json({ error: 'Missing required query parameters' }, { status: 400 });
  }

  const apiKey = process.env.FINAGE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'API key is not configured on the server' }, { status: 500 });
  }

  const { interval, period } = mapTimeframeToFinage(timeframe);

  const url = `${FINAGE_BASE_URL}/${symbol}/${interval}/${period}/${start}/${end}?apikey=${apiKey}&limit=5000`;

  try {
    const response = await fetchWithRetry(url);
    const data = await response.json();
    
    if (data.error) {
       return NextResponse.json({ error: data.error }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Finage API proxy error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch data from Finage API' }, { status: 502 }); // Bad Gateway
  }
}
