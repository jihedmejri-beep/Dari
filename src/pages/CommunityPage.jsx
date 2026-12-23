import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, MessageCircleQuestion, PenLine, ShieldCheck, Sparkles, Tag } from 'lucide-react';
import { api } from '../api.js';
import { useI18n, errorText } from '../i18n.jsx';
import PostCard from '../components/PostCard.jsx';
import { EmptyState, ErrorState, SkeletonCard } from '../components/Ui.jsx';

const TABS = [
  { value: 'all', key: 'community.all' },
  { value: 'deal', key: 'community.deals' },
  { value: 'question', key: 'community.questions' },
];

export default function CommunityPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState('all');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const compose = searchParams.get('compose');
    if (compose === 'question' || compose === 'deal') {
      navigate(`/sell?mode=${compose}`, { replace: true });
    }
  }, [searchParams, navigate]);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.posts({ type: tab === 'all' ? '' : tab, limit: 30 }, { signal });
      setPosts(data.items || []);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(errorText(err, t));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [tab, t]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, reloadKey]);

  useEffect(() => {
    if (loading) return undefined;
    const id = location.hash.replace(/^#/, '');
    if (!id) return undefined;
    const timer = window.setTimeout(() => {
      const element = document.getElementById(id);
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loading, posts, location.hash]);

  const handleUpdate = (updated) => {
    setPosts((list) => list.map((post) => (post.id === updated.id ? { ...post, ...updated } : post)));
  };

  return (
    <div className="community-page">
      <section className="page-head page-head--community">
        <div className="container community-head">
          <div>
            <span className="eyebrow eyebrow--terracotta">{t('nav.community')}</span>
            <h1>{t('community.title')}</h1>
            <p>{t('community.subtitle')}</p>
          </div>
          <div className="community-head__actions">
            <button type="button" className="btn btn--dark" onClick={() => navigate('/sell?mode=question')}>
              <MessageCircleQuestion size={17} aria-hidden="true" />
              {t('community.ask')}
            </button>
            <button type="button" className="btn btn--outline" onClick={() => navigate('/sell?mode=deal')}>
              <Sparkles size={17} aria-hidden="true" />
              {t('community.shareDeal')}
            </button>
          </div>
        </div>
      </section>

      <div className="container community-layout">
        <main className="community-feed">
          <div className="feed-tabs" role="tablist" aria-label={t('community.title')}>
            {TABS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={tab === item.value}
                className={`feed-tab ${tab === item.value ? 'is-active' : ''}`.trim()}
                onClick={() => setTab(item.value)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="post-list">
              {Array.from({ length: 3 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
          ) : posts.length === 0 ? (
            <EmptyState
              icon={MessageCircleQuestion}
              title={t('community.noPosts')}
              text={t('community.noPostsText')}
              action={
                <button type="button" className="btn btn--primary btn--sm" onClick={() => navigate('/sell?mode=question')}>
                  {t('community.ask')}
                </button>
              }
            />
          ) : (
            <div className="post-list">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} onUpdate={handleUpdate} />
              ))}
            </div>
          )}
        </main>

        <aside className="community-sidebar">
          <div className="side-card side-card--write">
            <span className="side-card__icon">
              <PenLine size={20} aria-hidden="true" />
            </span>
            <h3>{t('community.writeTitle')}</h3>
            <p>{t('community.writeText')}</p>
            <Link to="/sell?mode=question" className="btn btn--dark btn--sm btn--block">
              {t('community.startQuestion')}
              <ArrowRight size={15} aria-hidden="true" className="rtl-flip" />
            </Link>
            <Link to="/sell?mode=deal" className="btn btn--outline btn--sm btn--block">
              {t('community.startDeal')}
            </Link>
          </div>

          <div className="side-card">
            <span className="side-card__icon side-card__icon--sage">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
            <h3>{t('community.guidelinesTitle')}</h3>
            <ol className="guideline-list">
              <li>{t('community.guidelines1')}</li>
              <li>{t('community.guidelines2')}</li>
              <li>{t('community.guidelines3')}</li>
              <li>{t('community.guidelines4')}</li>
            </ol>
          </div>

          <div className="side-card">
            <span className="side-card__icon side-card__icon--gold">
              <Tag size={20} aria-hidden="true" />
            </span>
            <h3>{t('community.popularTitle')}</h3>
            <div className="topic-chips">
              {['sofa', 'desk', 'wardrobe', 'decor', 'bed'].map((category) => (
                <Link key={category} to={`/explore?category=${category}`} className="topic-chip">
                  {t(`categories.${category}`)}
                </Link>
              ))}
            </div>
          </div>

          <div className="side-card side-card--demo">
            <Sparkles size={18} aria-hidden="true" />
            <p>{t('community.demoNote')}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
