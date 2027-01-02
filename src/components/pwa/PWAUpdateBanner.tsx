import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { usePlanner } from '../../store/PlannerContext';

export const PWAUpdateBanner: React.FC = () => {
  const { state } = usePlanner();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  const isFocusRunning = !!state.activeTimer?.isRunning;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-[#E2D6EA] bg-[#FFFCF8] px-4 py-3 shadow-lg lg:bottom-5 lg:left-auto lg:right-5">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#493951]">Update available</p>
        <p className="text-[11px] text-[#806F91]">
          {isFocusRunning
            ? 'Update safely after your active focus session finishes.'
            : 'Refresh to load the latest version. Your saved data stays intact.'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="rounded-lg px-2.5 py-1.5 text-xs text-[#806F91] hover:bg-[#F2EBF9]"
        >
          Later
        </button>
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="inline-flex items-center gap-1 rounded-lg bg-[#493951] px-3 py-1.5 text-xs font-medium text-[#FFF8EF] hover:bg-[#35283E]"
        >
          <RefreshCw className="h-3 w-3" />
          Update
        </button>
      </div>
    </div>
  );
};
