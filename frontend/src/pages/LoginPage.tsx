import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { GameScreenLayout, WoodenPanel, GameButton } from '../components/common';
import { GAME_ASSETS } from '../assets';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading, error, clearError } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/home';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setClientError(null);

    if (!email.trim()) {
      setClientError('Please enter your email address');
      return;
    }
    if (!password) {
      setClientError('Please enter your password');
      return;
    }

    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch {
      // Error handled in store
    }
  };

  const handleDemoFill = () => {
    setEmail('roshan@example.com');
    setPassword('Password@123');
  };

  return (
    <GameScreenLayout bgVariant="wooden" showFireflies={true} className="justify-between items-center py-4">
      {/* Top Game Branding Logo */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-[260px] sm:max-w-[290px] mx-auto filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)] pt-2"
      >
        <img
          src={GAME_ASSETS.branding.logo}
          alt="Snake & Ladder"
          className="w-full h-auto object-contain"
        />
      </motion.div>

      {/* Main Wooden Login Plaque */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="w-full my-auto px-1"
      >
        <WoodenPanel variant="wood" title="Player Login" hangingRopes={false} className="p-5 sm:p-6">
          {/* Error Banner */}
          {(clientError || error) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-4 p-2.5 rounded-xl bg-[#5A0D14]/90 border border-[#EF4444] flex items-start gap-2 text-xs text-[#FFF0C7] font-bold shadow"
            >
              <AlertCircle className="h-4 w-4 text-[#EF4444] mt-0.5 shrink-0" />
              <span>{clientError || error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-1 drop-shadow">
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
                  placeholder="champion@snakeladder.com"
                  autoComplete="email"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-[#FFF5DC] border-2 border-[#853B0E] rounded-xl text-sm text-[#3D210F] font-bold placeholder:text-[#853B0E]/60 focus:outline-none focus:ring-2 focus:ring-[#80D923] focus:border-[#80D923] shadow-inner transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-1 drop-shadow">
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
                  autoComplete="current-password"
                  required
                  className="w-full pl-9 pr-10 py-2.5 bg-[#FFF5DC] border-2 border-[#853B0E] rounded-xl text-sm text-[#3D210F] font-bold placeholder:text-[#853B0E]/60 focus:outline-none focus:ring-2 focus:ring-[#80D923] focus:border-[#80D923] shadow-inner transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#853B0E] hover:text-[#3D210F] focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Glossy Green Login Button */}
            <div className="pt-2">
              <GameButton
                type="submit"
                variant="green"
                size="md"
                isLoading={isLoading}
              >
                Login
              </GameButton>
            </div>

            {/* Demo Credential Quick Fill (Development helper) */}
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={handleDemoFill}
                className="text-[11px] text-[#F9C44B] hover:text-[#FFF0C7] font-bold underline transition-colors cursor-pointer"
              >
                Auto-fill Demo Credentials
              </button>
            </div>
          </form>

          {/* Register Link */}
          <div className="mt-4 pt-3 border-t-2 border-[#853B0E]/60 text-center">
            <span className="text-xs text-[#FFF0C7]/90 font-medium">
              Don't have an account?{' '}
            </span>
            <Link
              to="/register"
              className="text-xs font-display tracking-wider uppercase text-[#F9C44B] hover:text-white underline font-bold drop-shadow"
            >
              Register Now
            </Link>
          </div>
        </WoodenPanel>
      </motion.div>

      {/* Snake Mascot Peeking in Bottom Corner */}
      <div className="w-full flex justify-end px-2 -mb-2 pointer-events-none select-none">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="w-24 h-24 sm:w-28 sm:h-28 filter drop-shadow-[0_8px_12px_rgba(0,0,0,0.7)]"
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
