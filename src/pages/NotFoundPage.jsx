import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Home } from 'lucide-react';
import { useI18n } from '../i18n.jsx';

export default function NotFoundPage() {
  const { t } = useI18n();

  return (
    <div className="not-found-page">
      <div className="container">
        <div className="not-found-card">
          <span className="not-found__code" aria-hidden="true">
            404
          </span>
          <span className="eyebrow eyebrow--terracotta">{t('brand.name')}</span>
          <h1>{t('errors.NOT_FOUND')}</h1>
          <p>{t('explore.noText')}</p>
          <div className="not-found__actions">
            <Link to="/" className="btn btn--primary">
              <Home size={17} aria-hidden="true" />
              {t('nav.home')}
            </Link>
            <Link to="/explore" className="btn btn--outline">
              <Compass size={17} aria-hidden="true" />
              {t('nav.explore')}
              <ArrowRight size={16} aria-hidden="true" className="rtl-flip" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
