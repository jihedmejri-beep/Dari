import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const ZERO_BADGES = { unreadNotifications: 0, unreadMessages: 0 };
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [badges, setBadges] = useState(ZERO_BADGES);
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);

  const removeToast = useCallback((id) => {
    setToasts((list) => list.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message, tone = 'success') => {
      if (!message) return;
      toastId.current += 1;
      const id = toastId.current;
      setToasts((list) => [...list.slice(-3), { id, message, tone }]);
      window.setTimeout(() => removeToast(id), 4200);
    },
    [removeToast],
  );

  const applySession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setTokenState(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    applySession('', null);
    setBadges(ZERO_BADGES);
  }, [applySession]);

  useEffect(() => {
    let active = true;
    if (!token) {
      setReady(true);
      return undefined;
    }
    setReady(false);
    api.auth
      .me(token)
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) {
          setToken('');
          setTokenState('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(
    async (payload) => {
      const data = await api.auth.login(payload);
      applySession(data.token, data.user);
      setReady(true);
      return data.user;
    },
    [applySession],
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.auth.register(payload);
      applySession(data.token, data.user);
      setReady(true);
      return data.user;
    },
    [applySession],
  );

  const refreshUser = useCallback(async () => {
    const current = getToken();
    if (!current) return null;
    try {
      const data = await api.auth.me(current);
      setUser(data.user);
      return data.user;
    } catch (error) {
      if (error?.status === 401) logout();
      return null;
    }
  }, [logout]);

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const openAuth = useCallback((mode = 'login') => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const refreshBadges = useCallback(async () => {
    if (!getToken()) {
      setBadges(ZERO_BADGES);
      return;
    }
    try {
      const data = await api.badges();
      setBadges({
        unreadNotifications: data.unreadNotifications || 0,
        unreadMessages: data.unreadMessages || 0,
      });
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setBadges(ZERO_BADGES);
      return undefined;
    }
    refreshBadges();
    const timer = window.setInterval(refreshBadges, 25000);
    const onFocus = () => refreshBadges();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, refreshBadges]);

  const value = useMemo(
    () => ({
      token,
      user,
      ready,
      badges,
      toasts,
      toast,
      removeToast,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
      refreshBadges,
      authOpen,
      authMode,
      openAuth,
      closeAuth,
    }),
    [
      token,
      user,
      ready,
      badges,
      toasts,
      toast,
      removeToast,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
      refreshBadges,
      authOpen,
      authMode,
      openAuth,
      closeAuth,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
