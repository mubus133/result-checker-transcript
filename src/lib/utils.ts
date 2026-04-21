import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatGPA(results: any[]) {
  if (results.length === 0) return '0.00';
  const totalPoints = results.reduce((sum, r) => sum + (r.grade_point * r.units), 0);
  const totalUnits = results.reduce((sum, r) => sum + r.units, 0);
  return (totalPoints / totalUnits).toFixed(2);
}
