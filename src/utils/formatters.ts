import { AppLanguage, WeightUnit } from '@/types';
import { getDictionary, fmt } from '@/i18n';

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

export function formatDuration(seconds: number, language: AppLanguage = 'en'): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const hUnit = language === 'tr' ? 'sa' : 'h';
  const mUnit = language === 'tr' ? 'dk' : 'min';
  const sUnit = language === 'tr' ? 'sn' : 's';
  if (h > 0) return `${h}${hUnit} ${m}${mUnit}`;
  if (m > 0) return s > 0 ? `${m}${mUnit} ${s < 10 ? '0' : ''}${s}${sUnit}` : `${m}${mUnit}`;
  return `${s}${sUnit}`;
}

export function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function formatStopwatchClock(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

export function formatDurationInput(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

export function parseDurationInput(raw: string): number {
  const cleaned = raw.trim();
  if (!cleaned) return 0;
  if (cleaned.includes(':')) {
    const [mStr, sStr] = cleaned.split(':');
    const m = parseInt(mStr || '0', 10) || 0;
    const s = parseInt(sStr || '0', 10) || 0;
    return Math.max(0, m * 60 + s);
  }
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return 0;
  if (digits.length <= 2) return parseInt(digits, 10) || 0;
  const s = parseInt(digits.slice(-2), 10) || 0;
  const m = parseInt(digits.slice(0, -2), 10) || 0;
  return Math.max(0, m * 60 + s);
}

export function parseMinRepRange(range?: string): number | null {
  if (!range) return null;
  const match = range.match(/\d+/);
  if (!match) return null;
  const val = parseInt(match[0], 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

export function formatRestLabel(seconds: number, language: AppLanguage = 'en'): string {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe === 0) return language === 'tr' ? 'Kapalı' : 'Off';
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  const mUnit = language === 'tr' ? 'dk' : 'min';
  const sUnit = language === 'tr' ? 'sn' : 's';
  if (m === 0) return `${s}${sUnit}`;
  if (s === 0) return `${m}${mUnit} 0${sUnit}`;
  return `${m}${mUnit} ${s}${sUnit}`;
}

export function formatShortDate(iso: string, language: AppLanguage = 'en'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const months = getDictionary(language).months;
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = d.getHours();
  const mm = d.getMinutes();
  return `${hh < 10 ? '0' : ''}${hh}:${mm < 10 ? '0' : ''}${mm}`;
}

export function formatRelativeDay(iso: string, language: AppLanguage = 'en'): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (dt: Date) =>
    new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  const dict = getDictionary(language);
  if (diffDays === 0) return dict.common.today;
  if (diffDays === 1) return dict.common.yesterday;
  if (diffDays < 7 && diffDays > 1) return fmt(dict.common.daysAgo, { n: diffDays });
  return formatShortDate(iso, language);
}

export function getDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${m < 10 ? '0' : ''}${m}-${d < 10 ? '0' : ''}${d}`;
}

export function ordinal(n: number, language: AppLanguage = 'en'): string {
  if (language === 'tr') return `${n}`;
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
