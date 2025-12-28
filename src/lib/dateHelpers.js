// @ts-nocheck
import { format } from 'date-fns';

export function formatDateForAPI(date) {
  if (!date) return '';
  return format(date, 'yyyy-MM-dd');
}

export function formatTimestampForAxis(timestamp, timeframe) {
  const date = new Date(timestamp);
  try {
    if (timeframe.includes('D')) {
      return format(date, 'dd MMM');
    }
    if (timeframe.includes('h')) {
        return format(date, 'dd-MMM HH:mm');
    }
    return format(date, 'HH:mm');
  } catch (e) {
      return '';
  }
}

export function formatTimestampForTooltip(timestamp) {
  try {
    return format(new Date(timestamp), 'dd MMM yyyy, HH:mm:ss');
  } catch(e) {
      return 'Invalid date';
  }
}
