import React, { useState } from 'react';
import { AchievementsPanel } from './growth/AchievementsPanel';
import { BookshelfPanel } from './growth/BookshelfPanel';
import { GoalsPanel } from './growth/GoalsPanel';
import { LifeBalancePanel } from './growth/LifeBalancePanel';
import { VisionBoardPanel } from './growth/VisionBoardPanel';

export type GrowthTab = 'bookshelf' | 'goals' | 'vision' | 'balance' | 'badges';

interface GrowthViewProps {
  initialTab?: GrowthTab;
  standalone?: boolean;
  onOpenConnectedApps?: () => void;
}

export const GrowthView: React.FC<GrowthViewProps> = ({
  initialTab = 'bookshelf',
  standalone = false,
  onOpenConnectedApps,
}) => {
  const [selectedTab, setTab] = useState<GrowthTab>(initialTab);
  const tab = standalone ? initialTab : selectedTab;
  const titles = {bookshelf:'Library',goals:'Goals',vision:'Vision Board',balance:'Life Balance',badges:'Badges'};

  const descriptions = {bookshelf:'Your reading collection and connected Booklynn library.',goals:'Set intentions and track meaningful progress.',vision:'Collect images, quotes and intentions for your future.',balance:'Reflect on satisfaction across the areas of your life.',badges:'Celebrate milestones and recorded accomplishments.'};
  return (
    <div className="dl-village-growth space-y-6 anim-fade-up">
      <div className="dl-growth-header flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#2B1B1E]">{standalone ? titles[tab] : 'Growth & Reflections'}</h1>
          <p className="mt-0.5 text-sm text-[#6C565A]">{standalone ? descriptions[tab] : 'Your bookshelf, intentions, life balance, and quiet milestones.'}</p>
        </div>
        {!standalone && <div className="dl-growth-tabs flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
          {([
            ['bookshelf', 'Bookshelf'],
            ['goals', 'Goals'],
            ['vision', 'Vision Board'],
            ['balance', 'Life Balance'],
            ['badges', 'Badges'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === key ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>}
      </div>

      {tab === 'bookshelf' && <BookshelfPanel onOpenConnectedApps={onOpenConnectedApps} />}
      {tab === 'goals' && <GoalsPanel />}
      {tab === 'vision' && <VisionBoardPanel />}
      {tab === 'balance' && <LifeBalancePanel />}
      {tab === 'badges' && <AchievementsPanel />}
    </div>
  );
};
