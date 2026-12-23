import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  Eye,
  HandCoins,
  Heart,
  LayoutDashboard,
  MessageCircle,
  Package,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import ListingCard from '../components/ListingCard.jsx';
import {
  AuthGate,
  Avatar,
  CategoryIcon,
  DealBadge,
  EmptyState,
  ErrorState,
  Modal,
  OfferStatus,
  PageLoader,
  Spinner,
} from '../components/Ui.jsx';

const TABS = [
  { value: 'listings', label: 'dashboard.tabsListings' },
  { value: 'received', label: 'dashboard.tabsReceived' },
  { value: 'sent', label: 'dashboard.tabsSent' },
  { value: 'saved', label: 'dashboard.tabsSaved' },
];

export default function DashboardPage() {
  const { t, localized, formatPrice, formatRelative } = useI18n();
  const { user, ready, toast, badges, refreshBadges } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const tab = TABS.some((item) => item.value === tabParam) ? tabParam : 'listings';
  const setTab = (value) => setSearchParams({ tab: value }, { replace: true });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [chatBusyId, setChatBusyId] = useState(null);
  const [soldBusyId, setSoldBusyId] = useState(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const result = await api.overview();
        setData(result);
        setError('');
      } catch (err) {
        if (silent) toast(errorText(err, t), 'error');
        else setError(errorText(err, t));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [t, toast],
  );

  useEffect(() => {
    if (!ready || !user) {
      setData(null);
      setLoading(false);
      return;
    }
    load(false);
  }, [ready, user, load]);

  const refresh = useCallback(async () => {
    await load(true);
    refreshBadges();
  }, [load, refreshBadges]);

  const markSold = async (listing) => {
    if (soldBusyId) return;
    setSoldBusyId(listing.id);
    try {
      await api.markListingSold(listing.id);
      toast(t('dashboard.soldToast'), 'success');
      await refresh();
    } catch (err) {
      toast(errorText(err, t), 'error');
    } finally {
      setSoldBusyId(null);
    }
  };

  const openChat = async (offer, kind) => {
    if (chatBusyId) return;
    setChatBusyId(offer.id);
    try {
      const otherId = kind === 'received' ? offer.buyerId : offer.sellerId;
      const result = await api.startConversation({ userId: otherId, listingId: offer.listingId });
      navigate(`/messages/${result.conversation.id}`);
    } catch (err) {
      toast(errorText(err, t), 'error');
    } finally {
      setChatBusyId(null);
    }
  };

  const confirmAction = async () => {
    if (!confirm || modalBusy) return;
    setModalBusy(true);
    try {
      if (confirm.type === 'sold') {
        await api.markListingSold(confirm.listing.id);
        toast(t('dashboard.soldToast'), 'success');
      } else {
        const action = confirm.type === 'accept' ? 'accept' : 'refuse';
        await api.respondOffer(confirm.offer.id, action);
        toast(
          t(action === 'accept' ? 'dashboard.offerAcceptedToast' : 'dashboard.offerRefusedToast'),
          action === 'accept' ? 'success' : 'info',
        );
      }
      setConfirm(null);
      await refresh();
    } catch (err) {
      toast(errorText(err, t), 'error');
    } finally {
      setModalBusy(false);
    }
  };

  if (!ready) {
    return (
      <div className="container page-loader-wrap">
        <PageLoader />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="dashboard-page">
        <section className="page-head page-head--dashboard">
          <div className="container">
            <span className="eyebrow eyebrow--terracotta">{t('nav.dashboard')}</span>
            <h1>{t('dashboard.title')}</h1>
            <p>{t('dashboard.subtitle')}</p>
          </div>
        </section>
        <div className="container">
          <AuthGate icon={LayoutDashboard} title={t('dashboard.title')} text={t('auth.welcomeSub')} />
        </div>
      </div>
    );
  }

  const listings = data?.listings || [];
  const offersReceived = data?.offersReceived || [];
  const offersSent = data?.offersSent || [];
  const saved = data?.saved || [];
  const stats = data?.stats || {};
  const pendingReceived = offersReceived.filter((offer) => offer.status === 'pending').length;
  const joinedYear = user.joinedAt ? new Date(user.joinedAt).getFullYear() : null;

  const statCards = [
    { key: 'active', icon: Package, value: stats.activeListings || 0, label: t('dashboard.statActive'), tone: 'forest' },
    { key: 'sold', icon: Check, value: stats.soldListings || 0, label: t('dashboard.statSold'), tone: 'sage' },
    { key: 'pending', icon: HandCoins, value: stats.pendingOffers || 0, label: t('dashboard.statPending'), tone: 'terracotta' },
    { key: 'sent', icon: MessageCircle, value: stats.offersSent || 0, label: t('dashboard.statSent'), tone: 'ocean' },
    { key: 'saved', icon: Heart, value: stats.savedCount || 0, label: t('dashboard.statSaved'), tone: 'gold' },
    { key: 'views', icon: Eye, value: stats.totalViews || 0, label: t('dashboard.statViews'), tone: 'forest' },
  ];

  const tabCount = {
    listings: listings.length,
    received: pendingReceived,
    sent: offersSent.length,
    saved: saved.length,
  };

  const confirmContent = confirm
    ? confirm.type === 'sold'
      ? {
          title: t('dashboard.markSoldTitle'),
          text: t('dashboard.markSoldText'),
          label: t('dashboard.confirmSold'),
          tone: 'primary',
        }
      : confirm.type === 'accept'
        ? {
            title: t('dashboard.acceptedOfferTitle'),
            text: t('dashboard.acceptedOfferText'),
            label: t('common.confirm'),
            tone: 'primary',
          }
        : {
            title: t('dashboard.refusedOfferTitle'),
            text: t('dashboard.refusedOfferText'),
            label: t('offers.refuse'),
            tone: 'danger',
          }
    : null;

  const renderOffer = (offer, kind) => {
    const other = kind === 'received' ? offer.buyer : offer.seller;
    const listing = offer.listing;
    const listingPrice = Number(listing?.price) || 0;
    const amount = Number(offer.amount) || 0;
    const discount = listingPrice > 0 ? Math.max(0, Math.round(((listingPrice - amount) / listingPrice) * 100)) : 0;
    const chatBusy = chatBusyId === offer.id;

    return (
      <article key={offer.id} className="offer-card">
        <header className="offer-card__head">
          <div className="offer-card__party">
            <Avatar user={other} size="md" />
            <div>
              <strong>{other?.name || t('messages.system')}</strong>
              <span>
                {kind === 'received' ? t('offers.buyer') : t('offers.seller')}
                {other?.city ? ` · ${t(`cities.${other.city}`)}` : ''}
              </span>
            </div>
          </div>
          <OfferStatus status={offer.status} />
        </header>

        <div className="offer-card__grid">
          <div className="offer-card__amount-block">
            <span className="offer-card__kicker">{t('dashboard.offerAmount')}</span>
            <strong className="offer-card__amount">{formatPrice(amount)}</strong>
            {discount > 0 && (
              <span className="offer-card__discount">
                <Sparkles size={14} aria-hidden="true" />
                {t('dashboard.discount', { percent: discount })}
              </span>
            )}
            <div className="offer-card__note">
              <span>{kind === 'received' ? t('dashboard.messageLabel') : t('offers.message')}</span>
              <p>{offer.message ? localized(offer.message) : t('dashboard.noMessage')}</p>
            </div>
          </div>

          <div className="offer-listing-mini">
            {listing ? (
              <>
                <Link to={`/listing/${listing.id}`} className="offer-listing-mini__media" aria-label={localized(listing.title)}>
                  {listing.images?.[0]?.url ? (
                    <img src={mediaUrl(listing.images[0].url)} alt="" />
                  ) : (
                    <CategoryIcon category={listing.category} size={26} />
                  )}
                </Link>
                <div className="offer-listing-mini__body">
                  <span className="offer-card__kicker">{t('dashboard.offerFor')}</span>
                  <Link to={`/listing/${listing.id}`} className="offer-listing-mini__title">
                    {localized(listing.title)}
                  </Link>
                  <span className="offer-listing-mini__price">{t('dashboard.listPrice', { price: formatPrice(listingPrice) })}</span>
                  <span className="offer-listing-mini__meta">
                    {t(`categories.${listing.category}`)} · {t(`cities.${listing.city}`)}
                  </span>
                  <time>{formatRelative(offer.createdAt)}</time>
                </div>
              </>
            ) : (
              <p className="offer-listing-mini__missing">{t('listing.notFound')}</p>
            )}
          </div>
        </div>

        <footer className="offer-card__footer">
          {listing && (
            <Link to={`/listing/${listing.id}`} className="btn btn--soft btn--sm">
              {t('offers.viewListing')}
            </Link>
          )}
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => openChat(offer, kind)}
            disabled={chatBusy}
          >
            {chatBusy ? <Spinner size={15} /> : <MessageCircle size={15} aria-hidden="true" />}
            {t('dashboard.openMessages')}
          </button>
          {kind === 'received' && offer.status === 'pending' && (
            <div className="offer-card__response">
              <button type="button" className="btn btn--danger-soft btn--sm" onClick={() => setConfirm({ type: 'refuse', offer })}>
                <X size={15} aria-hidden="true" />
                {t('offers.refuse')}
              </button>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => setConfirm({ type: 'accept', offer })}>
                <Check size={15} aria-hidden="true" />
                {t('offers.accept')}
              </button>
            </div>
          )}
        </footer>
      </article>
    );
  };

  const renderPanel = () => {
    if (loading) {
      return (
        <div className="dash-loading">
          <PageLoader />
        </div>
      );
    }
    if (error) {
      return <ErrorState message={error} onRetry={() => load(false)} />;
    }
    if (!data) return null;

    if (tab === 'listings') {
      if (listings.length === 0) {
        return (
          <EmptyState
            icon={Package}
            title={t('dashboard.emptyListings')}
            text={t('dashboard.emptyListingsText')}
            action={
              <Link to="/sell" className="btn btn--primary btn--sm">
                <Plus size={16} aria-hidden="true" />
                {t('dashboard.startSelling')}
              </Link>
            }
          />
        );
      }
      return (
        <div className="dash-listing-list">
          {listings.map((listing) => {
            const sold = listing.status === 'sold';
            return (
              <article key={listing.id} className={`dash-listing ${sold ? 'dash-listing--sold' : ''}`.trim()}>
                <Link to={`/listing/${listing.id}`} className="dash-listing__media" aria-label={localized(listing.title)}>
                  {listing.images?.[0]?.url ? (
                    <img src={mediaUrl(listing.images[0].url)} alt="" />
                  ) : (
                    <CategoryIcon category={listing.category} size={30} />
                  )}
                  {sold && <span className="dash-listing__sold">{t('listing.sold')}</span>}
                </Link>

                <div className="dash-listing__body">
                  <div className="dash-listing__top">
                    <Link to={`/listing/${listing.id}`} className="dash-listing__title">
                      {localized(listing.title)}
                    </Link>
                    {!sold && listing.deal && <DealBadge deal={listing.deal} />}
                  </div>
                  <div className="dash-listing__meta">
                    <span>{t(`categories.${listing.category}`)}</span>
                    <span>{t(`conditions.${listing.condition}`)}</span>
                    <span>{t(`cities.${listing.city}`)}</span>
                    <span>
                      <Eye size={14} aria-hidden="true" />
                      {t('dashboard.listingViews', { count: listing.views || 0 })}
                    </span>
                  </div>
                  <div className="dash-listing__bottom">
                    <strong className="dash-listing__price">{formatPrice(listing.price)}</strong>
                    {listing.pendingOffers > 0 && !sold && (
                      <span className="dash-listing__offers">
                        <HandCoins size={14} aria-hidden="true" />
                        {t('dashboard.offersOnListing', { count: listing.pendingOffers })}
                      </span>
                    )}
                    <time>{formatRelative(listing.createdAt)}</time>
                  </div>
                </div>

                <div className="dash-listing__actions">
                  <Link to={`/listing/${listing.id}`} className="btn btn--soft btn--sm">
                    {t('dashboard.viewListing')}
                  </Link>
                  {!sold && (
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setConfirm({ type: 'sold', listing })}
                      disabled={soldBusyId === listing.id}
                    >
                      {soldBusyId === listing.id ? <Spinner size={15} /> : <Check size={15} aria-hidden="true" />}
                      {t('dashboard.markSold')}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      );
    }

    if (tab === 'received') {
      if (offersReceived.length === 0) {
        return (
          <EmptyState
            icon={HandCoins}
            title={t('dashboard.emptyReceived')}
            text={t('dashboard.emptyReceivedText')}
          />
        );
      }
      return <div className="offer-list">{offersReceived.map((offer) => renderOffer(offer, 'received'))}</div>;
    }

    if (tab === 'sent') {
      if (offersSent.length === 0) {
        return (
          <EmptyState
            icon={HandCoins}
            title={t('dashboard.emptySent')}
            text={t('dashboard.emptySentText')}
            action={
              <Link to="/explore" className="btn btn--primary btn--sm">
                {t('dashboard.browseItems')}
              </Link>
            }
          />
        );
      }
      return <div className="offer-list">{offersSent.map((offer) => renderOffer(offer, 'sent'))}</div>;
    }

    if (saved.length === 0) {
      return (
        <EmptyState
          icon={Heart}
          title={t('dashboard.emptySaved')}
          text={t('dashboard.emptySavedText')}
          action={
            <Link to="/explore" className="btn btn--primary btn--sm">
              {t('dashboard.browseItems')}
            </Link>
          }
        />
      );
    }
    return (
      <div className="listing-grid listing-grid--three">
        {saved.map((listing) => (
          <ListingCard
            key={listing.id}
            listing={listing}
            onSaveToggle={(id, isSaved) => {
              if (isSaved) return;
              setData((prev) =>
                prev
                  ? {
                      ...prev,
                      saved: prev.saved.filter((item) => item.id !== id),
                      stats: { ...prev.stats, savedCount: Math.max(0, (prev.stats.savedCount || 0) - 1) },
                    }
                  : prev,
              );
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="dashboard-page">
      <section className="page-head page-head--dashboard">
        <div className="container dashboard-head">
          <div className="dashboard-head__user">
            <Avatar user={user} size="lg" />
            <div>
              <span className="eyebrow eyebrow--terracotta">{t('nav.dashboard')}</span>
              <h1>{t('dashboard.welcome', { name: user.name?.split(' ')[0] || user.name })}</h1>
              <p>{t('dashboard.subtitle')}</p>
              {joinedYear && (
                <span className="dashboard-head__since">{t('dashboard.memberSince', { year: joinedYear })}</span>
              )}
            </div>
          </div>
          <div className="dashboard-head__actions">
            <Link to="/messages" className="btn btn--outline btn--sm">
              <MessageCircle size={16} aria-hidden="true" />
              {t('nav.messages')}
              {badges.unreadMessages > 0 && <span className="count-badge">{badges.unreadMessages > 9 ? '9+' : badges.unreadMessages}</span>}
            </Link>
            <Link to="/sell" className="btn btn--terracotta btn--sm">
              <Plus size={16} aria-hidden="true" />
              {t('nav.sell')}
            </Link>
          </div>
        </div>
      </section>

      <div className="container dashboard-layout">
        <section className="dash-stats" aria-label={t('dashboard.statsTitle')}>
          {statCards.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.key} className={`dash-stat dash-stat--${item.tone}`}>
                <span className="dash-stat__icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <strong>{item.value}</strong>
                  <span>{item.label}</span>
                </div>
              </div>
            );
          })}
        </section>

        <div className="dash-tabs" role="tablist" aria-label={t('nav.dashboard')}>
          {TABS.map((item) => {
            const active = tab === item.value;
            const count = tabCount[item.value];
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                className={`dash-tab ${active ? 'is-active' : ''}`.trim()}
                onClick={() => setTab(item.value)}
              >
                {t(item.label)}
                {count > 0 && <span className="dash-tab__badge">{count}</span>}
              </button>
            );
          })}
        </div>

        <section className="dash-panel" role="tabpanel">
          {renderPanel()}
        </section>

        <p className="dashboard-note">
          <Sparkles size={15} aria-hidden="true" />
          {t('dashboard.accountNote')}
        </p>
      </div>

      <Modal open={Boolean(confirm)} onClose={() => !modalBusy && setConfirm(null)} title={confirmContent?.title} size="sm">
        <p className="modal-lead">{confirmContent?.text}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn--ghost" onClick={() => setConfirm(null)} disabled={modalBusy}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className={`btn ${confirmContent?.tone === 'danger' ? 'btn--danger' : 'btn--primary'}`}
            onClick={confirmAction}
            disabled={modalBusy}
          >
            {modalBusy ? <Spinner size={17} /> : confirmContent?.tone === 'danger' ? <X size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
            {confirmContent?.label}
          </button>
        </div>
      </Modal>
    </div>
  );
}
