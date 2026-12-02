import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import {
  GameScreenLayout,
  WoodenTitlePlaque,
  WoodenParchmentCard,
  GameButton,
} from '../components/common';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="items-center justify-center p-4"
    >
      <div className="w-full max-w-sm space-y-4">
        <div className="flex justify-center -mb-2">
          <WoodenTitlePlaque title="Page Not Found" />
        </div>

        <WoodenParchmentCard>
          <div className="text-center py-4 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF8E7] border border-[#C97B22]/60 flex items-center justify-center mx-auto shadow-xs">
              <Compass className="w-6 h-6 text-[#8A4810]" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#3D1E0B]">
              Table Not Found
            </h2>
            <p className="text-xs font-medium text-[#5C2809] leading-relaxed">
              This table or route could not be found. Return to the lobby to join a match.
            </p>
            <div className="pt-2">
              <GameButton variant="green" size="md" onClick={() => navigate('/home')}>
                Back to Home
              </GameButton>
            </div>
          </div>
        </WoodenParchmentCard>
      </div>
    </GameScreenLayout>
  );
};
