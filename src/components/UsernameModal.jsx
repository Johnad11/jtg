import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCheck, AtSign, AlertCircle, Loader2, LogOut } from 'lucide-react';
import AccessibleModal from './AccessibleModal';
import { formatAuthError } from '../utils/authErrors';

const UsernameModal = ({ isOpen, onSubmit, onLogout, userEmail, initialSuggestedUsername = '' }) => {
  const [username, setUsername] = useState(initialSuggestedUsername);
  const [error, setError] = useState('');
  const [characterNotice, setCharacterNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  // Populate suggestion whenever modal opens or suggested handle changes
  useEffect(() => {
    if (isOpen) {
      setUsername((prev) => prev || initialSuggestedUsername || '');
      setError('');
      setCharacterNotice('');
    }
  }, [isOpen, initialSuggestedUsername]);

  const validateUsername = (val) => {
    const trimmed = val.trim();
    if (!trimmed) {
      return 'Username cannot be empty.';
    }
    if (trimmed.length < 3) {
      return 'Username must be at least 3 characters.';
    }
    if (trimmed.length > 20) {
      return 'Username cannot exceed 20 characters.';
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      return 'Only letters, numbers, and underscores (_) are allowed.';
    }
    return '';
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (raw.toLowerCase() !== cleaned) {
      setCharacterNotice('Unsupported characters were removed. Use letters, numbers, and underscores only.');
    } else {
      setCharacterNotice('');
    }
    setUsername(cleaned);
    if (error) {
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateUsername(username);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await onSubmit(username.trim());
      navigate('/ecosystem');
    } catch (err) {
      setError(formatAuthError(err, 'Could not claim this username. Please try another.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AccessibleModal
      isOpen={isOpen}
      dismissible={false}
      labelledBy="username-modal-title"
      describedBy="username-modal-desc"
      maxWidthClass="max-w-md"
    >
      <div className="flex items-center justify-center w-14 h-14 mx-auto mb-5 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald">
        <UserCheck size={28} aria-hidden="true" />
      </div>

      <h2 id="username-modal-title" className="text-2xl font-black text-center tracking-tight text-white mb-2">
        Pick Your Username
      </h2>
      <p id="username-modal-desc" className="text-sm text-center text-slate-300 mb-6 text-pretty">
        Welcome to Johnad Traders Group. Choose a <span className="text-emerald-bright font-semibold">@username</span> to finish setting up your account.
      </p>

      {userEmail && (
        <div className="mb-6 px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-slate-300 text-center truncate">
          Signed in as <span className="text-white font-semibold">{userEmail}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="username-modal-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2">
            Choose Username
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald">
              <AtSign size={18} aria-hidden="true" />
            </div>
            <input
              id="username-modal-input"
              data-autofocus
              type="text"
              value={username}
              onChange={handleInputChange}
              placeholder="your_handle"
              maxLength={20}
              disabled={isSubmitting}
              aria-describedby="username-modal-hint"
              className="w-full pl-10 pr-4 py-3 bg-navy-950 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-emerald focus:ring-1 focus:ring-emerald transition-all font-mono text-base sm:text-sm min-h-[44px]"
            />
          </div>
          <p id="username-modal-hint" className="mt-2 text-xs text-slate-400">
            3–20 characters. Letters, numbers, and underscores only.
          </p>
          {characterNotice && (
            <p className="mt-1.5 text-xs text-amber-300" role="status">
              {characterNotice}
            </p>
          )}
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 p-3 bg-red-500/15 border border-red-400/30 rounded-xl text-xs text-red-200">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting || !username.trim()}
          className="w-full min-h-[44px] py-3 px-4 bg-emerald hover:bg-emerald-bright disabled:opacity-50 disabled:cursor-not-allowed text-navy-950 font-bold rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              <span>Setting up your account...</span>
            </>
          ) : (
            <span>Save &amp; Continue</span>
          )}
        </button>
      </form>

      {onLogout && (
        <div className="mt-6 pt-4 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-3 text-xs text-slate-300 hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Cancel and Sign Out</span>
          </button>
        </div>
      )}
    </AccessibleModal>
  );
};

export default UsernameModal;
