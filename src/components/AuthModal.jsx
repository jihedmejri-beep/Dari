import { useEffect, useState } from 'react';
import { Check, Mail, MapPin, ShieldCheck, Sparkles, User, X } from 'lucide-react';
import { CITIES } from '../constants.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import { Modal, Spinner } from './Ui.jsx';

export default function AuthModal() {
  const { t } = useI18n();
  const { authOpen, authMode, closeAuth, login, register, toast } = useApp();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('tunis');
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (authOpen) {
      setMode(authMode === 'register' ? 'register' : 'login');
      setError('');
    } else {
      setPassword('');
      setError('');
      setBusy(false);
    }
  }, [authOpen, authMode]);

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
        toast(t('auth.loginSuccess'), 'success');
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          city,
          acceptTerms: terms,
        });
        toast(t('auth.registerSuccess'), 'success');
        setName('');
        setTerms(false);
      }
      setPassword('');
      closeAuth();
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  const useDemo = async () => {
    if (busy) return;
    setMode('login');
    setEmail('amina@diar.tn');
    setPassword('demo1234');
    setError('');
    setBusy(true);
    try {
      await login({ email: 'amina@diar.tn', password: 'demo1234' });
      toast(t('auth.loginSuccess'), 'success');
      setPassword('');
      closeAuth();
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={authOpen} onClose={closeAuth} size="auth" hideClose>
      <div className="auth-layout">
        <aside className="auth-art" aria-hidden="true">
          <div className="auth-art__brand">
            <span className="brand__mark">
              <svg viewBox="0 0 40 40">
                <rect width="40" height="40" rx="12" fill="currentColor" />
                <path
                  d="M10 30V19.5C10 13.7 14.3 9.5 20 9.5s10 4.2 10 10V30h-5V19.5c0-3.2-2.1-5.4-5-5.4s-5 2.2-5 5.4V30z"
                  fill="#F7F3EC"
                />
                <circle cx="20" cy="22.5" r="2.8" fill="#C65D3B" />
              </svg>
            </span>
            <span>{t('brand.name')}</span>
          </div>
          <div className="auth-art__content">
            <span className="auth-art__eyebrow">
              <Sparkles size={15} />
              {t('home.trustBadge')}
            </span>
            <blockquote>“{t('auth.quote')}”</blockquote>
            <cite>{t('auth.quoteAuthor')}</cite>
            <ul className="auth-benefits">
              <li>
                <span>
                  <ShieldCheck size={15} />
                </span>
                {t('auth.benefit1')}
              </li>
              <li>
                <span>
                  <Sparkles size={15} />
                </span>
                {t('auth.benefit2')}
              </li>
              <li>
                <span>
                  <Check size={15} />
                </span>
                {t('auth.benefit3')}
              </li>
            </ul>
          </div>
          <div className="auth-art__glow auth-art__glow--one" />
          <div className="auth-art__glow auth-art__glow--two" />
        </aside>

        <div className="auth-form-wrap">
          <button type="button" className="icon-btn auth-close" onClick={closeAuth} aria-label={t('common.close')}>
            <X size={20} />
          </button>
          <div className="auth-heading">
            <span className="eyebrow eyebrow--terracotta">
              {mode === 'login' ? t('nav.login') : t('nav.signup')}
            </span>
            <h2 className="auth-title">
              {mode === 'login' ? t('auth.welcomeTitle') : t('auth.joinTitle')}
            </h2>
            <p>{mode === 'login' ? t('auth.welcomeSub') : t('auth.joinSub')}</p>
          </div>

          <form className="form-stack" onSubmit={submit}>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">{t('auth.name')}</label>
                <div className="input-wrap">
                  <User size={17} aria-hidden="true" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={t('auth.namePlaceholder')}
                    required
                    minLength={2}
                    maxLength={50}
                  />
                </div>
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">{t('auth.email')}</label>
              <div className="input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="auth-password">{t('auth.password')}</label>
              <div className="input-wrap">
                <ShieldCheck size={17} aria-hidden="true" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  required
                  minLength={8}
                />
              </div>
              {mode === 'register' && <small className="field-hint">{t('auth.passwordHint')}</small>}
            </div>

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-city">{t('auth.city')}</label>
                <div className="input-wrap input-wrap--select">
                  <MapPin size={17} aria-hidden="true" />
                  <select id="auth-city" value={city} onChange={(event) => setCity(event.target.value)}>
                    {CITIES.map((item) => (
                      <option key={item} value={item}>
                        {t(`cities.${item}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <label className="checkbox-row">
                <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} required />
                <span>{t('auth.termsLabel')}</span>
              </label>
            )}

            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
              {busy ? <Spinner size={18} label={t('common.loading')} /> : mode === 'login' ? t('auth.loginBtn') : t('auth.registerBtn')}
            </button>
          </form>

          <div className="auth-switch">
            <span>{mode === 'login' ? t('auth.switchSignup') : t('auth.switchLogin')}</span>
            <button
              type="button"
              className="link-btn"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? t('auth.switchSignupLink') : t('auth.switchLoginLink')}
            </button>
          </div>

          <div className="demo-card">
            <div>
              <strong>{t('auth.demoTitle')}</strong>
              <p>{t('auth.demoText')}</p>
            </div>
            <button type="button" className="btn btn--soft btn--sm" onClick={useDemo} disabled={busy}>
              {busy ? <Spinner size={16} /> : t('auth.useDemo')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
