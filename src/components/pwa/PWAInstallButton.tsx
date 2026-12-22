import React, { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { Modal } from '../shared/Modal';
import { usePWAInstall } from './usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#A62435] font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4" />
        Install app
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E8C6CA] bg-[#FDF4F5] font-medium text-[#A62435] transition-colors hover:bg-[#F8E5E7] whitespace-nowrap ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
          }`}
        >
          <Share className="h-3.5 w-3.5" />
          Install on iOS
        </button>

        <Modal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} title="Install Dear, Life on iPhone or iPad">
          <ol className="space-y-3 text-sm leading-relaxed text-[#4F3B3E]">
            <li>
              <strong className="text-[#2B1B1E]">1.</strong> Open this page in <strong>Safari</strong>.
            </li>
            <li>
              <strong className="text-[#2B1B1E]">2.</strong> Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
            </li>
            <li>
              <strong className="text-[#2B1B1E]">3.</strong> Scroll down and choose <strong>Add to Home Screen</strong>.
            </li>
            <li>
              <strong className="text-[#2B1B1E]">4.</strong> Tap <strong>Add</strong>. Dear, Life will open directly from your home screen in standalone mode.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="mt-5 w-full rounded-lg bg-[#A62435] py-2.5 text-sm font-medium text-white hover:bg-[#8B1C2B]"
          >
            Got it
          </button>
        </Modal>
      </>
    );
  }

  return null;
};
