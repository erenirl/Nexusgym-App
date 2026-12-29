import { useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { AppLanguage, MuscleGroup } from '@/types';
import { en, TranslationDict } from './en';
import { tr } from './tr';

const DICTS: Record<AppLanguage, TranslationDict> = { en, tr };

export function getDictionary(language: AppLanguage): TranslationDict {
  return DICTS[language] ?? en;
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : ''
  );
}

export function useTranslation() {
  const language = useAppStore((s) => s.settings.language ?? 'en');
  return useMemo(() => {
    const t = DICTS[language] ?? en;
    const muscleLabel = (m: MuscleGroup) => t.muscles[m] ?? m;
    return { t, language, muscleLabel, fmt };
  }, [language]);
}
