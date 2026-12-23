import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, ShieldCheck } from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import { Avatar, CategoryIcon, DealBadge } from './Ui.jsx';

export default function ListingCard({ listing, showDeal = true, onSaveToggle }) {
  const { t, localized, formatPrice } = useI18n();
  const { user, openAuth, toast } = useApp();
  const [saved, setSaved] = useState(Boolean(listing.savedByMe));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSaved(Boolean(listing.savedByMe));
  }, [listing.savedByMe]);

  const title = localized(listing.title);

  const toggleSave = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      openAuth('login');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const result = await api.saveListing(listing.id);
      setSaved(result.saved);
      toast(result.saved ? t('listing.savedToast') : t('listing.unsavedToast'), 'success');
      onSaveToggle?.(listing.id, result.saved);
    } catch (error) {
      toast(errorText(error, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const verifiedCount = (listing.images || []).filter((image) => image?.authenticity?.status === 'verified').length;

  return (
    <article className={`card listing-card ${listing.status === 'sold' ? 'listing-card--sold' : ''}`.trim()}>
      <div className="card__media-wrap">
        <Link to={`/listing/${listing.id}`} className="card__media-link" aria-label={title}>
          <div className="card__media">
            {listing.images?.[0]?.url ? (
              <img src={mediaUrl(listing.images[0].url)} alt={title} loading="lazy" />
            ) : (
              <span className="card__media-empty">
                <CategoryIcon category={listing.category} size={34} />
              </span>
            )}
          </div>
        </Link>
        <span className="badge badge--category card__category">
          <CategoryIcon category={listing.category} size={14} />
          {t(`categories.${listing.category}`)}
        </span>
        <button
          type="button"
          className={`heart-btn ${saved ? 'is-saved' : ''}`.trim()}
          onClick={toggleSave}
          aria-pressed={saved}
          aria-label={saved ? t('listing.saved') : t('listing.save')}
          disabled={busy}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {listing.status === 'sold' ? (
          <span className="sold-stamp">{t('listing.sold')}</span>
        ) : (
          showDeal && listing.deal ? <DealBadge deal={listing.deal} /> : null
        )}
      </div>
      <div className="card__body">
        <div className="card__price-row">
          <span className="price">{formatPrice(listing.price)}</span>
          {showDeal && listing.deal && listing.status !== 'sold' && listing.deal.savingsPct > 0 && (
            <span className="card__market">{formatPrice(listing.deal.marketPrice)}</span>
          )}
        </div>
        <Link to={`/listing/${listing.id}`} className="card__title">
          {title}
        </Link>
        <div className="card__meta">
          <span>
            <MapPin size={14} aria-hidden="true" />
            {t(`cities.${listing.city}`)}
          </span>
          <span className="dot-sep" aria-hidden="true" />
          <span>{t(`conditions.${listing.condition}`)}</span>
        </div>
        <div className="card__footer">
          <span className="seller-mini">
            <Avatar user={listing.seller} size="sm" />
            <span className="seller-mini__name">{listing.seller?.name || 'Diar'}</span>
          </span>
          {verifiedCount > 0 && (
            <span className="card__verified" title={t('listing.cameraVerified')}>
              <ShieldCheck size={14} aria-hidden="true" />
              {t('home.heroVerified')}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
