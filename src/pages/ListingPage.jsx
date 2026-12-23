import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock,
  Eye,
  Flag,
  HandCoins,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Ruler,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import ListingCard from '../components/ListingCard.jsx';
import OfferModal from '../components/OfferModal.jsx';
import ReportModal from '../components/ReportModal.jsx';
import {
  AuthBadge,
  Avatar,
  CategoryIcon,
  DealBadge,
  ErrorState,
  Modal,
  PageLoader,
  Spinner,
} from '../components/Ui.jsx';

const BREAKDOWN_KEYS = ['savings', 'trust', 'freshness', 'condition', 'completeness'];
const BREAKDOWN_LABELS = {
  savings: 'listing.savings',
  trust: 'listing.trust',
  freshness: 'listing.freshness',
  condition: 'listing.condition',
  completeness: 'listing.completeness',
};

export default function ListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, localized, formatPrice, formatDate, formatRelative } = useI18n();
  const { user, openAuth, toast, refreshBadges } = useApp();

  const [listing, setListing] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [messageBusy, setMessageBusy] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [confirmSold, setConfirmSold] = useState(false);
  const [soldBusy, setSoldBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveImage(0);
    api
      .listing(id)
      .then((data) => {
        if (!active) return;
        setListing(data.listing);
        setSimilar(data.similar || []);
        setSaved(Boolean(data.listing?.savedByMe));
      })
      .catch((err) => {
        if (active) setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const specItems = useMemo(() => {
    if (!listing?.specs) return [];
    const defs = [
      { key: 'dimensions', icon: Ruler, label: 'listing.dimensions' },
      { key: 'material', icon: Package, label: 'listing.material' },
      { key: 'brand', icon: BadgeCheck, label: 'listing.brand' },
      { key: 'color', icon: Sparkles, label: 'listing.color' },
    ];
    return defs
      .map((def) => ({ ...def, value: localized(listing.specs[def.key]) }))
      .filter((item) => item.value);
  }, [listing, localized]);

  if (loading) {
    return (
      <div className="container listing-loading">
        <PageLoader />
      </div>
    );
  }

  if (error || !listing) {
    const notFound = error?.code === 'LISTING_NOT_FOUND' || error?.status === 404;
    return (
      <div className="container listing-missing">
        <div className="state-card">
          <span className="state-card__icon">
            <Sparkles size={28} aria-hidden="true" />
          </span>
          <h2>{notFound ? t('listing.notFound') : t('common.error')}</h2>
          <p>{notFound ? t('listing.notFoundText') : errorText(error, t)}</p>
          <div className="state-card__actions">
            <Link to="/explore" className="btn btn--primary btn--sm">
              {t('dashboard.browseItems')}
            </Link>
            {!notFound && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setReloadKey((key) => key + 1)}>
                {t('common.retry')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const title = localized(listing.title);
  const description = localized(listing.description);
  const seller = listing.seller || {};
  const deal = listing.deal;
  const isOwner = Boolean(user && listing.isOwner);
  const sold = listing.status === 'sold';
  const images = listing.images || [];
  const currentImage = images[activeImage] || images[0] || null;
  const authenticity = currentImage?.authenticity || null;
  const verified = authenticity?.status === 'verified';
  const rating = Number(seller.rating) || 0;
  const reviewsCount = Number(seller.reviewsCount) || 0;
  const joinedYear = seller.joinedAt ? new Date(seller.joinedAt).getFullYear() : null;

  const reasonText = (reason) => {
    if (reason.code === 'belowMarket') return t('deals.belowMarket', { value: Math.abs(reason.value || 0) });
    if (reason.code === 'aboveMarket') return t('deals.aboveMarket', { value: Math.abs(reason.value || 0) });
    if (reason.code === 'cameraVerified') return t('deals.cameraVerified', { value: reason.value });
    if (reason.code === 'noAiSignals') return t('deals.noAiSignals');
    if (reason.code === 'topSeller') return t('deals.topSeller');
    if (reason.code === 'fresh') return t('deals.fresh');
    if (reason.code === 'complete') return t('deals.complete');
    return '';
  };

  const toggleSave = async () => {
    if (!user) {
      openAuth('login');
      return;
    }
    if (saveBusy) return;
    setSaveBusy(true);
    try {
      const data = await api.saveListing(listing.id);
      setSaved(data.saved);
      setListing((prev) => (prev ? { ...prev, savedByMe: data.saved } : prev));
      toast(data.saved ? t('listing.savedToast') : t('listing.unsavedToast'), 'success');
    } catch (err) {
      toast(errorText(err, t), 'error');
    } finally {
      setSaveBusy(false);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/listing/${listing.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: `${formatPrice(listing.price)} · Diar`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast(t('listing.shareCopied'), 'success');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(url);
          toast(t('listing.shareCopied'), 'success');
        } catch {
          toast(t('listing.shareUnsupported'), 'info');
        }
      }
    }
  };

  const openReport = () => {
    if (!user) {
      openAuth('login');
      return;
    }
    setReportOpen(true);
  };

  const makeOffer = () => {
    if (sold) return;
    if (!user) {
      openAuth('login');
      return;
    }
    setOfferOpen(true);
  };

  const messageSeller = async () => {
    if (isOwner) return;
    if (!user) {
      openAuth('login');
      return;
    }
    if (messageBusy) return;
    setMessageBusy(true);
    try {
      const data = await api.startConversation({ userId: seller.id, listingId: listing.id });
      navigate(`/messages/${data.conversation.id}`);
    } catch (err) {
      toast(errorText(err, t), 'error');
    } finally {
      setMessageBusy(false);
    }
  };

  const markSold = async () => {
    if (soldBusy) return;
    setSoldBusy(true);
    try {
      await api.markListingSold(listing.id);
      setListing((prev) => (prev ? { ...prev, status: 'sold' } : prev));
      setConfirmSold(false);
      toast(t('listing.soldToast'), 'success');
      refreshBadges();
    } catch (err) {
      toast(errorText(err, t), 'error');
    } finally {
      setSoldBusy(false);
    }
  };

  return (
    <div className="listing-page">
      <div className="container listing-topbar">
        <Link to="/explore" className="back-link">
          <ArrowLeft size={17} aria-hidden="true" className="rtl-flip" />
          {t('listing.back')}
        </Link>
        <div className="listing-topbar__actions">
          <button type="button" className="btn btn--soft btn--sm" onClick={share}>
            <Share2 size={15} aria-hidden="true" />
            {t('listing.share')}
          </button>
          <button type="button" className="btn btn--soft btn--sm" onClick={openReport}>
            <Flag size={15} aria-hidden="true" />
            {t('listing.report')}
          </button>
        </div>
      </div>

      <div className="container listing-layout">
        <div className="listing-main">
          <section className="listing-gallery">
            <div className="listing-gallery__main">
              {currentImage?.url ? (
                <img src={mediaUrl(currentImage.url)} alt={title} />
              ) : (
                <span className="listing-gallery__empty">
                  <CategoryIcon category={listing.category} size={52} />
                </span>
              )}
              <div className="listing-gallery__badges">
                <span className="badge badge--category">
                  <CategoryIcon category={listing.category} size={14} />
                  {t(`categories.${listing.category}`)}
                </span>
                {authenticity && <AuthBadge authenticity={authenticity} compact />}
              </div>
              {sold && <span className="sold-stamp sold-stamp--large">{t('listing.sold')}</span>}
            </div>
            {images.length > 1 && (
              <div className="listing-gallery__thumbs">
                {images.map((image, index) => (
                  <button
                    key={`${image.url}-${index}`}
                    type="button"
                    className={`listing-thumb ${index === activeImage ? 'is-active' : ''}`.trim()}
                    onClick={() => setActiveImage(index)}
                    aria-label={`${title} ${index + 1}`}
                  >
                    <img src={mediaUrl(image.url)} alt="" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <div className="listing-meta-row">
            <span className="meta-pill">{t(`conditions.${listing.condition}`)}</span>
            <span>
              <MapPin size={15} aria-hidden="true" />
              {t(`cities.${listing.city}`)}
            </span>
            <span>
              <Eye size={15} aria-hidden="true" />
              {t('listing.views', { count: listing.views || 0 })}
            </span>
            <span>
              <Clock size={15} aria-hidden="true" />
              {t('listing.posted', { time: formatRelative(listing.createdAt) })}
            </span>
          </div>

          <h1 className="listing-title">{title}</h1>

          {sold && (
            <div className="sold-banner">
              <Check size={17} aria-hidden="true" />
              {t('listing.soldBanner')}
            </div>
          )}

          <section className="content-card">
            <h2>{t('listing.description')}</h2>
            <p className="listing-description">{description}</p>
          </section>

          {specItems.length > 0 && (
            <section className="content-card">
              <h2>{t('listing.specs')}</h2>
              <dl className="spec-grid">
                {specItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.key} className="spec-item">
                      <dt>
                        <Icon size={16} aria-hidden="true" />
                        {t(item.label)}
                      </dt>
                      <dd>{item.value}</dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          )}

          {authenticity && (
            <section className="content-card auth-panel">
              <span className={`auth-panel__icon ${verified ? 'is-verified' : ''}`.trim()}>
                <ShieldCheck size={26} aria-hidden="true" />
              </span>
              <div>
                <h2>{t('listing.protectedTitle')}</h2>
                <p className="auth-panel__status">
                  {(verified ? t('listing.cameraVerified') : t('listing.noAiSignals'))}
                  {authenticity.checkedAt || listing.createdAt
                    ? ` · ${t('listing.checkedOn', { date: formatDate(authenticity.checkedAt || listing.createdAt) })}`
                    : ''}
                </p>
                <p>{t('listing.protectedText')}</p>
              </div>
            </section>
          )}

          {deal && (
            <section className="content-card deal-panel">
              <div className="deal-panel__head">
                <div>
                  <h2>{t('listing.dealTitle')}</h2>
                  <p>{t('listing.dealSub')}</p>
                </div>
                <DealBadge deal={deal} />
              </div>

              <div className="deal-panel__grid">
                <div className="deal-compare">
                  <div className="deal-compare__row">
                    <span>{t('listing.marketEstimate')}</span>
                    <s>{formatPrice(deal.marketPrice)}</s>
                  </div>
                  <div className="deal-compare__row deal-compare__row--strong">
                    <span>{t('listing.askingPrice')}</span>
                    <strong>{formatPrice(listing.price)}</strong>
                  </div>
                  {deal.savings > 0 && (
                    <div className="deal-compare__saving">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>
                        {t('listing.youSave')} <strong>{formatPrice(deal.savings)}</strong>
                      </span>
                      <span className="deal-compare__pct">{t('deals.belowMarket', { value: Math.round(deal.savingsPct) })}</span>
                    </div>
                  )}
                  <div className="deal-compare__time">
                    <Clock size={15} aria-hidden="true" />
                    {t(`deals.${deal.sellingTime}`)}
                  </div>
                </div>

                <div className="deal-breakdown">
                  <span className="deal-breakdown__title">{t('listing.breakdown')}</span>
                  {BREAKDOWN_KEYS.map((key) => (
                    <div key={key} className="bar-row">
                      <div className="bar-row__label">
                        <span>{t(BREAKDOWN_LABELS[key])}</span>
                        <strong>{deal.breakdown?.[key] ?? 0}</strong>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, deal.breakdown?.[key] ?? 0))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {deal.reasons?.length > 0 && (
                <ul className="deal-reasons">
                  {deal.reasons.map((reason, index) => (
                    <li key={`${reason.code}-${index}`}>
                      <span>
                        <Check size={13} aria-hidden="true" />
                      </span>
                      {reasonText(reason)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside className="listing-sidebar">
          <div className="buy-card">
            <div className="buy-card__price-row">
              <span className="buy-card__price">{formatPrice(listing.price)}</span>
              {deal && <DealBadge deal={deal} />}
            </div>
            {deal && deal.savings > 0 && (
              <p className="buy-card__market">
                {t('listing.marketEstimate')}: <s>{formatPrice(deal.marketPrice)}</s> · {t('listing.youSave')}{' '}
                <strong>{formatPrice(deal.savings)}</strong>
              </p>
            )}

            {sold ? (
              <div className="buy-card__sold">
                <Check size={18} aria-hidden="true" />
                {t('listing.soldBanner')}
              </div>
            ) : isOwner ? (
              <div className="buy-card__owner">
                <strong>{t('listing.ownerTitle')}</strong>
                <p>{t('listing.ownerText')}</p>
              </div>
            ) : (
              <div className="buy-card__primary">
                <button type="button" className="btn btn--primary btn--block" onClick={makeOffer}>
                  <HandCoins size={18} aria-hidden="true" />
                  {t('listing.makeOffer')}
                </button>
                <button type="button" className="btn btn--outline btn--block" onClick={messageSeller} disabled={messageBusy}>
                  {messageBusy ? <Spinner size={17} /> : <MessageCircle size={18} aria-hidden="true" />}
                  {t('listing.messageSeller')}
                </button>
              </div>
            )}

            <div className="buy-card__mini">
              <button type="button" className={`btn btn--soft btn--sm ${saved ? 'is-saved' : ''}`.trim()} onClick={toggleSave} disabled={saveBusy}>
                <Heart size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                {saved ? t('listing.saved') : t('listing.save')}
              </button>
              <button type="button" className="btn btn--soft btn--sm" onClick={share}>
                <Share2 size={16} aria-hidden="true" />
                {t('listing.share')}
              </button>
              <button type="button" className="btn btn--soft btn--sm" onClick={openReport}>
                <Flag size={16} aria-hidden="true" />
                {t('listing.report')}
              </button>
            </div>

            {isOwner && !sold && (
              <button type="button" className="btn btn--ghost btn--block btn--sm" onClick={() => setConfirmSold(true)}>
                <Check size={16} aria-hidden="true" />
                {t('listing.markSold')}
              </button>
            )}
            {isOwner && (
              <Link to="/dashboard?tab=listings" className="btn btn--dark btn--block btn--sm">
                {t('listing.goDashboard')}
              </Link>
            )}

            <ul className="buy-card__trust">
              <li>
                <ShieldCheck size={16} aria-hidden="true" />
                {t('home.trustPoint1')}
              </li>
              <li>
                <Lock size={16} aria-hidden="true" />
                {t('messages.safety')}
              </li>
              <li>
                <MessageCircle size={16} aria-hidden="true" />
                {t('home.trustPoint3')}
              </li>
            </ul>
          </div>

          <div className="seller-card">
            <h3>{t('listing.seller')}</h3>
            <div className="seller-card__head">
              <Avatar user={seller} size="lg" />
              <div>
                <strong>{seller.name}</strong>
                <span className="seller-card__rating">
                  <Star size={14} fill="currentColor" aria-hidden="true" />
                  {rating.toFixed(1)} · {t('dashboard.reviews', { count: reviewsCount })}
                </span>
                <span>{t(`cities.${seller.city || listing.city}`)}</span>
              </div>
            </div>
            {joinedYear && (
              <p className="seller-card__since">
                <BadgeCheck size={15} aria-hidden="true" />
                {t('listing.memberSince', { year: joinedYear })}
              </p>
            )}
            <p className="seller-card__note">
              <Sparkles size={15} aria-hidden="true" />
              {reviewsCount >= 10 && rating >= 4.7 ? t('deals.topSeller') : t('auth.benefit1')}
            </p>
          </div>

          <div className="side-tip-card">
            <h3>{t('listing.calloutTitle')}</h3>
            <p>{t('listing.calloutText')}</p>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="section listing-similar">
          <div className="container">
            <div className="section-head section-head--split">
              <div>
                <span className="eyebrow eyebrow--terracotta">{t('nav.explore')}</span>
                <h2>{t('listing.similar')}</h2>
              </div>
              <Link to={`/explore?category=${listing.category}`} className="btn btn--outline section-head__action">
                {t('common.viewAll')}
              </Link>
            </div>
            <div className="listing-grid listing-grid--four">
              {similar.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      <OfferModal open={offerOpen} onClose={() => setOfferOpen(false)} listing={listing} />
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="listing"
        targetId={listing.id}
        targetLabel={title}
      />
      <Modal open={confirmSold} onClose={() => setConfirmSold(false)} title={t('dashboard.markSoldTitle')} size="sm">
        <p className="modal-lead">{t('listing.confirmSold')}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn--ghost" onClick={() => setConfirmSold(false)} disabled={soldBusy}>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn--primary" onClick={markSold} disabled={soldBusy}>
            {soldBusy ? <Spinner size={17} /> : <Check size={17} aria-hidden="true" />}
            {t('dashboard.confirmSold')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
