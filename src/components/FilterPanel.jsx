import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { CATEGORIES, CITIES, CONDITIONS } from '../constants.js';
import { useI18n } from '../i18n.jsx';

export function countActiveFilters(filters) {
  return ['q', 'category', 'condition', 'city', 'min', 'max'].filter((key) => {
    const value = filters[key];
    return value !== '' && value !== null && value !== undefined;
  }).length;
}

export default function FilterPanel({ filters, onChange, onClear, compact = false }) {
  const { t } = useI18n();
  const activeCount = countActiveFilters(filters);

  return (
    <div className={`filter-panel ${compact ? 'filter-panel--compact' : ''}`.trim()}>
      <div className="filter-panel__head">
        <span className="filter-panel__title">
          <SlidersHorizontal size={18} aria-hidden="true" />
          {t('explore.filters')}
          {activeCount > 0 && <span className="filter-count">{activeCount}</span>}
        </span>
        {activeCount > 0 && (
          <button type="button" className="link-btn link-btn--sm" onClick={onClear}>
            <RotateCcw size={13} aria-hidden="true" />
            {t('explore.clearAll')}
          </button>
        )}
      </div>

      <div className="field">
        <label htmlFor={`filter-category-${compact ? 'm' : 'd'}`}>{t('explore.category')}</label>
        <select
          id={`filter-category-${compact ? 'm' : 'd'}`}
          value={filters.category || ''}
          onChange={(event) => onChange({ category: event.target.value })}
        >
          <option value="">{t('explore.allCategories')}</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {t(`categories.${item}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <span className="field-label">{t('explore.condition')}</span>
        <div className="chip-grid">
          {CONDITIONS.map((item) => {
            const active = filters.condition === item;
            return (
              <button
                key={item}
                type="button"
                className={`filter-chip ${active ? 'is-active' : ''}`.trim()}
                aria-pressed={active}
                onClick={() => onChange({ condition: active ? '' : item })}
              >
                {t(`conditions.${item}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="field">
        <label htmlFor={`filter-city-${compact ? 'm' : 'd'}`}>{t('explore.city')}</label>
        <select
          id={`filter-city-${compact ? 'm' : 'd'}`}
          value={filters.city || ''}
          onChange={(event) => onChange({ city: event.target.value })}
        >
          <option value="">{t('explore.allCities')}</option>
          {CITIES.map((item) => (
            <option key={item} value={item}>
              {t(`cities.${item}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <span className="field-label">{t('explore.price')}</span>
        <div className="price-range">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="10"
            placeholder={t('explore.min')}
            aria-label={t('explore.min')}
            value={filters.min ?? ''}
            onChange={(event) => onChange({ min: event.target.value })}
          />
          <span aria-hidden="true">—</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="10"
            placeholder={t('explore.max')}
            aria-label={t('explore.max')}
            value={filters.max ?? ''}
            onChange={(event) => onChange({ max: event.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
