import { useEffect, useState } from 'react';
import { CircleCheck, HandCoins } from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import { CategoryIcon, Modal, Spinner } from './Ui.jsx';

export default function OfferModal({ open, onClose, listing, onSent }) {
  const { t, lang, localized, formatPrice } = useI18n();
  const { toast, openAuth, user } = useApp();
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (open && listing) {
      setAmount(String(Math.max(1, Math.round((Number(listing.price) || 0) * 0.9))));
      setMessage('');
      setError('');
      setBusy(false);
      setSent(false);
    }
  }, [open, listing]);

  if (!listing) return null;

  const title = localized(listing.title);
  const price = Number(listing.price) || 0;
  const numericAmount = Number(amount);
  const previewDiscount = Number.isFinite(numericAmount) && price > 0 && numericAmount > 0
    ? Math.round(((price - numericAmount) / price) * 100)
    : null;

  const submit = async (event) => {
    event.preventDefault();
    if (!user) {
      openAuth('login');
      return;
    }
    setError('');
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      setError(t('errors.INVALID_AMOUNT'));
      return;
    }
    if (numericAmount > price) {
      setError(t('offers.aboveAsking'));
      return;
    }
    setBusy(true);
    try {
      const data = await api.createOffer({
        listingId: listing.id,
        amount: Math.round(numericAmount),
        message: message.trim(),
      });
      setSent(true);
      toast(t('offers.sentToast'), 'success');
      onSent?.(data.offer);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={sent ? undefined : t('offers.title')} size="sm">
      {sent ? (
        <div className="offer-success">
          <span className="state-card__icon state-card__icon--success">
            <CircleCheck size={34} aria-hidden="true" />
          </span>
          <h3>{t('offers.successTitle')}</h3>
          <p>{t('offers.successText')}</p>
          <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
            {t('offers.successBtn')}
          </button>
        </div>
      ) : (
        <form className="offer-form" onSubmit={submit}>
          <p className="modal-lead">{t('offers.sub')}</p>

          <div className="offer-listing">
            <div className="offer-listing__img">
              {listing.images?.[0]?.url ? (
                <img src={mediaUrl(listing.images[0].url)} alt={title} />
              ) : (
                <CategoryIcon category={listing.category} size={26} />
              )}
            </div>
            <div className="offer-listing__info">
              <strong>{title}</strong>
              <span>
                {t('offers.asking')}: <b>{formatPrice(price)}</b>
              </span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="offer-amount">{t('offers.yourOffer')}</label>
            <div className="price-input-wrap">
              <input
                id="offer-amount"
                type="number"
                inputMode="numeric"
                min="1"
                max={price}
                step="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
                autoFocus
              />
              <span>{lang === 'ar' ? 'د.ت' : 'TND'}</span>
            </div>
            <div className="quick-picks">
              <span>{t('offers.quick')}</span>
              {[90, 95, 100].map((percent) => {
                const value = Math.max(1, Math.round((price * percent) / 100));
                const active = Number(amount) === value;
                return (
                  <button
                    key={percent}
                    type="button"
                    className={`quick-chip ${active ? 'is-active' : ''}`.trim()}
                    onClick={() => setAmount(String(value))}
                  >
                    {percent}% · {formatPrice(value)}
                  </button>
                );
              })}
              {previewDiscount !== null && previewDiscount > 0 && (
                <span className="quick-save">{t('dashboard.discount', { percent: previewDiscount })}</span>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="offer-message">
              {t('offers.message')} <span className="label-optional">({t('common.optional')})</span>
            </label>
            <textarea
              id="offer-message"
              rows={3}
              maxLength={320}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t('offers.messagePlaceholder')}
            />
          </div>

          <p className="form-note">
            <HandCoins size={15} aria-hidden="true" />
            {t('offers.hint')}
          </p>

          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? <Spinner size={17} /> : <HandCoins size={17} aria-hidden="true" />}
              {busy ? t('offers.sending') : t('offers.send')}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
