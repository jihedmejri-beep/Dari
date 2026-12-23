import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronDown,
  Compass,
  Globe,
  HandCoins,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Plus,
  User,
  Users,
} from 'lucide-react';
import { api } from '../api.js';
import { LANGUAGES } from '../constants.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import { Avatar, Brand, EmptyState, Spinner } from './Ui.jsx';

const NAV_ITEMS = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/explore', key: 'nav.explore' },
  { to: '/community', key: 'nav.community' },
];

export default function Header() {
  const { t, lang, setLang, localized, formatRelative, formatPrice } = useI18n();
  const { user, badges, logout, openAuth, refreshBadges, toast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname, location.search, location.hash]);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setNotifLoading(true);
    try {
      const data = await api.notifications();
      setNotifications(data.items || []);
    } catch (error) {
      toast(errorText(error, t), 'error');
    } finally {
      setNotifLoading(false);
    }
  }, [user, t, toast]);

  const toggleNotifications = () => {
    if (!user) {
      openAuth('login');
      return;
    }
    if (openMenu === 'notifications') {
      setOpenMenu(null);
      return;
    }
    setOpenMenu('notifications');
    loadNotifications();
  };

  const markAllRead = async () => {
    try {
      await api.markNotificationsRead();
      setNotifications((list) => list.map((item) => ({ ...item, read: true })));
      await refreshBadges();
      toast(t('notifications.readToast'), 'success');
    } catch (error) {
      toast(errorText(error, t), 'error');
    }
  };

  const notificationText = (item) => {
    const actor = item.actor?.name || t('messages.system');
    const listingTitle = item.listing ? localized(item.listing.title) : t('common.yourListing');
    const amount = formatPrice(item.offer?.amount || 0);
    if (item.type === 'offer_received') {
      return t('notifications.offerReceived', { actor, amount, listing: listingTitle });
    }
    if (item.type === 'offer_accepted') {
      return t('notifications.offerAccepted', { actor, amount, listing: listingTitle });
    }
    if (item.type === 'offer_refused') {
      return t('notifications.offerRefused', { actor, listing: listingTitle });
    }
    if (item.type === 'comment') {
      return t('notifications.commented', {
        actor,
        title: item.post ? localized(item.post.title) : t('common.yourListing'),
      });
    }
    return t('notifications.system');
  };

  const notificationTarget = (item) => {
    if (item.type === 'offer_received') return '/dashboard?tab=received';
    if (item.type === 'offer_accepted' || item.type === 'offer_refused') return '/dashboard?tab=sent';
    if (item.type === 'comment' && item.post) return `/community#post-${item.post.id}`;
    return '/dashboard';
  };

  const openNotification = async (item) => {
    if (!item.read) {
      try {
        await api.markNotificationsRead();
        setNotifications((list) => list.map((entry) => ({ ...entry, read: true })));
        refreshBadges();
      } catch {
        /* navigating is still useful */
      }
    }
    setOpenMenu(null);
    navigate(notificationTarget(item));
  };

  const handleLogout = () => {
    setOpenMenu(null);
    logout();
    toast(t('nav.logout'), 'info');
    navigate('/');
  };

  const notifCount = badges.unreadNotifications;
  const msgCount = badges.unreadMessages;

  return (
    <>
      {openMenu && (
        <button
          type="button"
          className="popover-backdrop"
          aria-label={t('common.close')}
          onClick={() => setOpenMenu(null)}
        />
      )}
      <header className="site-header">
        <div className="container header-inner">
          <Brand />

          <nav className="desktop-nav" aria-label={t('nav.home')}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`.trim()}
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <Link to="/sell" className="btn btn--terracotta btn--sm header-sell">
              <Plus size={16} aria-hidden="true" />
              {t('nav.sell')}
            </Link>

            <Link
              to={user ? '/messages' : '#'}
              className="icon-btn header-msg"
              aria-label={t('nav.messages')}
              title={t('nav.messages')}
              onClick={(event) => {
                if (!user) {
                  event.preventDefault();
                  openAuth('login');
                }
              }}
            >
              <MessageCircle size={20} aria-hidden="true" />
              {msgCount > 0 && <span className="count-badge">{msgCount > 9 ? '9+' : msgCount}</span>}
            </Link>

            <div className="pop-anchor">
              <button
                type="button"
                className="header-pill lang-btn"
                onClick={() => setOpenMenu(openMenu === 'language' ? null : 'language')}
                aria-haspopup="menu"
                aria-expanded={openMenu === 'language'}
                aria-label={t('nav.language')}
              >
                <Globe size={18} aria-hidden="true" />
                <span className="lang-btn__label">{LANGUAGES.find((item) => item.code === lang)?.short}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {openMenu === 'language' && (
                <div className="popover popover--small lang-menu" role="menu" aria-label={t('nav.language')}>
                  {LANGUAGES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={lang === item.code}
                      className={`menu-item ${lang === item.code ? 'is-selected' : ''}`.trim()}
                      onClick={() => {
                        setLang(item.code);
                        setOpenMenu(null);
                      }}
                    >
                      <span className="menu-item__text">
                        {item.label}
                        <small>{item.short}</small>
                      </span>
                      {lang === item.code && <Check size={16} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pop-anchor">
              <button
                type="button"
                className="icon-btn"
                onClick={toggleNotifications}
                aria-label={t('nav.notifications')}
                title={t('nav.notifications')}
                aria-haspopup="dialog"
                aria-expanded={openMenu === 'notifications'}
              >
                <Bell size={20} aria-hidden="true" />
                {notifCount > 0 && <span className="count-badge count-badge--warm">{notifCount > 9 ? '9+' : notifCount}</span>}
              </button>
              {openMenu === 'notifications' && (
                <div className="popover popover--wide notifications-popover" role="dialog" aria-label={t('notifications.title')}>
                  <div className="popover__head">
                    <h3>{t('notifications.title')}</h3>
                    {notifications.some((item) => !item.read) && (
                      <button type="button" className="link-btn link-btn--sm" onClick={markAllRead}>
                        {t('notifications.markRead')}
                      </button>
                    )}
                  </div>
                  <div className="popover__body">
                    {notifLoading ? (
                      <div className="popover__loading">
                        <Spinner size={22} label={t('common.loading')} />
                      </div>
                    ) : notifications.length === 0 ? (
                      <EmptyState icon={Bell} title={t('notifications.empty')} text={t('notifications.emptyText')} />
                    ) : (
                      notifications.map((item) => {
                        const Icon = item.type === 'comment' ? MessageCircle : HandCoins;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`notif-item ${item.read ? '' : 'is-unread'}`.trim()}
                            onClick={() => openNotification(item)}
                          >
                            <span className={`notif-item__icon notif-item__icon--${item.type}`}>
                              <Icon size={17} aria-hidden="true" />
                            </span>
                            <span className="notif-item__content">
                              <span className="notif-item__text">{notificationText(item)}</span>
                              <span className="notif-item__meta">
                                {formatRelative(item.createdAt)}
                                {!item.read && <span className="unread-dot">{t('notifications.unread')}</span>}
                              </span>
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <div className="pop-anchor">
                <button
                  type="button"
                  className="profile-trigger"
                  onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
                  aria-haspopup="menu"
                  aria-expanded={openMenu === 'profile'}
                  aria-label={t('nav.account')}
                >
                  <Avatar user={user} size="md" />
                  <ChevronDown size={14} aria-hidden="true" className="profile-trigger__chevron" />
                </button>
                {openMenu === 'profile' && (
                  <div className="popover profile-menu" role="menu" aria-label={t('nav.account')}>
                    <div className="profile-menu__head">
                      <Avatar user={user} size="lg" />
                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>
                    <div className="menu-separator" />
                    <Link to="/dashboard" className="menu-item" role="menuitem" onClick={() => setOpenMenu(null)}>
                      <LayoutDashboard size={17} aria-hidden="true" />
                      <span className="menu-item__text">{t('nav.dashboard')}</span>
                    </Link>
                    <Link to="/messages" className="menu-item" role="menuitem" onClick={() => setOpenMenu(null)}>
                      <MessageCircle size={17} aria-hidden="true" />
                      <span className="menu-item__text">{t('nav.messages')}</span>
                      {msgCount > 0 && <span className="menu-count">{msgCount}</span>}
                    </Link>
                    <Link to="/dashboard?tab=saved" className="menu-item" role="menuitem" onClick={() => setOpenMenu(null)}>
                      <Heart size={17} aria-hidden="true" />
                      <span className="menu-item__text">{t('dashboard.tabsSaved')}</span>
                    </Link>
                    <Link to="/sell" className="menu-item" role="menuitem" onClick={() => setOpenMenu(null)}>
                      <Plus size={17} aria-hidden="true" />
                      <span className="menu-item__text">{t('nav.sell')}</span>
                    </Link>
                    <div className="menu-separator" />
                    <button type="button" className="menu-item menu-item--danger" role="menuitem" onClick={handleLogout}>
                      <LogOut size={17} aria-hidden="true" />
                      <span className="menu-item__text">{t('nav.logout')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="header-auth">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => openAuth('login')}>
                    {t('nav.login')}
                  </button>
                  <button type="button" className="btn btn--dark btn--sm" onClick={() => openAuth('register')}>
                    {t('nav.signup')}
                  </button>
                </div>
                <button
                  type="button"
                  className="icon-btn header-mobile-auth"
                  onClick={() => openAuth('login')}
                  aria-label={t('nav.login')}
                >
                  <User size={20} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

export function MobileNav() {
  const { t } = useI18n();
  const { user, badges, openAuth } = useApp();
  const location = useLocation();

  if (/^\/messages\/[^/]+/.test(location.pathname)) return null;

  return (
    <nav className="mobile-nav" aria-label={t('nav.openMenu')}>
      <NavLink to="/" end className={({ isActive }) => `mobile-nav__item ${isActive ? 'is-active' : ''}`.trim()}>
        <Home size={20} aria-hidden="true" />
        <span>{t('nav.home')}</span>
      </NavLink>
      <NavLink to="/explore" className={({ isActive }) => `mobile-nav__item ${isActive ? 'is-active' : ''}`.trim()}>
        <Compass size={20} aria-hidden="true" />
        <span>{t('nav.explore')}</span>
      </NavLink>
      <NavLink to="/sell" className="mobile-nav__sell" aria-label={t('nav.sell')}>
        <span className="mobile-nav__sell-btn">
          <Plus size={24} aria-hidden="true" />
        </span>
        <span>{t('nav.sell')}</span>
      </NavLink>
      <NavLink to="/community" className={({ isActive }) => `mobile-nav__item ${isActive ? 'is-active' : ''}`.trim()}>
        <Users size={20} aria-hidden="true" />
        <span>{t('nav.community')}</span>
      </NavLink>
      {user ? (
        <NavLink to="/dashboard" className={({ isActive }) => `mobile-nav__item ${isActive ? 'is-active' : ''}`.trim()}>
          <span className="mobile-nav__icon-wrap">
            <User size={20} aria-hidden="true" />
            {badges.unreadMessages > 0 && <span className="mobile-nav__dot" />}
          </span>
          <span>{t('nav.dashboard')}</span>
        </NavLink>
      ) : (
        <button type="button" className="mobile-nav__item" onClick={() => openAuth('login')}>
          <User size={20} aria-hidden="true" />
          <span>{t('nav.login')}</span>
        </button>
      )}
    </nav>
  );
}
