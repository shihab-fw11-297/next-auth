// @ts-nocheck
export async function fetchCandles(symbol, timeframe, startDate, endDate) {
  const params = new URLSearchParams({
    symbol,
    timeframe,
    start: startDate,
    end: endDate,
  });

  const response = await fetch(`/api/finage?${params.toString()}`);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'API request failed with status ' + response.status }));
    throw new Error(errorData.error || 'An unknown API error occurred');
  }

  return response.json();
}
