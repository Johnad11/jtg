import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calculator,
  Palette,
  GraduationCap,
  Shield,
  ArrowUpRight,
  ArrowLeft,
  User,
  LogOut,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ChevronDown,
  Edit3,
  X,
  Check,
  AtSign,
  Loader2,
  AlertCircle,
  Clock,
  Mail,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { buildSubsidiaryUrl } from '../utils/subsidiarySync';
import AccessibleModal from '../components/AccessibleModal';
import { formatAuthError } from '../utils/authErrors';

const MotionDiv = m.div;
const MotionMain = m.main;

const EcosystemPortal = () => {
  const {
    user,
    userData,
    emailVerified,
    loading,
    sessionExpired,
    logout,
    updateUserProfile,
    checkEmailVerified,
    resendVerificationEmail,
    deleteAccount
  } = useAuth();
  const navigate = useNavigate();

  // Dropdown & Modal States
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Verification gate state
  const [verifyMsg, setVerifyMsg] = useState('');
  const [verifyErr, setVerifyErr] = useState('');
  const [checkingVerif, setCheckingVerif] = useState(false);
  const [resendingVerif, setResendingVerif] = useState(false);

  // Profile Form States
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    username: '',
    tradingStyle: 'Day Trader',
    preferredPair: 'XAUUSD (Gold)',
    bio: 'Focused on clean risk management and steady execution.'
  });

  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');
  const [usernameNotice, setUsernameNotice] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const dropdownRef = useRef(null);

  const rawUsername =
    userData?.username ||
    user?.displayName?.replace(/[^a-zA-Z0-9_]/g, '') ||
    user?.email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '') ||
    'Trader';
  const cleanUsername = rawUsername.replace(/^@/, '');

  const savedStyle = userData?.tradingStyle || 'Day Trader';
  const savedPair = userData?.preferredPair || 'XAUUSD (Gold)';
  const savedBio = userData?.bio ?? 'Focused on clean risk management and steady execution.';

  // Populate profile form from active state
  useEffect(() => {
    if (user || userData) {
      setProfileForm({
        displayName: userData?.displayName || user?.displayName || cleanUsername,
        username: cleanUsername,
        tradingStyle: userData?.tradingStyle || 'Day Trader',
        preferredPair: userData?.preferredPair || 'XAUUSD (Gold)',
        bio: userData?.bio ?? 'Focused on clean risk management and steady execution.'
      });
    }
  }, [user, userData, cleanUsername]);

  // Close dropdown on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    setShowDropdown(false);
    await logout();
    navigate('/');
  };

  const handleVerifyCheck = async () => {
    setVerifyErr('');
    setVerifyMsg('');
    setCheckingVerif(true);
    try {
      const ok = await checkEmailVerified();
      if (!ok) {
        setVerifyErr('Your email is still unverified. Open the link we sent to your inbox, then try again.');
      }
    } catch (err) {
      setVerifyErr(formatAuthError(err, 'Could not verify status. Please try again.'));
    } finally {
      setCheckingVerif(false);
    }
  };

  const handleVerifyResend = async () => {
    setVerifyErr('');
    setVerifyMsg('');
    setResendingVerif(true);
    try {
      await resendVerificationEmail();
      setVerifyMsg(`Verification link sent to ${user?.email || 'your email'}.`);
    } catch (err) {
      setVerifyErr(formatAuthError(err, 'Could not resend verification email right now.'));
    } finally {
      setResendingVerif(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setUpdateError('');
    setUpdateSuccess('');
    setIsUpdating(true);

    try {
      const cleanNewHandle = profileForm.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (!cleanNewHandle || cleanNewHandle.length < 3) {
        throw new Error('Username must contain at least 3 letters, numbers, or underscores.');
      }
      if (cleanNewHandle.length > 20) {
        throw new Error('Username cannot exceed 20 characters.');
      }

      const nextDisplayName =
        profileForm.displayName.trim() === cleanUsername
          ? cleanNewHandle
          : profileForm.displayName;

      await updateUserProfile(nextDisplayName, cleanNewHandle, {
        tradingStyle: profileForm.tradingStyle,
        preferredPair: profileForm.preferredPair,
        bio: profileForm.bio.trim()
      });

      setUpdateSuccess('Profile saved across your JTG account.');
      setTimeout(() => {
        setUpdateSuccess('');
        closeProfileModal();
      }, 1200);
    } catch (err) {
      setUpdateError(formatAuthError(err, 'Failed to update profile. Please try another username.'));
    } finally {
      setIsUpdating(false);
    }
  };

  const closeProfileModal = () => {
    setShowProfileModal(false);
    setUpdateError('');
    setUpdateSuccess('');
    setUsernameNotice('');
    setShowDeleteConfirm(false);
    setDeleteConfirmText('');
    setDeleteError('');
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Type DELETE in uppercase to permanently delete your account.');
      return;
    }
    setDeleteError('');
    setIsDeleting(true);
    try {
      await deleteAccount();
      setShowProfileModal(false);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(
        formatAuthError(
          err,
          'Could not delete your account right now. Please sign out, sign back in, and try again.'
        )
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const arms = [
    {
      id: "journal",
      title: "Journal",
      category: "RISK & TRADE ANALYTICS",
      description: "Risk calculation, trade journals, multiple accounts, account analysis, EA auto journal, calendar, and more.",
      icon: <Calculator className="text-emerald" size={28} aria-hidden="true" />,
      badge: "FREE TOOL",
      badgeColor: "bg-emerald/15 text-emerald-bright border-emerald/30",
      externalUrl: "https://jtgjournal.johnadtradersgroup.name.ng/",
      cta: "Open Journal",
      isLive: true,
      features: ["Risk Calculation & Trade Journals", "Multiple Accounts & Account Analysis", "EA Auto Journal & Calendar"]
    },
    {
      id: "themes",
      title: "Themes",
      category: "WALLPAPERS & THEMES",
      description: "Forex/Crypto wallpapers, live wallpapers, finance wallpapers, motivation wallpapers, themes, and more.",
      icon: <Palette className="text-emerald" size={28} aria-hidden="true" />,
      badge: "LIVE",
      badgeColor: "bg-sky-500/15 text-sky-300 border-sky-400/30",
      externalUrl: "https://themes.johnadtradersgroup.name.ng/",
      cta: "Open JTG Themes",
      isLive: true,
      features: ["Forex/Crypto & Finance Wallpapers", "Live & Motivation Wallpapers", "Full Themes & Screen Packs"]
    },
    {
      id: "education",
      title: "Education",
      category: "LESSONS & PSYCHOLOGY",
      description: "Clear lessons on market structure, trading psychology, and sticking to your rules without guesswork.",
      icon: <GraduationCap className="text-amber-300" size={28} aria-hidden="true" />,
      badge: "COMING SOON",
      badgeColor: "bg-amber-500/15 text-amber-300 border-amber-400/30",
      externalUrl: "#",
      cta: "In Development",
      isLive: false,
      features: ["Market Structure Lessons", "Trading Psychology Guides", "Prop Firm Rule Checklists"]
    },
    {
      id: "risk-guard",
      title: "Risk Guard",
      category: "AUTOMATED RISK MONITORING",
      description: "Automated drawdown alerts, daily loss limits, and software checklists to help monitor funded and challenge rules.",
      icon: <Shield className="text-amber-300" size={28} aria-hidden="true" />,
      badge: "COMING SOON",
      badgeColor: "bg-amber-500/15 text-amber-300 border-amber-400/30",
      externalUrl: "#",
      cta: "In Development",
      isLive: false,
      features: ["Daily Drawdown Alerts", "Prop Rule Checklists", "Multi-Account Sync"]
    }
  ];

  // Explicit loading branch prevents unauthenticated dashboard flash
  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center px-4 text-center">
        <Loader2 size={32} className="animate-spin text-emerald mb-4" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-300">Checking your JTG account...</p>
      </div>
    );
  }

  // Signed-out access gate
  if (!user) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center px-4 pb-24 text-center selection:bg-emerald/30">
        <MotionMain
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 sm:p-10 max-w-md w-full bg-navy-900 border border-white/15 rounded-3xl shadow-2xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald flex items-center justify-center mx-auto mb-5">
            <Lock size={28} aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">
            {sessionExpired ? 'Session Timed Out' : 'Sign In Required'}
          </h1>
          <p className="text-sm text-slate-300 mb-6 leading-relaxed text-pretty">
            {sessionExpired
              ? 'For your security, you were signed out after being away. Please sign in again to open your dashboard.'
              : 'Sign in with Google or your email to open your JTG dashboard and tools.'}
          </p>
          <Link
            to="/auth"
            className="w-full min-h-[44px] py-3.5 px-4 bg-emerald hover:bg-emerald-bright text-navy-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
          >
            <span>Sign In</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <div className="mt-4">
            <Link to="/" className="min-h-[44px] px-4 inline-flex items-center text-xs font-medium text-slate-300 hover:text-white transition-colors">
              &larr; Back to Home
            </Link>
          </div>
        </MotionMain>
      </div>
    );
  }

  // Unverified email/password gate
  if (!emailVerified) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center px-4 pb-24 text-center selection:bg-emerald/30">
        <MotionMain
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 sm:p-10 max-w-md w-full bg-navy-900 border border-white/15 rounded-3xl shadow-2xl space-y-5"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald flex items-center justify-center mx-auto">
            <Mail size={28} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white uppercase tracking-tight">
              Verify Your Email
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Verify <span className="font-mono text-white font-semibold break-all">{user.email}</span> before opening your member dashboard.
            </p>
          </div>

          {verifyErr && (
            <div role="alert" className="p-3.5 bg-red-500/15 border border-red-400/30 rounded-xl text-xs text-red-200 flex items-start gap-2 text-left">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
              <span>{verifyErr}</span>
            </div>
          )}

          {verifyMsg && (
            <div role="status" className="p-3.5 bg-emerald/15 border border-emerald/30 rounded-xl text-xs text-emerald-bright flex items-start gap-2 text-left">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{verifyMsg}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleVerifyCheck}
            disabled={checkingVerif}
            className="w-full min-h-[44px] py-3.5 px-4 bg-emerald hover:bg-emerald-bright text-navy-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm cursor-pointer disabled:opacity-60"
          >
            {checkingVerif ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                <span>Checking...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>I&apos;ve Verified My Email</span>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleVerifyResend}
              disabled={resendingVerif}
              className="min-h-[44px] px-2 text-xs text-slate-300 hover:text-emerald-bright underline font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {resendingVerif ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <RefreshCw size={14} aria-hidden="true" />}
              <span>Resend Link</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] px-2 text-xs text-slate-300 hover:text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </MotionMain>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-950 text-white selection:bg-emerald/30 pb-28">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-navy-950/90 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[4.5rem] sm:min-h-[5rem] flex items-center justify-between gap-3">
          {/* Left: Back Arrow + Logo & Brand Title */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              aria-label="Return to Home"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white transition-colors flex items-center justify-center shrink-0"
            >
              <ArrowLeft size={18} className="text-emerald" aria-hidden="true" />
            </Link>

            <Link to="/" className="flex items-center gap-3 group min-w-0">
              <img
                src={logo}
                alt="JTG Logo"
                className="h-9 sm:h-10 w-auto shrink-0"
              />
              <div className="hidden sm:block min-w-0">
                <span className="text-lg lg:text-xl font-black uppercase tracking-tight text-white group-hover:text-emerald-bright transition-colors block whitespace-nowrap">
                  Johnad Traders Group
                </span>
                <span className="text-xs text-slate-400 uppercase tracking-wider block font-mono">
                  Dashboard
                </span>
              </div>
            </Link>
          </div>

          {/* Right: User Avatar + Dropdown Button */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setShowDropdown(!showDropdown)}
              aria-expanded={showDropdown}
              aria-haspopup="menu"
              aria-label={`Account menu for @${cleanUsername}`}
              className="min-h-[44px] flex items-center gap-2.5 bg-navy-900 border border-white/15 hover:border-emerald/50 rounded-full pl-2 pr-3.5 py-1.5 cursor-pointer transition-colors"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Trader avatar'}
                  className="w-8 h-8 rounded-full border border-emerald/50 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-emerald/20 flex items-center justify-center text-emerald font-bold text-xs border border-emerald/40">
                  {user.displayName?.[0]?.toUpperCase() || <User size={14} aria-hidden="true" />}
                </div>
              )}
              <span className="text-sm font-bold text-emerald-bright max-w-[130px] truncate">
                @{cleanUsername}
              </span>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className={`text-slate-300 transition-transform duration-200 ${
                  showDropdown ? 'rotate-180 text-emerald' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {showDropdown && (
                <MotionDiv
                  role="menu"
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2.5 w-64 bg-navy-900 border border-white/15 rounded-2xl p-2.5 shadow-2xl z-50 text-white"
                >
                  <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald/20 flex items-center justify-center text-emerald font-bold text-xs border border-emerald/40 shrink-0">
                        {cleanUsername[0]?.toUpperCase() || 'T'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-white truncate">
                          {user?.displayName || cleanUsername}
                        </p>
                        <p className="text-xs text-slate-300 truncate font-mono">
                          @{cleanUsername}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowDropdown(false);
                        setShowProfileModal(true);
                      }}
                      className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <Edit3 size={15} className="text-emerald" aria-hidden="true" />
                      <span>Edit Profile</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-300 hover:text-red-200 hover:bg-red-500/10 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </MotionDiv>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Hub Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {/* Welcome Header Banner */}
        <section className="relative p-6 sm:p-10 rounded-3xl bg-navy-900 border border-white/15 shadow-2xl overflow-hidden mb-10 sm:mb-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald/15 border border-emerald/30 text-emerald-bright text-xs font-bold tracking-wide uppercase mb-3">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Dashboard</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white uppercase tracking-tight">
                Welcome <span className="text-emerald-bright">{cleanUsername}</span>
              </h1>
              <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed text-pretty">
                {savedBio}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-lg bg-navy-950 border border-white/10 text-xs font-medium text-slate-200">
                  Style: <strong className="text-white">{savedStyle}</strong>
                </span>
                <span className="px-3 py-1 rounded-lg bg-navy-950 border border-white/10 text-xs font-medium text-slate-200">
                  Focus: <strong className="text-emerald-bright font-mono">{savedPair}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 self-start lg:self-center w-full sm:w-auto">
              <a
                href={buildSubsidiaryUrl('https://jtgjournal.johnadtradersgroup.name.ng/', cleanUsername)}
                className="jtg-press min-h-[44px] px-5 py-3 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>Open Journal</span>
                <ExternalLink size={15} aria-hidden="true" />
              </a>
              <a
                href={buildSubsidiaryUrl('https://themes.johnadtradersgroup.name.ng/', cleanUsername)}
                className="jtg-press min-h-[44px] px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Sparkles size={15} className="text-emerald" aria-hidden="true" />
                <span>Open JTG Themes</span>
              </a>
            </div>
          </div>
        </section>

        {/* The 4 Arms Grid */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-bright mb-1">
              Your JTG Tools
            </p>
            <h2 className="text-2xl font-black uppercase text-white">
              All Platforms
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            2 LIVE &bull; 2 COMING SOON
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {arms.map((arm) => (
            <article
              key={arm.id}
              className={`group relative bg-navy-900 border rounded-3xl p-6 sm:p-8 transition-colors shadow-xl flex flex-col justify-between ${
                arm.isLive
                  ? 'border-white/15 hover:border-emerald/50'
                  : 'border-white/10'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-6">
                  <div className="p-3.5 bg-navy-950 rounded-2xl border border-white/10">
                    {arm.icon}
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${arm.badgeColor} flex items-center gap-1.5 whitespace-nowrap`}>
                    {!arm.isLive && <Clock size={12} aria-hidden="true" />}
                    {arm.badge}
                  </span>
                </div>

                <p className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-1">
                  {arm.category}
                </p>
                <h3 className="text-2xl font-black text-white mb-3">
                  {arm.title}
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed mb-6 text-pretty">
                  {arm.description}
                </p>

                <ul className="space-y-2 mb-8">
                  {arm.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-slate-200">
                      <CheckCircle2 size={14} className={arm.isLive ? 'text-emerald shrink-0' : 'text-amber-300 shrink-0'} aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2">
                {arm.isLive ? (
                  <a
                    href={buildSubsidiaryUrl(arm.externalUrl, cleanUsername)}
                    className="jtg-press w-full min-h-[44px] py-3 px-4 bg-emerald hover:bg-emerald-bright text-navy-950 text-sm font-bold rounded-xl flex items-center justify-center gap-2"
                  >
                    <span>{arm.cta}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                ) : (
                  <p className="py-2 text-xs text-amber-300 font-semibold flex items-center gap-2">
                    <Clock size={14} aria-hidden="true" />
                    <span>Currently in development — releasing soon</span>
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* Edit Profile Modal */}
      <AccessibleModal
        isOpen={showProfileModal}
        onClose={closeProfileModal}
        labelledBy="edit-profile-title"
        describedBy="edit-profile-desc"
        maxWidthClass="max-w-lg"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald/15 text-emerald border border-emerald/30">
              <Edit3 size={18} aria-hidden="true" />
            </div>
            <div>
              <h2 id="edit-profile-title" className="text-xl font-black uppercase">Edit Profile</h2>
              <p id="edit-profile-desc" className="text-xs text-slate-300">Update your handle, trading style, and focus pair</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeProfileModal}
            aria-label="Close edit profile modal"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {updateError && (
          <div role="alert" className="mb-4 p-3.5 bg-red-500/15 border border-red-400/30 text-red-200 text-xs font-semibold rounded-xl flex items-start gap-2.5">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
            <span>{updateError}</span>
          </div>
        )}

        {updateSuccess && (
          <div role="status" className="mb-4 p-3.5 bg-emerald/15 border border-emerald/30 text-emerald-bright text-xs font-semibold rounded-xl flex items-center gap-2">
            <Check size={16} aria-hidden="true" />
            <span>{updateSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label htmlFor="profile-username" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald">
                <AtSign size={16} aria-hidden="true" />
              </div>
              <input
                id="profile-username"
                data-autofocus
                type="text"
                required
                value={profileForm.username}
                onChange={(e) => {
                  const raw = e.target.value;
                  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '');
                  setUsernameNotice(
                    raw.toLowerCase() !== cleaned
                      ? 'Unsupported characters were removed. Use letters, numbers, and underscores only.'
                      : ''
                  );
                  setProfileForm({ ...profileForm, username: cleaned });
                }}
                maxLength={20}
                aria-describedby="profile-username-hint"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-base sm:text-sm text-white placeholder-slate-400 font-mono focus:outline-none focus:border-emerald"
                placeholder="your_username"
              />
            </div>
            <p id="profile-username-hint" className="mt-1.5 text-xs text-slate-400">
              Usernames must be unique. Your old handle is released when you save a new one.
            </p>
            {usernameNotice && (
              <p className="mt-1 text-xs text-amber-300" role="status">
                {usernameNotice}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="profile-display-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
              Display Name
            </label>
            <input
              id="profile-display-name"
              type="text"
              value={profileForm.displayName}
              onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-base sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald"
              placeholder="e.g. John Doe"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-trading-style" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
                Trading Style
              </label>
              <select
                id="profile-trading-style"
                value={profileForm.tradingStyle}
                onChange={(e) => setProfileForm({ ...profileForm, tradingStyle: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-sm sm:text-xs text-white focus:outline-none focus:border-emerald"
              >
                <option value="Scalper">Scalper (M1-M5)</option>
                <option value="Day Trader">Day Trader (M15-H1)</option>
                <option value="Swing Trader">Swing Trader (H4-D1)</option>
                <option value="Position Trader">Position Trader (Weekly)</option>
              </select>
            </div>

            <div>
              <label htmlFor="profile-primary-asset" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
                Primary Asset
              </label>
              <select
                id="profile-primary-asset"
                value={profileForm.preferredPair}
                onChange={(e) => setProfileForm({ ...profileForm, preferredPair: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-sm sm:text-xs text-white focus:outline-none focus:border-emerald"
              >
                <option value="XAUUSD (Gold)">XAUUSD (Gold)</option>
                <option value="EURUSD (Euro)">EURUSD (Euro)</option>
                <option value="BTCUSD (Bitcoin)">BTCUSD (Crypto)</option>
                <option value="NAS100 (Nasdaq)">NAS100 (Indices)</option>
                <option value="US30 (Dow Jones)">US30 (Indices)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
              Trading Bio / Motto
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-base sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald resize-none"
              placeholder="Short bio or strategy rules"
            />
          </div>

          <div className="pt-3 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
            <button
              type="button"
              onClick={closeProfileModal}
              className="min-h-[44px] px-4 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating || isDeleting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald hover:bg-emerald-bright disabled:opacity-50 text-navy-950 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isUpdating ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>Save Profile Changes</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10">
          {!showDeleteConfirm ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-red-300">
                  Delete Account
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Permanently remove your JTG account, username reservation, and saved profile data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setDeleteConfirmText('');
                  setShowDeleteConfirm(true);
                }}
                className="min-h-[44px] px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-400/30 rounded-xl text-xs font-bold text-red-200 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete Account</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-red-300">
                  Confirm Permanent Account Deletion
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  This removes your authentication record, releases <span className="font-mono text-white">@{cleanUsername}</span>, and deletes your profile settings. Type <span className="font-mono font-bold text-white">DELETE</span> below to proceed.
                </p>
              </div>

              {deleteError && (
                <div role="alert" className="p-3 bg-red-500/15 border border-red-400/30 text-red-200 text-xs font-semibold rounded-xl flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div>
                <label htmlFor="delete-confirm-input" className="sr-only">
                  Type DELETE to confirm account deletion
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-navy-950 border border-red-400/35 rounded-xl text-base sm:text-sm text-white placeholder-slate-400 font-mono focus:outline-none focus:border-red-400"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmText('');
                    setDeleteError('');
                  }}
                  className="min-h-[44px] px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                >
                  Keep Account
                </button>
                <button
                  type="button"
                  disabled={isDeleting || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                  onClick={handleDeleteAccount}
                  className="min-h-[44px] px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-45 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Permanently Delete</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </AccessibleModal>
    </div>
  );
};

export default EcosystemPortal;
