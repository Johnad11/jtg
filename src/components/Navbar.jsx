import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, User, ShieldCheck, LayoutDashboard, LogIn } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';

const MotionDiv = m.div;

const Navbar = () => {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const { user, userData, loading, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setDropdownOpen(false);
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
        setDropdownOpen(false);
        try {
            await logout();
            navigate('/');
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const displayHandle = userData?.username
        ? `@${userData.username}`
        : user?.displayName
        ? `@${user.displayName.replace(/\s+/g, '').toLowerCase()}`
        : '@trader';

    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-navy-950/90 backdrop-blur-md border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between min-h-[4.5rem] sm:min-h-[5rem] gap-3">
                    {/* Brand Logo & Name */}
                    <Link to="/" className="jtg-press flex items-center gap-2.5 sm:gap-3 group min-w-0">
                        <img
                            src={logo}
                            alt="JTG Logo"
                            className="h-9 sm:h-10 w-auto shrink-0"
                        />
                        <span className="text-base sm:text-lg lg:text-xl font-black tracking-tight text-white uppercase group-hover:text-emerald-bright transition-colors whitespace-nowrap">
                            <span className="sm:hidden">JTG</span>
                            <span className="hidden sm:inline">Johnad Traders Group</span>
                        </span>
                    </Link>

                    {/* Right side: Login / Profile */}
                    <div className="flex items-center gap-2 shrink-0">
                        {loading ? (
                            <div className="h-10 w-24 sm:w-28 bg-white/5 animate-pulse rounded-full" />
                        ) : user ? (
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    type="button"
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                    className="jtg-press min-h-[44px] flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-navy-900 border border-white/15 hover:border-emerald/50 text-left cursor-pointer group"
                                    aria-expanded={dropdownOpen}
                                    aria-haspopup="menu"
                                    aria-label={`Account menu for ${displayHandle}`}
                                >
                                    {user.photoURL ? (
                                        <img
                                            src={user.photoURL}
                                            alt={user.displayName || "User avatar"}
                                            className="w-8 h-8 rounded-full object-cover border border-emerald/50"
                                            referrerPolicy="no-referrer"
                                        />
                                    ) : (
                                        <div className="w-8 h-8 rounded-full bg-emerald/20 flex items-center justify-center text-emerald font-bold border border-emerald/40 text-xs">
                                            {user.displayName?.[0]?.toUpperCase() || <User size={16} aria-hidden="true" />}
                                        </div>
                                    )}

                                    <span className="text-sm font-bold text-white group-hover:text-emerald-bright transition-colors hidden sm:inline-block pr-1 max-w-[130px] truncate">
                                        {displayHandle}
                                    </span>

                                    <ChevronDown
                                        size={16}
                                        aria-hidden="true"
                                        className={`text-slate-300 group-hover:text-white transition-transform duration-200 ease-out ${
                                            dropdownOpen ? 'rotate-180 text-emerald' : ''
                                        }`}
                                    />
                                </button>

                                {/* Dropdown Menu — origin-top-right, Emil popover timing */}
                                <AnimatePresence>
                                    {dropdownOpen && (
                                        <MotionDiv
                                            role="menu"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                                            className="origin-top-right absolute right-0 mt-2 w-64 rounded-2xl bg-navy-900 border border-white/15 shadow-2xl py-2 z-50 overflow-hidden"
                                        >
                                            <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02]">
                                                <div className="flex items-center gap-3">
                                                    {user.photoURL ? (
                                                        <img
                                                            src={user.photoURL}
                                                            alt="Avatar"
                                                            className="w-10 h-10 rounded-full border border-emerald/40"
                                                            referrerPolicy="no-referrer"
                                                        />
                                                    ) : (
                                                        <div className="w-10 h-10 rounded-full bg-emerald/20 flex items-center justify-center text-emerald font-bold border border-emerald/40">
                                                            {user.displayName?.[0]?.toUpperCase() || <User size={18} aria-hidden="true" />}
                                                        </div>
                                                    )}
                                                    <div className="overflow-hidden">
                                                        <p className="text-sm font-bold text-white truncate">
                                                            {user.displayName || 'Trader'}
                                                        </p>
                                                        <p className="text-xs font-bold text-emerald-bright truncate">
                                                            {displayHandle}
                                                        </p>
                                                        <p className="text-xs text-slate-300 truncate">
                                                            {user.email}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="mt-2.5 flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald/15 text-emerald-bright text-xs font-semibold">
                                                    <ShieldCheck size={14} aria-hidden="true" />
                                                    <span>Signed in</span>
                                                </div>
                                            </div>

                                            <div className="py-1.5">
                                                <Link
                                                    to="/ecosystem"
                                                    role="menuitem"
                                                    onClick={() => setDropdownOpen(false)}
                                                    className="jtg-press w-full min-h-[44px] text-left px-4 py-2.5 text-xs text-slate-200 hover:text-white hover:bg-white/5 flex items-center justify-between font-medium"
                                                >
                                                    <span className="text-emerald-bright font-bold">Open Dashboard</span>
                                                    <LayoutDashboard size={15} className="text-emerald" aria-hidden="true" />
                                                </Link>
                                            </div>

                                            <div className="pt-1 border-t border-white/10">
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={handleLogout}
                                                    className="jtg-press w-full min-h-[44px] text-left px-4 py-2.5 text-xs font-semibold text-red-300 hover:text-red-200 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
                                                >
                                                    <LogOut size={15} aria-hidden="true" />
                                                    <span>Sign Out</span>
                                                </button>
                                            </div>
                                        </MotionDiv>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <Link
                                to="/auth"
                                className="jtg-press min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 bg-emerald hover:bg-emerald-bright text-navy-950 px-4 sm:px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm whitespace-nowrap"
                            >
                                <LogIn size={16} aria-hidden="true" />
                                <span>Sign In</span>
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
