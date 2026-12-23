import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  HandCoins,
  MapPin,
  MessageCircle,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../api.js';
import { CATEGORIES } from '../constants.js';
import { useI18n } from '../i18n.jsx';
import ListingCard from '../components/ListingCard.jsx';
import { Avatar, CategoryIcon, ErrorState, SkeletonCard } from '../components/Ui.jsx';

const TRUST_CARDS = [
  { key: '1', icon: ScanLine, tone: 'gold' },
  { key: '2', icon: Sparkles, tone: 'terracotta' },
  { key: '3', icon: MessageCircle, tone: 'sage' },
  { key: '4', icon: MapPin, tone: 'ocean' },
];

export default function HomePage() {
  const { t, localized, formatPrice, formatRelative } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [deals, setDeals] = useState([]);
  const [dealsLoading, setDealsLoading] = useState(true);
  const [dealsError, setDealsError] = useState(false);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);

  const loadDeals = useCallback(async () => {
    setDealsLoading(true);
    setDealsError(false);
    try {
      const data = await api.listings({ sort: 'smart', limit: 4 });
      setDeals(data.items || []);
    } catch {
      setDealsError(true);
    } finally {
      setDealsLoading(false);
    }
  }, []);

  const loadPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const data = await api.posts({ limit: 3 });
      setPosts(data.items || []);
    } catch {
      setPosts([]);
    } finally {
      setPostsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeals();
    loadPosts();
  }, [loadDeals, loadPosts]);

  const submitSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/explore?q=${encodeURIComponent(term)}` : '/explore');
  };

  const goPopular = (key) => {
    navigate(`/explore?q=${encodeURIComponent(t(`home.${key}`))}`);
  };

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow eyebrow--terracotta">
              <Sparkles size={15} aria-hidden="true" />
              {t('home.eyebrow')}
            </span>
            <h1 className="hero__title">
              {t('home.titleA')} <em>{t('home.titleItalic')}</em> {t('home.titleB')}
            </h1>
            <p className="hero__sub">{t('home.sub')}</p>

            <form className="hero-search" onSubmit={submitSearch} role="search">
              <Search size={20} aria-hidden="true" className="hero-search__icon" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('home.searchPlaceholder')}
                aria-label={t('common.search')}
              />
              <button type="submit" className="btn btn--primary hero-search__btn">
                {t('home.searchBtn')}
                <ArrowRight size={17} aria-hidden="true" className="rtl-flip" />
              </button>
            </form>

            <div className="hero__popular">
              <span>{t('home.popular')}</span>
              {['popular1', 'popular2', 'popular3', 'popular4'].map((key) => (
                <button key={key} type="button" onClick={() => goPopular(key)}>
                  {t(`home.${key}`)}
                </button>
              ))}
            </div>

            <div className="hero__proof">
              <span>
                <ShieldCheck size={16} aria-hidden="true" />
                {t('home.stat4Value')} {t('home.stat4Label')}
              </span>
              <span>
                <Sparkles size={16} aria-hidden="true" />
                {t('deals.score')} 0–100
              </span>
              <span>
                <MessageCircle size={16} aria-hidden="true" />
                {t('home.trustBadge')}
              </span>
            </div>
          </div>

          <div className="hero__visual" aria-hidden="true">
            <div className="hero__arch" />
            <div className="hero__dots" />
            <div className="hero-collage">
              <figure className="hero-collage__main">
                <img src="/images/sofa-olive.jpg" alt="" />
              </figure>
              <figure className="hero-collage__side">
                <img src="/images/lamp.jpg" alt="" />
              </figure>
            </div>
            <div className="hero-float hero-float--score">
              <span className="hero-float__icon">
                <Sparkles size={18} />
              </span>
              <div>
                <strong>90</strong>
                <span>{t('home.heroScoreLabel')}</span>
              </div>
              <small>{t('home.heroScore')}</small>
            </div>
            <div className="hero-float hero-float--verified">
              <span className="hero-float__icon hero-float__icon--green">
                <ShieldCheck size={19} />
              </span>
              <div>
                <strong>{t('home.heroVerified')}</strong>
                <span>{t('home.heroVerifiedLabel')}</span>
              </div>
            </div>
            <div className="hero-float hero-float--note">
              <span className="hero-float__icon hero-float__icon--terracotta">
                <HandCoins size={18} />
              </span>
              <div>
                <strong>{t('home.heroCardTitle')}</strong>
                <span>{t('home.heroCardText')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container">
          <div className="stat-strip">
            {['1', '2', '3', '4'].map((index) => (
              <div key={index} className="stat-strip__item">
                <strong>{t(`home.stat${index}Value`)}</strong>
                <span>{t(`home.stat${index}Label`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section categories-section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('nav.explore')}</span>
              <h2>{t('home.categoriesTitle')}</h2>
              <p>{t('home.categoriesSub')}</p>
            </div>
          </div>
          <div className="category-grid">
            {CATEGORIES.map((category, index) => (
              <Link
                key={category}
                to={`/explore?category=${category}`}
                className="category-card"
                data-tone={index % 5}
              >
                <span className="category-card__icon">
                  <CategoryIcon category={category} size={24} />
                </span>
                <span className="category-card__label">{t(`categories.${category}`)}</span>
                <ArrowUpRight size={16} aria-hidden="true" className="category-card__arrow rtl-flip" />
              </Link>
            ))}
            <Link to="/explore" className="category-card category-card--all" data-tone="5">
              <span className="category-card__icon">
                <ArrowRight size={22} aria-hidden="true" className="rtl-flip" />
              </span>
              <span className="category-card__label">{t('common.viewAll')}</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--surface featured-section">
        <div className="container">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow eyebrow--terracotta">
                <Sparkles size={14} aria-hidden="true" />
                {t('home.featuredEyebrow')}
              </span>
              <h2>{t('home.featuredTitle')}</h2>
              <p>{t('home.featuredSub')}</p>
            </div>
            <Link to="/explore" className="btn btn--outline section-head__action">
              {t('common.viewAll')}
              <ArrowRight size={16} aria-hidden="true" className="rtl-flip" />
            </Link>
          </div>

          {dealsLoading ? (
            <div className="listing-grid listing-grid--four">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : dealsError ? (
            <ErrorState message={t('errors.network')} onRetry={loadDeals} />
          ) : (
            <div className="listing-grid listing-grid--four">
              {deals.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section trust-section">
        <div className="container">
          <div className="trust-grid">
            <div className="trust-intro">
              <span className="eyebrow eyebrow--light">{t('home.trustEyebrow')}</span>
              <h2>{t('home.trustTitle')}</h2>
              <p>{t('home.trustText')}</p>
              <ul className="trust-points">
                {['home.trustPoint1', 'home.trustPoint2', 'home.trustPoint3'].map((key) => (
                  <li key={key}>
                    <span>
                      <Check size={14} aria-hidden="true" />
                    </span>
                    {t(key)}
                  </li>
                ))}
              </ul>
              <span className="trust-intro__stamp">
                <ShieldCheck size={16} aria-hidden="true" />
                {t('home.trustBadge')}
              </span>
              <div className="trust-intro__ring" aria-hidden="true" />
            </div>

            <div className="trust-cards">
              {TRUST_CARDS.map(({ key, icon: Icon, tone }) => (
                <div key={key} className={`trust-card trust-card--${tone}`}>
                  <span className="trust-card__icon">
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <h3>{t(`home.trustCard${key}Title`)}</h3>
                  <p>{t(`home.trustCard${key}Text`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section community-preview">
        <div className="container community-preview__grid">
          <div className="community-preview__copy">
            <span className="eyebrow eyebrow--terracotta">{t('home.communityEyebrow')}</span>
            <h2>{t('home.communityTitle')}</h2>
            <p>{t('home.communitySub')}</p>
            <div className="community-preview__actions">
              <Link to="/community" className="btn btn--primary">
                {t('nav.community')}
                <ArrowRight size={16} aria-hidden="true" className="rtl-flip" />
              </Link>
              <Link to="/community?compose=question" className="btn btn--ghost">
                {t('community.ask')}
              </Link>
            </div>
          </div>

          <div className="community-preview__feed">
            {postsLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="home-post home-post--skeleton">
                  <div className="skeleton skeleton--avatar" />
                  <div className="home-post__content">
                    <div className="skeleton skeleton--line skeleton--short" />
                    <div className="skeleton skeleton--line" />
                  </div>
                </div>
              ))
            ) : posts.length === 0 ? (
              <p className="home-post-empty">{t('community.noPostsText')}</p>
            ) : (
              posts.map((post) => (
                <Link key={post.id} to={`/community#post-${post.id}`} className="home-post">
                  <Avatar user={post.author} size="md" />
                  <div className="home-post__content">
                    <div className="home-post__meta">
                      <strong>{post.author?.name}</strong>
                      <span>
                        {formatRelative(post.createdAt)} · {post.type === 'deal' ? t('community.deal') : t('community.question')}
                      </span>
                    </div>
                    <h3>{localized(post.title)}</h3>
                    <p>{localized(post.body)}</p>
                    <div className="home-post__stats">
                      <span>
                        <MessageCircle size={14} aria-hidden="true" />
                        {post.commentCount ?? post.comments?.length ?? 0}
                      </span>
                      {post.listing && <span>{formatPrice(post.listing.price)}</span>}
                      <span>
                        {t(`categories.${post.category}`)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="sell-banner-section">
        <div className="container">
          <div className="sell-banner">
            <div className="sell-banner__copy">
              <span className="eyebrow eyebrow--light">{t('nav.sell')}</span>
              <h2>{t('home.sellTitle')}</h2>
              <p>{t('home.sellText')}</p>
              <Link to="/sell" className="btn btn--cream">
                {t('home.sellCta')}
                <ArrowRight size={17} aria-hidden="true" className="rtl-flip" />
              </Link>
              <span className="sell-banner__hint">{t('home.sellHint')}</span>
            </div>
            <div className="sell-banner__visual" aria-hidden="true">
              <figure className="sell-banner__img sell-banner__img--one">
                <img src="/images/table-dining.jpg" alt="" />
              </figure>
              <figure className="sell-banner__img sell-banner__img--two">
                <img src="/images/desk-walnut.jpg" alt="" />
              </figure>
              <span className="sell-banner__sticker">
                <Sparkles size={16} />
                90
              </span>
              <div className="sell-banner__swirl" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
