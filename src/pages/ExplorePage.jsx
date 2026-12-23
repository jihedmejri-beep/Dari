import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../api.js';
import { useI18n, errorText } from '../i18n.jsx';
import FilterPanel, { countActiveFilters } from '../components/FilterPanel.jsx';
import ListingCard from '../components/ListingCard.jsx';
import { EmptyState, ErrorState, Modal, SkeletonCard } from '../components/Ui.jsx';

const SORTS = [
  { value: 'smart', key: 'explore.sortSmart' },
  { value: 'savings', key: 'explore.sortSavings' },
  { value: 'price_asc', key: 'explore.sortPriceAsc' },
  { value: 'price_desc', key: 'explore.sortPriceDesc' },
  { value: 'newest', key: 'explore.sortNewest' },
];

export default function ExplorePage() {
  const { t, formatPrice } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
      condition: searchParams.get('condition') || '',
      city: searchParams.get('city') || '',
      min: searchParams.get('min') || '',
      max: searchParams.get('max') || '',
      sort: searchParams.get('sort') || 'smart',
    }),
    [searchParams],
  );

  const updateFilters = (patch) => {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (key === 'sort' && value === 'smart') continue;
      if (value !== '' && value !== null && value !== undefined) params.set(key, String(value));
    }
    setSearchParams(params, { replace: true });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.listings(
          {
            q: filters.q.trim(),
            category: filters.category,
            condition: filters.condition,
            city: filters.city,
            min: filters.min,
            max: filters.max,
            sort: filters.sort,
            limit: 60,
          },
          { signal: controller.signal },
        );
        setItems(data.items || []);
        setTotal(data.total || 0);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setError(errorText(err, t));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, reloadKey, t]);

  const activeCount = countActiveFilters(filters);

  const chips = [];
  if (filters.q.trim()) chips.push({ key: 'q', label: `“${filters.q.trim()}”` });
  if (filters.category) chips.push({ key: 'category', label: t(`categories.${filters.category}`) });
  if (filters.condition) chips.push({ key: 'condition', label: t(`conditions.${filters.condition}`) });
  if (filters.city) chips.push({ key: 'city', label: t(`cities.${filters.city}`) });
  if (filters.min || filters.max) {
    const min = filters.min || '0';
    const max = filters.max || '∞';
    chips.push({ key: 'price', label: `${formatPrice(min)} – ${filters.max ? formatPrice(max) : '∞'}` });
  }

  const removeChip = (key) => {
    if (key === 'price') updateFilters({ min: '', max: '' });
    else updateFilters({ [key]: '' });
  };

  const handleSaveToggle = (id, saved) => {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, savedByMe: saved } : item)));
  };

  return (
    <div className="explore-page">
      <section className="page-head page-head--explore">
        <div className="container">
          <div className="page-head__inner">
            <div>
              <span className="eyebrow eyebrow--terracotta">{t('nav.explore')}</span>
              <h1>{t('explore.title')}</h1>
              <p>{t('explore.subtitle')}</p>
            </div>
          </div>
          <form className="explore-search" role="search" onSubmit={(event) => event.preventDefault()}>
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={filters.q}
              onChange={(event) => updateFilters({ q: event.target.value })}
              placeholder={t('explore.searchPlaceholder')}
              aria-label={t('common.search')}
            />
            {filters.q && (
              <button type="button" className="icon-btn icon-btn--sm" onClick={() => updateFilters({ q: '' })} aria-label={t('explore.clearAll')}>
                <X size={17} />
              </button>
            )}
          </form>
        </div>
      </section>

      <div className="container explore-layout">
        <aside className="explore-sidebar">
          <div className="filter-card">
            <FilterPanel filters={filters} onChange={updateFilters} onClear={clearFilters} />
          </div>
          <div className="explore-sidebar__note">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>{t('home.trustPoint1')}</p>
          </div>
        </aside>

        <main className="explore-results">
          <div className="results-bar">
            <div className="results-bar__count">
              <strong>{total === 1 ? t('explore.result') : t('explore.results', { count: total })}</strong>
              {loading && <span>{t('common.loading')}</span>}
            </div>
            <div className="results-bar__actions">
              <button
                type="button"
                className="btn btn--outline btn--sm mobile-filter-btn"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                {t('explore.mobileFilters')}
                {activeCount > 0 && <span className="filter-count">{activeCount}</span>}
              </button>
              <label className="sort-control">
                <ArrowUpDown size={15} aria-hidden="true" />
                <span className="sr-only">{t('explore.sort')}</span>
                <select value={filters.sort} onChange={(event) => updateFilters({ sort: event.target.value })} aria-label={t('explore.sort')}>
                  {SORTS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {t(item.key)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="active-chips">
              {chips.map((chip) => (
                <button key={chip.key} type="button" className="active-chip" onClick={() => removeChip(chip.key)}>
                  {chip.label}
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
              <button type="button" className="link-btn link-btn--sm" onClick={clearFilters}>
                {t('explore.clearAll')}
              </button>
            </div>
          )}

          {loading ? (
            <div className="listing-grid listing-grid--three">
              {Array.from({ length: 6 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Search}
              title={t('explore.noTitle')}
              text={t('explore.noText')}
              action={
                <button type="button" className="btn btn--primary btn--sm" onClick={clearFilters}>
                  {t('explore.clearAll')}
                </button>
              }
            />
          ) : (
            <div className="listing-grid listing-grid--three">
              {items.map((listing) => (
                <ListingCard key={listing.id} listing={listing} onSaveToggle={handleSaveToggle} />
              ))}
            </div>
          )}
        </main>
      </div>

      <Modal open={mobileFiltersOpen} onClose={() => setMobileFiltersOpen(false)} title={t('explore.filters')} size="sheet">
        <FilterPanel filters={filters} onChange={updateFilters} onClear={clearFilters} compact />
        <div className="modal-actions modal-actions--sticky">
          <button type="button" className="btn btn--ghost" onClick={clearFilters}>
            {t('explore.clearAll')}
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setMobileFiltersOpen(false)}>
            {t('explore.apply')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
