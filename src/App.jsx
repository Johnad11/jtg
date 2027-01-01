import React, { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LazyMotion, domAnimation, MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Ecosystem from './components/Ecosystem';
import JournalSpotlight from './components/JournalSpotlight';
import PropManagementSpotlight from './components/PropManagementSpotlight';
import ThemesSpotlight from './components/ThemesSpotlight';
import EducationSpotlight from './components/EducationSpotlight';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import { useAuth } from './context/AuthContext';
import { buildSubsidiaryUrl } from './utils/subsidiarySync';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const EcosystemPortal = lazy(() => import('./pages/EcosystemPortal'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const SupportWidget = lazy(() => import('./components/SupportWidget'));

const THEMES_URL = 'https://themes.johnadtradersgroup.name.ng/';

const ScrollManager = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
};

const ThemesRedirect = () => {
  const { user, userData, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const activeUsername =
      userData?.username ||
      user?.displayName?.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() ||
      '';
    const dest = user ? buildSubsidiaryUrl(THEMES_URL, activeUsername) : THEMES_URL;
    window.location.replace(dest);
  }, [user, userData, loading]);

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center px-4 text-center">
      <p className="text-sm font-medium text-slate-300">
        Redirecting to JTG Themes...
      </p>
    </div>
  );
};

const RouteFallback = () => (
  <div className="min-h-screen bg-navy-950 flex items-center justify-center px-4">
    <div className="h-8 w-8 rounded-full border-2 border-emerald/30 border-t-emerald animate-spin" aria-label="Loading" />
  </div>
);

const LandingPage = () => (
  <div className="min-h-screen bg-navy-950 selection:bg-emerald/30">
    <Navbar />
    <main>
      <Hero />
      <Ecosystem />
      <JournalSpotlight />
      <ThemesSpotlight />
      <PropManagementSpotlight />
      <EducationSpotlight />
    </main>
    <Footer />
  </div>
);

function App() {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <ScrollManager />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Main Landing Page */}
              <Route path="/" element={<LandingPage />} />

              {/* Auth & Registration Routes */}
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/login" element={<Navigate to="/auth" replace />} />
              <Route path="/signup" element={<Navigate to="/auth?mode=signup" replace />} />

              {/* Ecosystem Hub Portal Route */}
              <Route path="/ecosystem" element={<EcosystemPortal />} />
              <Route path="/portal" element={<Navigate to="/ecosystem" replace />} />
              <Route path="/hub" element={<Navigate to="/ecosystem" replace />} />

              {/* Direct External Redirect for JTG Themes */}
              <Route path="/themes" element={<ThemesRedirect />} />

              {/* Legal & Compliance Pages */}
              <Route path="/privacy" element={<LegalPage type="privacy" />} />
              <Route path="/terms" element={<LegalPage type="terms" />} />

              {/* Internal Routing Shortcuts */}
              <Route path="/journal" element={<Navigate to="/ecosystem" replace />} />
              <Route path="/education" element={<Navigate to="/#education" replace />} />
              <Route path="/advisory" element={<Navigate to="/ecosystem" replace />} />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            {/* Deferred Persistent Floating Support Widget */}
            <SupportWidget />
          </Suspense>
        </ErrorBoundary>
      </MotionConfig>
    </LazyMotion>
  );
}

export default App;
