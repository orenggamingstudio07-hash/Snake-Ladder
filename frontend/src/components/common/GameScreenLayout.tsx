import React from 'react';
import { JungleBackground, type BackgroundVariant } from './JungleBackground';

interface GameScreenLayoutProps {
  children: React.ReactNode;
  bgVariant?: BackgroundVariant;
  showFireflies?: boolean;
  className?: string;
  maxWidthClass?: string;
  headerSlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
}

export const GameScreenLayout: React.FC<GameScreenLayoutProps> = ({
  children,
  bgVariant = 'jungle',
  showFireflies = true,
  className = '',
  maxWidthClass = 'sm:max-w-[435px] md:max-w-[450px]',
  headerSlot,
  footerSlot,
}) => {
  return (
    <div className="h-[100dvh] w-full bg-[#020A07] flex items-center justify-center p-0 sm:py-2 sm:px-4 overflow-hidden selection:bg-[#12CFC0] selection:text-white">
      {/* Desktop VIP Tabletop Lounge Ambient Backdrop */}
      <div
        className="fixed inset-0 hidden sm:block pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 68% at 50% 45%, rgba(16, 120, 82, 0.34) 0%, rgba(12, 54, 38, 0.24) 42%, rgba(8, 12, 10, 0.92) 85%, #010403 100%)',
        }}
      />
      <div
        className="fixed inset-0 hidden sm:block pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 35%, rgba(217, 155, 56, 0.08) 0%, transparent 52%)',
        }}
      />

      {/* Main Game Screen Viewport: Fits 100% inside viewport with zero page scroll */}
      <main className={`relative w-full ${maxWidthClass} h-full sm:h-[96dvh] sm:max-h-[900px] bg-[#031912] sm:rounded-[34px] shadow-[0_28px_70px_rgba(0,0,0,0.95)] sm:ring-[6px] sm:ring-[#261105] sm:border sm:border-[#C97B22]/75 overflow-hidden flex flex-col transition-all`}>
        <JungleBackground variant={bgVariant} showFireflies={showFireflies} className="flex flex-col h-full">
          {/* Header slot */}
          {headerSlot && (
            <header className="shrink-0 relative z-20 pt-safe px-3 pt-2 sm:pt-4">
              {headerSlot}
            </header>
          )}

          {/* Main Content Area */}
          <section
            className={`flex-1 min-h-0 ${
              className.includes('overflow-hidden')
                ? 'overflow-hidden'
                : 'overflow-y-auto scrollbar-none'
            } overflow-x-hidden ${
              className.includes('px-') ? '' : 'px-2 sm:px-3'
            } ${className.includes('py-') ? '' : 'py-1 sm:py-2'} flex flex-col ${className}`}
          >
            {children}
          </section>

          {/* Footer slot */}
          {footerSlot && (
            <footer className="shrink-0 relative z-20 pb-safe w-full">
              {footerSlot}
            </footer>
          )}
        </JungleBackground>
      </main>
    </div>
  );
};
