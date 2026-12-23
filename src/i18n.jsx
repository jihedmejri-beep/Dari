import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './i18n/en.js';
import fr from './i18n/fr.js';
import ar from './i18n/ar.js';
import { LANGUAGES } from './constants.js';

const DICTS = { en, fr, ar };
const LOCALES = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN-u-nu-latn' };
const LANG_KEY = 'diar_lang';

const I18nContext = createContext(null);

function readInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && DICTS[saved]) return saved;
  } catch {
    /* ignore */
  }
  return 'en';
}

function interpolate(template, vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : '',
  );
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);

  useEffect(() => {
    const meta = LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next) => {
    if (DICTS[next]) setLangState(next);
  }, []);

  const t = useCallback(
    (key, vars) => {
      const dict = DICTS[lang] || en;
      const template = dict[key] ?? en[key] ?? key;
      return interpolate(template, vars);
    },
    [lang],
  );

  const localized = useCallback(
    (value) => {
      if (value === null || value === undefined) return '';
      if (typeof value === 'string') return value;
      if (typeof value === 'object') return value[lang] || value.en || Object.values(value)[0] || '';
      return String(value);
    },
    [lang],
  );

  const locale = LOCALES[lang] || LOCALES.en;

  const formatNumber = useCallback(
    (value) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(value) || 0),
    [locale],
  );

  const formatPrice = useCallback(
    (value) => {
      const amount = formatNumber(value);
      return lang === 'ar' ? `${amount} د.ت` : `${amount} DT`;
    },
    [formatNumber, lang],
  );

  const formatRelative = useCallback(
    (dateLike) => {
      const time = new Date(dateLike).getTime();
      if (Number.isNaN(time)) return '';
      const diffSeconds = Math.round((time - Date.now()) / 1000);
      const abs = Math.abs(diffSeconds);
      let value;
      let unit;
      if (abs < 45) {
        value = 0;
        unit = 'second';
      } else if (abs < 3600) {
        value = Math.round(diffSeconds / 60);
        unit = 'minute';
      } else if (abs < 86400) {
        value = Math.round(diffSeconds / 3600);
        unit = 'hour';
      } else if (abs < 604800) {
        value = Math.round(diffSeconds / 86400);
        unit = 'day';
      } else if (abs < 2629800) {
        value = Math.round(diffSeconds / 604800);
        unit = 'week';
      } else if (abs < 31557600) {
        value = Math.round(diffSeconds / 2629800);
        unit = 'month';
      } else {
        value = Math.round(diffSeconds / 31557600);
        unit = 'year';
      }
      return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(value, unit);
    },
    [locale],
  );

  const formatDate = useCallback(
    (dateLike, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
      const date = new Date(dateLike);
      if (Number.isNaN(date.getTime())) return '';
      return new Intl.DateTimeFormat(locale, options).format(date);
    },
    [locale],
  );

  const formatDuration = useCallback((until) => {
    const ms = new Date(until).getTime() - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) return '';
    const totalMinutes = Math.ceil(ms / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (lang === 'ar') {
      if (hours > 0) return `${hours} س ${minutes} د`;
      return `${minutes} دقيقة`;
    }
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes} min`;
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t,
      localized,
      formatNumber,
      formatPrice,
      formatRelative,
      formatDate,
      formatDuration,
      locale,
    }),
    [lang, setLang, t, localized, formatNumber, formatPrice, formatRelative, formatDate, formatDuration, locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside LanguageProvider');
  return ctx;
}

export function errorText(error, t) {
  const code = error?.code;
  if (code) {
    const key = `errors.${code}`;
    const translated = t(key);
    if (translated !== key) return translated;
  }
  return error?.message || t('errors.generic');
}
