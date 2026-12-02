import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { User, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { GameScreenLayout, WoodenPanel, GameButton } from '../components/common';
import { GAME_ASSETS } from '../assets';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setClientError(null);

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      setClientError('Username must be at least 3 characters long');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
      setClientError('Username can only contain letters, numbers, and underscores');
      return;
    }
    if (!email.trim()) {
      setClientError('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setClientError('Password must be at least 6 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setClientError('Passwords do not match');
      return;
    }

    try {
      await register({
        username: trimmedUsername,
        email: email.trim(),
        password,
        confirmPassword,
      });
      navigate('/home', { replace: true });
    } catch {
      // Error handled in store
    }
  };

  return (
    <GameScreenLayout bgVariant="wooden" showFireflies={true} className="justify-between items-center py-3">
      {/* Top Branding Logo */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[240px] sm:max-w-[260px] mx-auto filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)] pt-1"
      >
        <img
          src={GAME_ASSETS.branding.logo}
          alt="Snake & Ladder"
          className="w-full h-auto object-contain"
        />
      </motion.div>

      {/* Main Wooden Register Plaque */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="w-full my-auto px-1"
      >
        <WoodenPanel variant="wood" title="Create Account" hangingRopes={false} className="p-4 sm:p-5">
          {/* Error Banner */}
          {(clientError || error) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-3 p-2.5 rounded-xl bg-[#5A0D14]/90 border border-[#EF4444] flex items-start gap-2 text-xs text-[#FFF0C7] font-bold shadow"
            >
              <AlertCircle className="h-4 w-4 text-[#EF4444] mt-0.5 shrink-0" />
              <span>{clientError || error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-2.5">
            {/* Username Field */}
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-0.5 drop-shadow">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#B96A23]">
                  <User className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="JungleMaster"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#FFF5DC] border-2 border-[#853B0E] rounded-xl text-sm text-[#3D210F] font-bold placeholder:text-[#853B0E]/60 focus:outline-none focus:ring-2 focus:ring-[#80D923] shadow-inner"
                />
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-0.5 drop-shadow">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#B96A23]">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="master@jungle.com"
                  autoComplete="email"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#FFF5DC] border-2 border-[#853B0E] rounded-xl text-sm text-[#3D210F] font-bold placeholder:text-[#853B0E]/60 focus:outline-none focus:ring-2 focus:ring-[#80D923] shadow-inner"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-0.5 drop-shadow">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#B96A23]">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  className="w-full pl-9 pr-10 py-2 bg-[#FFF5DC] border-2 border-[#853B0E] rounded-xl text-sm text-[#3D210F] font-bold placeholder:text-[#853B0E]/60 focus:outline-none focus:ring-2 focus:ring-[#80D923] shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#853B0E] hover:text-[#3D210F] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-0.5 drop-shadow">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#B96A23]">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#FFF5DC] border-2 border-[#853B0E] rounded-xl text-sm text-[#3D210F] font-bold placeholder:text-[#853B0E]/60 focus:outline-none focus:ring-2 focus:ring-[#80D923] shadow-inner"
                />
              </div>
            </div>

            {/* Glossy Green Register Button */}
            <div className="pt-2">
              <GameButton
                type="submit"
                variant="green"
                size="md"
                isLoading={isLoading}
              >
                Register
              </GameButton>
            </div>
          </form>

          {/* Login Link */}
          <div className="mt-3 pt-2 border-t-2 border-[#853B0E]/60 text-center">
            <span className="text-xs text-[#FFF0C7]/90 font-medium">
              Already have an account?{' '}
            </span>
            <Link
              to="/login"
              className="text-xs font-display tracking-wider uppercase text-[#F9C44B] hover:text-white underline font-bold drop-shadow"
            >
              Login
            </Link>
          </div>
        </WoodenPanel>
      </motion.div>

      {/* Snake Mascot Peeking */}
      <div className="w-full flex justify-end px-2 -mb-2 pointer-events-none select-none">
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="w-20 h-20 sm:w-24 sm:h-24 filter drop-shadow-[0_8px_12px_rgba(0,0,0,0.7)]"
        >
          <img
            src={GAME_ASSETS.decorations.snakeMascot}
            alt="Snake Mascot"
            className="w-full h-full object-contain"
          />
        </motion.div>
      </div>
    </GameScreenLayout>
  );
};
