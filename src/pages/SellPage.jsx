import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CircleCheck,
  HandCoins,
  MessageCircleQuestion,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { CATEGORIES, CITIES, CONDITIONS } from '../constants.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import PhotoUploader from '../components/PhotoUploader.jsx';
import { AuthGate, CategoryIcon, PageLoader, Spinner } from '../components/Ui.jsx';

const EMPTY_SPECS = { dimensions: '', material: '', brand: '', color: '' };

export default function SellPage() {
  const { t, lang, formatPrice } = useI18n();
  const { user, ready, toast, refreshBadges } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawMode = searchParams.get('mode') === 'question' ? 'question' : 'deal';

  const [mode, setMode] = useState(rawMode);
  const [photos, setPhotos] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('sofa');
  const [condition, setCondition] = useState('good');
  const [city, setCity] = useState(user?.city || 'tunis');
  const [price, setPrice] = useState('');
  const [specs, setSpecs] = useState(EMPTY_SPECS);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const errorRef = useRef(null);

  useEffect(() => {
    setMode(rawMode);
    setResult(null);
    setError('');
  }, [rawMode]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [error]);

  useEffect(() => {
    if (user?.city) setCity(user.city);
  }, [user?.city]);

  const switchMode = (next) => {
    if (next === mode) return;
    if (next === 'question' && photos.length > 4) {
      setPhotos((list) => list.slice(0, 4));
      toast(t('sell.maxPhotos', { count: 4 }), 'info');
    }
    setMode(next);
    setError('');
    setSearchParams({ mode: next }, { replace: true });
  };

  const resetForm = () => {
    setPhotos([]);
    setTitle('');
    setDescription('');
    setBody('');
    setCategory('sofa');
    setCondition('good');
    setCity(user?.city || 'tunis');
    setPrice('');
    setSpecs(EMPTY_SPECS);
    setTerms(false);
    setError('');
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');

    if (!terms) {
      setError(t('errors.TERMS_REQUIRED'));
      return;
    }
    if (mode === 'deal' && photos.length === 0) {
      setError(t('errors.PHOTOS_REQUIRED'));
      return;
    }

    const images = photos.map((item) => ({ url: item.url }));
    let payload;
    if (mode === 'deal') {
      payload = {
        type: 'deal',
        category,
        title: title.trim(),
        description: description.trim(),
        price: Math.round(Number(price)),
        condition,
        city,
        specs: Object.fromEntries(Object.entries(specs).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value)),
        images,
        acceptTerms: terms,
      };
    } else {
      payload = {
        type: 'question',
        category,
        title: title.trim(),
        body: body.trim(),
        images,
        acceptTerms: terms,
      };
    }

    setBusy(true);
    try {
      const data = await api.createPost(payload);
      setResult({
        type: mode,
        listingId: data.listing?.id || null,
        postId: data.post?.id || null,
      });
      toast(mode === 'deal' ? t('sell.successDealTitle') : t('sell.successQuestionTitle'), 'success');
      refreshBadges();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  const photoHint = mode === 'deal' ? t('sell.photosHintDeal') : t('sell.photosHintQuestion');
  const previewTitle = title.trim() || (mode === 'deal' ? t('sell.titlePlaceholder') : t('sell.questionTitlePlaceholder'));

  return (
    <div className="sell-page">
      <section className="page-head page-head--sell">
        <div className="container">
          <span className="eyebrow eyebrow--terracotta">{t('nav.sell')}</span>
          <h1>{t('sell.title')}</h1>
          <p>{t('sell.subtitle')}</p>
        </div>
      </section>

      {!ready ? (
        <PageLoader />
      ) : !user ? (
        <div className="container sell-gate">
          <AuthGate icon={HandCoins} title={t('sell.loginTitle')} text={t('sell.loginText')} buttonLabel={t('sell.loginBtn')} />
        </div>
      ) : result ? (
        <div className="container sell-success-wrap">
          <div className="success-card">
            <span className="state-card__icon state-card__icon--success">
              <CircleCheck size={38} aria-hidden="true" />
            </span>
            <span className="eyebrow eyebrow--terracotta">{t('nav.sell')}</span>
            <h2>{result.type === 'deal' ? t('sell.successDealTitle') : t('sell.successQuestionTitle')}</h2>
            <p>{result.type === 'deal' ? t('sell.successDealText') : t('sell.successQuestionText')}</p>
            <div className="success-card__actions">
              {result.type === 'deal' && result.listingId && (
                <Link to={`/listing/${result.listingId}`} className="btn btn--primary">
                  {t('sell.viewListing')}
                  <ArrowRight size={16} aria-hidden="true" className="rtl-flip" />
                </Link>
              )}
              {result.type === 'question' && (
                <Link to={result.postId ? `/community#post-${result.postId}` : '/community'} className="btn btn--primary">
                  {t('sell.goCommunity')}
                  <ArrowRight size={16} aria-hidden="true" className="rtl-flip" />
                </Link>
              )}
              <Link to="/dashboard" className="btn btn--outline">
                {t('sell.goDashboard')}
              </Link>
              <button type="button" className="btn btn--ghost" onClick={resetForm}>
                {t('sell.sellAnother')}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="container sell-layout">
          <form className="sell-form-card" onSubmit={submit}>
            <div className="sell-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'deal'}
                className={`sell-tab ${mode === 'deal' ? 'is-active' : ''}`.trim()}
                onClick={() => switchMode('deal')}
              >
                <HandCoins size={18} aria-hidden="true" />
                {t('sell.dealTab')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'question'}
                className={`sell-tab ${mode === 'question' ? 'is-active' : ''}`.trim()}
                onClick={() => switchMode('question')}
              >
                <MessageCircleQuestion size={18} aria-hidden="true" />
                {t('sell.questionTab')}
              </button>
            </div>

            <div className="form-section">
              <div className="form-section__head">
                <h2>
                  {t('sell.photos')}
                  {mode === 'deal' ? ' *' : ` (${t('common.optional')})`}
                </h2>
              </div>
              <PhotoUploader
                photos={photos}
                onChange={setPhotos}
                max={mode === 'deal' ? 5 : 4}
                hint={mode === 'deal' ? t('sell.photosHintDeal') : t('sell.photosHintQuestion')}
              />
            </div>

            <div className="form-section">
              <div className="field">
                <label htmlFor="sell-title">{mode === 'deal' ? t('sell.titleLabel') : t('sell.questionTitleLabel')}</label>
                <input
                  id="sell-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={mode === 'deal' ? t('sell.titlePlaceholder') : t('sell.questionTitlePlaceholder')}
                  minLength={mode === 'deal' ? 5 : 8}
                  maxLength={mode === 'deal' ? 110 : 130}
                  required
                />
                <small className="field-hint">
                  {t('sell.charCount', { count: title.length })} / {mode === 'deal' ? 110 : 130}
                </small>
              </div>

              <div className="field">
                <label htmlFor="sell-body">{mode === 'deal' ? t('sell.descLabel') : t('sell.questionBodyLabel')}</label>
                <textarea
                  id="sell-body"
                  rows={6}
                  value={mode === 'deal' ? description : body}
                  onChange={(event) => (mode === 'deal' ? setDescription(event.target.value) : setBody(event.target.value))}
                  placeholder={mode === 'deal' ? t('sell.descPlaceholder') : t('sell.questionBodyPlaceholder')}
                  minLength={mode === 'deal' ? 20 : 15}
                  maxLength={mode === 'deal' ? 2500 : 3000}
                  required
                />
                <small className="field-hint">
                  {t('sell.charCount', { count: (mode === 'deal' ? description : body).length })}
                </small>
              </div>
            </div>

            <div className="form-section">
              <div className="form-grid form-grid--three">
                <div className="field">
                  <label htmlFor="sell-category">{t('sell.category')}</label>
                  <select id="sell-category" value={category} onChange={(event) => setCategory(event.target.value)} required>
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {t(`categories.${item}`)}
                      </option>
                    ))}
                  </select>
                </div>

                {mode === 'deal' && (
                  <div className="field">
                    <label htmlFor="sell-condition">{t('sell.condition')}</label>
                    <select id="sell-condition" value={condition} onChange={(event) => setCondition(event.target.value)} required>
                      {CONDITIONS.map((item) => (
                        <option key={item} value={item}>
                          {t(`conditions.${item}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {mode === 'deal' && (
                  <div className="field">
                    <label htmlFor="sell-city">{t('sell.city')}</label>
                    <select id="sell-city" value={city} onChange={(event) => setCity(event.target.value)} required>
                      {CITIES.map((item) => (
                        <option key={item} value={item}>
                          {t(`cities.${item}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {mode === 'deal' && (
                <div className="field">
                  <label htmlFor="sell-price">{t('sell.price')}</label>
                  <div className="price-input-wrap">
                    <input
                      id="sell-price"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="500000"
                      step="1"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="1250"
                      required
                    />
                    <span>{lang === 'ar' ? 'د.ت' : 'TND'}</span>
                  </div>
                  <small className="field-hint">{t('sell.priceHint')}</small>
                </div>
              )}
            </div>

            {mode === 'deal' && (
              <div className="form-section">
                <div className="form-section__head form-section__head--compact">
                  <h2>{t('sell.specs')}</h2>
                  <p>{t('sell.specsHint')}</p>
                </div>
                <div className="form-grid form-grid--two">
                  {[
                    { key: 'dimensions', label: 'sell.dimensions', max: 90 },
                    { key: 'material', label: 'sell.material', max: 90 },
                    { key: 'brand', label: 'sell.brand', max: 90 },
                    { key: 'color', label: 'sell.color', max: 90 },
                  ].map((item) => (
                    <div className="field" key={item.key}>
                      <label htmlFor={`sell-${item.key}`}>{t(item.label)}</label>
                      <input
                        id={`sell-${item.key}`}
                        type="text"
                        value={specs[item.key]}
                        onChange={(event) => setSpecs((prev) => ({ ...prev, [item.key]: event.target.value }))}
                        maxLength={item.max}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="form-section form-section--submit">
              <label className="checkbox-row">
                <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} required />
                <span>{t('sell.terms')}</span>
              </label>

              {error && (
                <div className="form-alert" role="alert" ref={errorRef}>
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy}>
                {busy ? <Spinner size={19} /> : mode === 'deal' ? <HandCoins size={19} aria-hidden="true" /> : <MessageCircleQuestion size={19} aria-hidden="true" />}
                {busy ? t('sell.publishing') : mode === 'deal' ? t('sell.publishDeal') : t('sell.publishQuestion')}
              </button>
            </div>
          </form>

          <aside className="sell-sidebar">
            {mode === 'deal' && (
              <div className="preview-card">
                <span className="preview-card__eyebrow">{t('sell.previewTitle')}</span>
                <div className="preview-card__media">
                  {photos[0]?.url ? (
                    <img src={mediaUrl(photos[0].url)} alt="" />
                  ) : (
                    <span>
                      <CategoryIcon category={category} size={38} />
                    </span>
                  )}
                </div>
                <div className="preview-card__body">
                  <span className="preview-card__price">{price ? formatPrice(price) : formatPrice(0)}</span>
                  <strong className={title.trim() ? '' : 'is-placeholder'}>{previewTitle}</strong>
                  <span className="preview-card__meta">
                    {t(`categories.${category}`)} · {t(`conditions.${condition}`)} · {t(`cities.${city}`)}
                  </span>
                </div>
              </div>
            )}

            <div className="side-card side-card--tips">
              <span className="side-card__icon side-card__icon--gold">
                <Sparkles size={20} aria-hidden="true" />
              </span>
              <h3>{mode === 'deal' ? t('sell.tipsTitle') : t('sell.questionTipsTitle')}</h3>
              <ol className="guideline-list guideline-list--numbered">
                {(mode === 'deal' ? ['sell.tip1', 'sell.tip2', 'sell.tip3', 'sell.tip4'] : ['sell.qTip1', 'sell.qTip2', 'sell.qTip3']).map((key) => (
                  <li key={key}>{t(key)}</li>
                ))}
              </ol>
            </div>

            <div className="side-card side-card--auth">
              <span className="side-card__icon side-card__icon--sage">
                <ScanLine size={20} aria-hidden="true" />
              </span>
              <h3>{t('sell.authenticityTitle')}</h3>
              <p>{t('sell.authenticityText')}</p>
              <div className="auth-legend">
                <span>
                  <ShieldCheck size={15} aria-hidden="true" />
                  {t('sell.verifiedCamera')}
                </span>
                <span>
                  <ScanLine size={15} aria-hidden="true" />
                  {t('sell.verifiedNoAi')}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
