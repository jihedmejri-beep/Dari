import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Handshake,
  Lock,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import {
  AuthGate,
  Avatar,
  EmptyState,
  ErrorState,
  PageLoader,
  Spinner,
} from '../components/Ui.jsx';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { t, localized, formatPrice, formatRelative, formatDate, formatDuration } = useI18n();
  const { user, ready, toast, updateUser, refreshBadges, badges } = useApp();

  const [conversations, setConversations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [listReload, setListReload] = useState(0);

  const [thread, setThread] = useState(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState('');
  const [threadReload, setThreadReload] = useState(0);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  const messagesRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setText('');
    setSendError('');
  }, [conversationId]);

  useEffect(() => {
    if (!user) {
      setConversations([]);
      setListLoading(false);
      setListError('');
      return undefined;
    }
    let cancelled = false;
    const load = async (silent = false) => {
      if (!silent) {
        setListLoading(true);
        setListError('');
      }
      try {
        const data = await api.conversations();
        if (!cancelled) setConversations(data.items || []);
      } catch (error) {
        if (!cancelled && !silent) setListError(errorText(error, t));
      } finally {
        if (!cancelled && !silent) setListLoading(false);
      }
    };
    load(false);
    const timer = window.setInterval(() => load(true), 15000);
    const onFocus = () => load(true);
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, listReload, t]);

  useEffect(() => {
    if (!user || !conversationId) {
      setThread(null);
      setThreadError('');
      setThreadLoading(false);
      return undefined;
    }
    let cancelled = false;

    const load = async (silent = false) => {
      if (!silent) {
        setThread(null);
        setThreadError('');
        setThreadLoading(true);
      }
      try {
        const data = await api.conversation(conversationId);
        if (cancelled) return;
        setThread(data);
        setThreadError('');
        setConversations((list) =>
          list.map((item) => (item.id === conversationId ? { ...item, unreadCount: 0 } : item)),
        );
        refreshBadges();
      } catch (error) {
        if (!cancelled && !silent) {
          setThread(null);
          setThreadError(errorText(error, t));
        }
      } finally {
        if (!cancelled && !silent) setThreadLoading(false);
      }
    };

    load(false);
    const timer = window.setInterval(() => load(true), 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [user, conversationId, threadReload, t, refreshBadges]);

  const messageCount = thread?.messages?.length || 0;

  useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [messageCount, conversationId, threadLoading]);

  if (!ready) {
    return (
      <div className="container page-loader-wrap">
        <PageLoader />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="messages-page">
        <section className="page-head page-head--messages">
          <div className="container">
            <span className="eyebrow eyebrow--terracotta">{t('nav.messages')}</span>
            <h1>{t('messages.title')}</h1>
            <p>{t('messages.subtitle')}</p>
          </div>
        </section>
        <div className="container">
          <AuthGate icon={MessageCircle} title={t('messages.title')} text={t('messages.emptyText')} />
        </div>
      </div>
    );
  }

  const restrictedUntil =
    user.chatRestrictedUntil && new Date(user.chatRestrictedUntil).getTime() > nowTick
      ? user.chatRestrictedUntil
      : null;

  const renderPreview = (item) => {
    const last = item.lastMessage;
    if (!last) return t('messages.noMessages');
    if (last.system && last.type === 'offer_accepted') {
      return t('messages.offerAccepted', { amount: formatPrice(last.amount || 0) });
    }
    const prefix = last.mine ? `${t('messages.you')}: ` : '';
    return `${prefix}${localized(last.body)}`;
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    if (sending || restrictedUntil) return;
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setSendError('');
    try {
      const data = await api.sendMessage(conversationId, body);
      const now = new Date().toISOString();
      setThread((prev) => (prev ? { ...prev, messages: [...(prev.messages || []), data.message] } : prev));
      setConversations((list) => {
        const target = list.find((item) => item.id === conversationId);
        if (!target) return list;
        const updated = {
          ...target,
          updatedAt: now,
          unreadCount: 0,
          lastMessage: {
            id: data.message.id,
            senderId: user.id,
            body: data.message.body,
            system: false,
            type: null,
            amount: null,
            createdAt: now,
            mine: true,
          },
        };
        return [updated, ...list.filter((item) => item.id !== conversationId)];
      });
      setText('');
      refreshBadges();
    } catch (error) {
      const code = error?.code;
      if (code === 'PROFANITY_BLOCKED' || code === 'CHAT_RESTRICTED') {
        const payload = error.data || {};
        const patch =
          payload.user ||
          (payload.restrictedUntil
            ? {
                chatRestrictedUntil: payload.restrictedUntil,
                chatStrikes: payload.strikes ?? user.chatStrikes,
              }
            : null);
        if (patch) updateUser(patch);
        setNowTick(Date.now());
        if (code === 'PROFANITY_BLOCKED') {
          setText('');
          setSendError(t('messages.profanityBlocked'));
        } else {
          setSendError(errorText(error, t));
        }
        toast(errorText(error, t), 'error');
        refreshBadges();
      } else {
        setSendError(errorText(error, t));
        toast(errorText(error, t), 'error');
      }
    } finally {
      setSending(false);
    }
  };

  const activeListing = thread?.conversation?.listing || null;
  const otherUser = thread?.otherUser || thread?.conversation?.otherUser || null;

  return (
    <div className="messages-page">
      <section className="page-head page-head--messages">
        <div className="container messages-head">
          <div>
            <span className="eyebrow eyebrow--terracotta">{t('nav.messages')}</span>
            <h1>{t('messages.title')}</h1>
            <p>{t('messages.subtitle')}</p>
          </div>
          <span className="messages-head__badge">
            <Lock size={15} aria-hidden="true" />
            {t('messages.safety')}
          </span>
        </div>
      </section>

      <div className="container">
        <div className={`messages-layout ${conversationId ? 'has-active' : ''}`.trim()}>
          <aside className="inbox-pane">
            <div className="inbox-pane__head">
              <h2>{t('messages.title')}</h2>
              {badges.unreadMessages > 0 && <span className="inbox-pane__unread">{badges.unreadMessages}</span>}
            </div>

            <div className="inbox-pane__body">
              {listLoading ? (
                <div className="popover__loading">
                  <Spinner size={24} label={t('common.loading')} />
                </div>
              ) : listError ? (
                <ErrorState message={listError} onRetry={() => setListReload((key) => key + 1)} />
              ) : conversations.length === 0 ? (
                <EmptyState
                  icon={MessageCircle}
                  title={t('messages.emptyTitle')}
                  text={t('messages.emptyText')}
                  action={
                    <Link to="/explore" className="btn btn--primary btn--sm">
                      {t('dashboard.browseItems')}
                    </Link>
                  }
                />
              ) : (
                <ul className="conversation-list">
                  {conversations.map((item) => {
                    const selected = item.id === conversationId;
                    return (
                      <li key={item.id}>
                        <Link
                          to={`/messages/${item.id}`}
                          className={`conversation-item ${selected ? 'is-active' : ''}`.trim()}
                        >
                          <Avatar user={item.otherUser} size="md" />
                          <div className="conversation-item__content">
                            <div className="conversation-item__top">
                              <strong>{item.otherUser?.name || t('messages.system')}</strong>
                              <time>{formatRelative(item.updatedAt || item.createdAt)}</time>
                            </div>
                            {item.listing ? (
                              <span className="conversation-item__listing">{localized(item.listing.title)}</span>
                            ) : null}
                            <p className={item.unreadCount > 0 ? 'is-unread' : ''}>{renderPreview(item)}</p>
                          </div>
                          {item.unreadCount > 0 && <span className="conversation-item__badge">{item.unreadCount}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          <section className="thread-pane">
            {!conversationId ? (
              <div className="thread-placeholder">
                <span className="thread-placeholder__icon">
                  <MessageCircle size={34} aria-hidden="true" />
                </span>
                <h3>{t('messages.pickTitle')}</h3>
                <p>{t('messages.pickText')}</p>
              </div>
            ) : threadLoading ? (
              <div className="thread-placeholder">
                <Spinner size={28} label={t('common.loading')} />
              </div>
            ) : threadError ? (
              <div className="thread-error">
                <ErrorState message={threadError} onRetry={() => setThreadReload((key) => key + 1)} />
                <Link to="/messages" className="btn btn--ghost btn--sm">
                  {t('messages.backToInbox')}
                </Link>
              </div>
            ) : thread ? (
              <>
                <header className="thread-head">
                  <div className="thread-head__main">
                    <button
                      type="button"
                      className="icon-btn thread-back"
                      onClick={() => navigate('/messages')}
                      aria-label={t('messages.backToInbox')}
                    >
                      <ArrowLeft size={19} aria-hidden="true" className="rtl-flip" />
                    </button>
                    <Avatar user={otherUser} size="md" />
                    <div className="thread-head__user">
                      <strong>{otherUser?.name || t('messages.system')}</strong>
                      <span>{otherUser?.city ? t(`cities.${otherUser.city}`) : ''}</span>
                    </div>
                  </div>
                  {activeListing && (
                    <Link to={`/listing/${activeListing.id}`} className="thread-listing">
                      <div className="thread-listing__img">
                        {activeListing.images?.[0]?.url ? (
                          <img src={mediaUrl(activeListing.images[0].url)} alt="" />
                        ) : (
                          <MessageCircle size={17} aria-hidden="true" />
                        )}
                      </div>
                      <div className="thread-listing__text">
                        <span>{localized(activeListing.title)}</span>
                        <strong>{formatPrice(activeListing.price)}</strong>
                      </div>
                    </Link>
                  )}
                </header>

                <div className="thread-messages" ref={messagesRef}>
                  {(thread.messages || []).length === 0 ? (
                    <div className="thread-empty">
                      <MessageCircle size={26} aria-hidden="true" />
                      <p>{t('messages.noMessages')}</p>
                    </div>
                  ) : (
                    thread.messages.map((message) => {
                      if (message.system) {
                        return (
                          <div key={message.id} className="msg-system">
                            <span>
                              <Handshake size={15} aria-hidden="true" />
                              {message.type === 'offer_accepted'
                                ? t('messages.offerAccepted', { amount: formatPrice(message.amount || 0) })
                                : localized(message.body)}
                            </span>
                            <time>{formatRelative(message.createdAt)}</time>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={message.id}
                          className={`msg-row ${message.mine ? 'msg-row--mine' : 'msg-row--theirs'}`}
                        >
                          {!message.mine && <Avatar user={message.author || otherUser} size="sm" />}
                          <div className="msg-bubble-wrap">
                            <div className="msg-bubble">{localized(message.body)}</div>
                            <time>{formatRelative(message.createdAt)}</time>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {!restrictedUntil && (
                  <div className="thread-demo-tip">
                    <Sparkles size={14} aria-hidden="true" />
                    {t('messages.demoTip')}
                  </div>
                )}

                {restrictedUntil && (
                  <div className="restriction-banner" role="alert">
                    <span className="restriction-banner__icon">
                      <ShieldAlert size={22} aria-hidden="true" />
                    </span>
                    <div>
                      <strong>{t('messages.restrictedTitle')}</strong>
                      <p>{t('messages.restrictedText', { time: formatDuration(restrictedUntil) })}</p>
                      <small>
                        {t('messages.restrictedUntil', {
                          date: formatDate(restrictedUntil, {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          }),
                        })}
                      </small>
                    </div>
                  </div>
                )}

                <form className="thread-composer" onSubmit={sendMessage}>
                  <div className="thread-composer__row">
                    <input
                      type="text"
                      value={text}
                      onChange={(event) => setText(event.target.value)}
                      placeholder={restrictedUntil ? t('messages.restrictedTitle') : t('messages.placeholder')}
                      aria-label={t('messages.placeholder')}
                      maxLength={800}
                      disabled={Boolean(restrictedUntil) || sending}
                    />
                    <button
                      type="submit"
                      className="btn btn--primary thread-composer__send"
                      disabled={Boolean(restrictedUntil) || sending || !text.trim()}
                    >
                      {sending ? <Spinner size={17} /> : <Send size={17} aria-hidden="true" className="rtl-flip" />}
                      <span>{t('messages.send')}</span>
                    </button>
                  </div>
                  {sendError && (
                    <div className="form-alert" role="alert">
                      {sendError}
                    </div>
                  )}
                  <p className="thread-composer__note">
                    <Lock size={13} aria-hidden="true" />
                    {t('messages.safety')}
                  </p>
                </form>
              </>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
