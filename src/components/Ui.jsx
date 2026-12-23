import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Armchair,
  BedDouble,
  Briefcase,
  CheckCircle2,
  CircleAlert,
  CircleCheck,
  CookingPot,
  DoorClosed,
  Heart,
  Info,
  Lamp,
  LoaderCircle,
  Microwave,
  Package,
  Refrigerator,
  ScanLine,
  ShieldCheck,
  Sofa,
  Sparkles,
  Table2,
  Tv,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';

const CATEGORY_ICONS = {
  sofa: Sofa,
  bed: BedDouble,
  table: Table2,
  chair: Armchair,
  wardrobe: DoorClosed,
  desk: Briefcase,
  cooker: CookingPot,
  fridge: Refrigerator,
  tv: Tv,
  microwave: Microwave,
  decor: Lamp,
};

export function CategoryIcon({ category, size = 20, strokeWidth = 1.8 }) {
  const Icon = CATEGORY_ICONS[category] || Package;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function Brand({ compact = false }) {
  const { t } = useI18n();
  return (
    <Link to="/" className="brand" aria-label={`${t('brand.name')} — ${t('nav.home')}`}>
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" role="presentation">
          <rect width="40" height="40" rx="12" fill="currentColor" />
          <path
            d="M10 30V19.5C10 13.7 14.3 9.5 20 9.5s10 4.2 10 10V30h-5V19.5c0-3.2-2.1-5.4-5-5.4s-5 2.2-5 5.4V30z"
            fill="#F7F3EC"
          />
          <circle cx="20" cy="22.5" r="2.8" fill="#C65D3B" />
        </svg>
      </span>
      {!compact && <span className="brand__word">{t('brand.name')}</span>}
    </Link>
  );
}

export function Avatar({ user, size = 'md', className = '' }) {
  const tone = user?.avatar || 'forest';
  const initial = (user?.name || '?').trim().charAt(0).toUpperCase();
  return (
    <span
      className={`avatar avatar--${tone} avatar--${size} ${className}`.trim()}
      aria-hidden="true"
      title={user?.name || ''}
    >
      {initial}
    </span>
  );
}

export function Spinner({ size = 20, label }) {
  return (
    <span className="spinner" role="status" aria-label={label || 'loading'}>
      <LoaderCircle size={size} className="spin" aria-hidden="true" />
    </span>
  );
}

export function PageLoader({ label }) {
  const { t } = useI18n();
  return (
    <div className="page-loader">
      <Spinner size={30} label={label || t('common.loading')} />
      <span>{label || t('common.loading')}</span>
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = 'md', className = '', hideClose = false }) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className={`modal-root ${className}`.trim()} role="dialog" aria-modal="true" aria-label={title || ''}>
      <button type="button" className="modal-backdrop" aria-label={t('common.close')} onClick={onClose} />
      <div className={`modal-panel modal-panel--${size}`}>
        {(title || !hideClose) && (
          <div className="modal-head">
            {title ? <h2 className="modal-title">{title}</h2> : <span />}
            {!hideClose && (
              <button type="button" className="icon-btn" onClick={onClose} aria-label={t('common.close')}>
                <X size={20} />
              </button>
            )}
          </div>
        )}
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function DealBadge({ deal, variant = 'chip' }) {
  const { t } = useI18n();
  if (!deal) return null;
  const label = t(`deals.${deal.labelKey}`);
  if (variant === 'dot') {
    return (
      <span className={`deal-dot deal-dot--${deal.labelKey}`}>
        <strong>{deal.score}</strong>
        <span>{t('deals.score')}</span>
      </span>
    );
  }
  return (
    <span className={`deal-chip deal-chip--${deal.labelKey}`}>
      <Sparkles size={14} aria-hidden="true" />
      <strong>{deal.score}</strong>
      <span>{label}</span>
    </span>
  );
}

export function AuthBadge({ authenticity, compact = false }) {
  const { t } = useI18n();
  if (!authenticity) return null;
  const verified = authenticity.status === 'verified';
  const Icon = verified ? ShieldCheck : ScanLine;
  const label = verified ? t('listing.cameraVerified') : t('listing.noAiSignals');
  return (
    <span className={`auth-badge ${verified ? 'auth-badge--verified' : ''} ${compact ? 'auth-badge--compact' : ''}`.trim()}>
      <Icon size={compact ? 13 : 15} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function OfferStatus({ status }) {
  const { t } = useI18n();
  const Icon = status === 'accepted' ? CircleCheck : status === 'refused' ? CircleAlert : Sparkles;
  const label =
    status === 'accepted'
      ? t('offers.statusAccepted')
      : status === 'refused'
        ? t('offers.statusRefused')
        : t('offers.statusPending');
  return (
    <span className={`status-pill status-pill--${status}`}>
      <Icon size={14} aria-hidden="true" />
      {label}
    </span>
  );
}

export function ErrorState({ message, onRetry }) {
  const { t } = useI18n();
  return (
    <div className="state-card state-card--error">
      <span className="state-card__icon">
        <AlertTriangle size={26} aria-hidden="true" />
      </span>
      <h3>{t('common.error')}</h3>
      <p>{message || t('errors.generic')}</p>
      {onRetry && (
        <button type="button" className="btn btn--dark btn--sm" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Package, title, text, action }) {
  return (
    <div className="state-card">
      <span className="state-card__icon">
        <Icon size={28} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function AuthGate({ icon: Icon = Heart, title, text, buttonLabel }) {
  const { t } = useI18n();
  const { openAuth } = useApp();
  return (
    <div className="auth-gate-wrap">
      <div className="state-card state-card--gate">
        <span className="state-card__icon state-card__icon--warm">
          <Icon size={30} aria-hidden="true" />
        </span>
        <h2>{title}</h2>
        <p>{text}</p>
        <button type="button" className="btn btn--primary" onClick={() => openAuth('login')}>
          {buttonLabel || t('nav.login')}
        </button>
      </div>
    </div>
  );
}

export function ToastViewport() {
  const { toasts, removeToast } = useApp();
  const { t } = useI18n();
  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="false">
      {toasts.map((item) => {
        const Icon = item.tone === 'error' ? CircleAlert : item.tone === 'info' ? Info : CircleCheck;
        return (
          <div key={item.id} className={`toast toast--${item.tone}`} role="status">
            <Icon size={18} aria-hidden="true" />
            <span>{item.message}</span>
            <button type="button" className="toast__close" onClick={() => removeToast(item.id)} aria-label={t('common.close')}>
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--image" />
      <div className="card__body">
        <div className="skeleton skeleton--line skeleton--short" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line skeleton--medium" />
        <div className="skeleton skeleton--footer" />
      </div>
    </div>
  );
}

export function VerifiedCheck({ authenticity }) {
  if (!authenticity) return null;
  const verified = authenticity.status === 'verified';
  const Icon = verified ? ShieldCheck : CheckCircle2;
  return <Icon size={14} aria-hidden="true" className={verified ? 'text-forest' : 'text-muted'} />;
}
