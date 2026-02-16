const COUNTER_KEY = 'nammos_ref_counters';

interface Counters {
  IQ: number;
  OQ: number;
  year: number;
}

function getCounters(): Counters {
  const currentYear = new Date().getFullYear();
  const stored = localStorage.getItem(COUNTER_KEY);
  if (stored) {
    const counters: Counters = JSON.parse(stored);
    if (counters.year !== currentYear) {
      return { IQ: 0, OQ: 0, year: currentYear };
    }
    return counters;
  }
  return { IQ: 0, OQ: 0, year: currentYear };
}

function saveCounters(counters: Counters) {
  localStorage.setItem(COUNTER_KEY, JSON.stringify(counters));
}

export function generateReferenceNumber(type: 'initial' | 'official'): string {
  const counters = getCounters();
  const prefix = type === 'initial' ? 'IQ' : 'OQ';
  const key = type === 'initial' ? 'IQ' : 'OQ';

  counters[key] += 1;
  saveCounters(counters);

  const padded = String(counters[key]).padStart(3, '0');
  return `${prefix}-${counters.year}-${padded}`;
}
