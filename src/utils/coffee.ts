import { CoffeeEntry } from '../types';

export function ratio(entry: CoffeeEntry) {
  const input = Number(entry.input);
  const output = Number(entry.output);
  if (!input || !output) return '—';
  return `1:${(output / input).toFixed(1)}`;
}

export function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
