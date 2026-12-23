import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { MessageCircle, ScanLine, ShieldCheck, Sparkles } from 'lucide-react';
import { CATEGORIES } from './constants.js';
import { useI18n } from './i18n.jsx';
import Header, { MobileNav } from './components/Header.jsx';
import AuthModal from './components/AuthModal.jsx';
import { Brand, ToastViewport } from './components/Ui.jsx';
import HomePage from './pages/HomePage.jsx';
import ExplorePage from './pages/ExplorePage.jsx';
import CommunityPage from './pages/CommunityPage.jsx';
import ListingPage from './pages/ListingPage.jsx';
import SellPage from './pages/SellPage.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Brand />
          <p>{t('footer.tagline')}</p>
          <span className="footer-brand__badge">
            <ShieldCheck size={15} aria-hidden="true" />
            {t('home.trustBadge')}
          </span>
        </div>

        <div className="footer-col">
          <h3>{t('footer.marketplace')}</h3>
          <ul className="footer-links">
            <li>
              <Link to="/explore">{t('footer.browse')}</Link>
            </li>
            <li>
              <Link to="/sell">{t('footer.sell')}</Link>
            </li>
            <li>
              <Link to="/community">{t('footer.community')}</Link>
            </li>
            <li>
              <Link to="/messages">{t('footer.messages')}</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>{t('footer.categories')}</h3>
          <ul className="footer-links footer-links--two">
            {CATEGORIES.slice(0, 6).map((category) => (
              <li key={category}>
                <Link to={`/explore?category=${category}`}>{t(`categories.${category}`)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h3>{t('footer.safety')}</h3>
          <ul className="footer-safety">
            <li>
              <ScanLine size={15} aria-hidden="true" />
              {t('footer.safetyPhoto')}
            </li>
            <li>
              <Sparkles size={15} aria-hidden="true" />
              {t('footer.safetyPrice')}
            </li>
            <li>
              <MessageCircle size={15} aria-hidden="true" />
              {t('footer.safetyChat')}
            </li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>{t('footer.rights', { year })}</span>
        <span>{t('footer.made')}</span>
      </div>
    </footer>
  );
}


export default function App() {
  return (
    <div className="app-shell">
      <ScrollToTop />
      <Header />
      <main id="main" className="site-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/listing/:id" element={<ListingPage />} />
          <Route path="/sell" element={<SellPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:conversationId" element={<MessagesPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <MobileNav />
      <AuthModal />
      <ToastViewport />
    </div>
  );
}
