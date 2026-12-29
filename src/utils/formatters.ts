import { WeightUnit } from '@/types';

const KG_TO_LBS = 2.20462262;

export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function displayWeightNum(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  const val = unit === 'lbs' ? kg * KG_TO_LBS : kg;
  return Math.round(val * 10) / 10;
}

export function toKg(displayVal: number, unit: WeightUnit): number {
  if (!Number.isFinite(displayVal) || displayVal <= 0) return 0;
  const kg = unit === 'lbs' ? displayVal / KG_TO_LBS : displayVal;
  return Math.round(kg * 100) / 100;
}

export function formatNumberSpaced(n: number): string {
  const rounded = Math.round(n);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  const val = displayWeightNum(kg, unit);
  const clean = Number.isInteger(val) ? String(val) : val.toFixed(1);
  return `${clean} ${unit}`;
}

export function formatWeightCompact(kg: number, unit: WeightUnit): string {
  const val = displayWeightNum(kg, unit);
  const clean = Number.isInteger(val) ? String(val) : val.toFixed(1);
  return `${clean}${unit}`;
}

export function formatVolume(kg: number, unit: WeightUnit): string {
  const val = unit === 'lbs' ? kg * KG_TO_LBS : kg;
  return `${formatNumberSpaced(val)} ${unit}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s < 10 ? '0' : ''}${s}s`;
  return `${s}s`;
}

export function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function formatRestLabel(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m}min 0s`;
  return `${m}min ${s}s`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = d.getHours();
  const mm = d.getMinutes();
  return `${hh < 10 ? '0' : ''}${hh}:${mm < 10 ? '0' : ''}${mm}`;
}

export function formatRelativeDay(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (dt: Date) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7 && diffDays > 1) return `${diffDays}d ago`;
  return formatShortDate(iso);
}

export function getDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${m < 10 ? '0' : ''}${m}-${d < 10 ? '0' : ''}${d}`;
}

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function getMondayIndex(date: Date): number {
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
}
