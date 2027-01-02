import React from 'react';
import { isSafeImageUrl } from '../../lib/supabase';
import { Book } from '../../types/planner';

interface BookCoverArtProps {
  book: Book;
  index: number;
  size?: 'sm' | 'lg';
}

export const BookCoverArt: React.FC<BookCoverArtProps> = ({ book, index, size = 'lg' }) => {
  const [failedUrl, setFailedUrl] = React.useState<string | undefined>();
  if (book.coverUrl && failedUrl !== book.coverUrl && isSafeImageUrl(book.coverUrl)) {
    return <img src={book.coverUrl} alt={book.title} loading="lazy" decoding="async" onError={() => setFailedUrl(book.coverUrl)} className="h-full w-full object-contain" />;
  }

  const pattern = index % 4;
  const pct = Math.min(100, Math.round((book.pagesRead / Math.max(1, book.totalPages)) * 100));
  const titleClass = size === 'lg' ? 'text-[13px] leading-tight' : 'text-[10px] leading-tight';
  const authorClass = size === 'lg' ? 'text-[10px]' : 'text-[8px]';

  // Pattern 0: Deep coastal blue with soft white rolling waves ("Tomorrow, and Tomorrow...")
  if (pattern === 0) {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#235674] via-[#2F6F94] to-[#1D445E] p-3 text-left text-white">
        <div>
          <p className={`font-display font-semibold line-clamp-3 ${titleClass}`}>{book.title}</p>
          <p className={`mt-1 opacity-80 truncate ${authorClass}`}>{book.author}</p>
        </div>
        <svg viewBox="0 0 120 56" className="absolute inset-x-0 bottom-0 h-14 w-full" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 24 Q 30 6 60 24 T 120 24 L120 56 L0 56 Z" fill="#5FA6C8" opacity="0.55" />
          <path d="M0 34 Q 30 16 60 34 T 120 34 L120 56 L0 56 Z" fill="#8CC6DF" opacity="0.6" />
          <path d="M0 44 Q 30 30 60 44 T 120 44 L120 56 L0 56 Z" fill="#E8F4FA" opacity="0.85" />
        </svg>
        <div className="relative z-10 h-1 w-full overflow-hidden rounded-full bg-black/25">
          <div className="h-full bg-[#FCE09B]" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }

  // Pattern 1: Warm mustard amber with clean geometric sun stripe ("Four Thousand Weeks")
  if (pattern === 1) {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#EBB642] p-3 text-left text-[#2D2011]">
        <div className="pointer-events-none absolute -right-5 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-[#F7D781]/70" />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 h-2 bg-[#2D2011]/12" />
        <div className="pointer-events-none absolute inset-x-0 bottom-4 h-1 bg-[#2D2011]/20" />
        <div className="relative z-10">
          <p className={`font-display font-bold line-clamp-3 ${titleClass}`}>{book.title}</p>
          <p className={`mt-1 opacity-75 truncate ${authorClass}`}>{book.author}</p>
        </div>
        <div className="relative z-10 h-1 w-full overflow-hidden rounded-full bg-[#2D2011]/15">
          <div className="h-full bg-[#2D2011]" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }

  // Pattern 2: Rose magenta with crisp golden rainbow arches ("Pachinko")
  if (pattern === 2) {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#C7386A] p-3 text-left text-white">
        <div className="relative z-10">
          <p className={`font-display font-semibold line-clamp-2 ${titleClass}`}>{book.title}</p>
          <p className={`mt-1 opacity-80 truncate ${authorClass}`}>{book.author}</p>
        </div>
        <svg viewBox="0 0 120 74" className="absolute inset-x-0 bottom-0 h-16 w-full" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <path d="M12 74 A48 48 0 0 1 108 74" fill="none" stroke="#FCE2A6" strokeWidth="7" opacity="0.9" />
          <path d="M26 74 A34 34 0 0 1 94 74" fill="none" stroke="#F49DB8" strokeWidth="6" opacity="0.9" />
          <path d="M40 74 A20 20 0 0 1 80 74" fill="none" stroke="#FFF4EA" strokeWidth="5" opacity="0.9" />
        </svg>
        <div className="relative z-10 h-1 w-full overflow-hidden rounded-full bg-black/20">
          <div className="h-full bg-[#FCE2A6]" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }

  // Pattern 3: Botanical forest sage with minimal leaf arch
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#3B6652] p-3 text-left text-white">
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-2 -right-2 h-24 w-24 opacity-25" aria-hidden="true">
        <path d="M15 85 C15 35 65 15 88 15 C88 55 62 85 15 85 Z" fill="#D5EBDC" />
        <path d="M15 85 L88 15" stroke="#3B6652" strokeWidth="3" />
      </svg>
      <div className="relative z-10">
        <p className={`font-display font-semibold line-clamp-3 ${titleClass}`}>{book.title}</p>
        <p className={`mt-1 opacity-80 truncate ${authorClass}`}>{book.author}</p>
      </div>
      <div className="relative z-10 h-1 w-full overflow-hidden rounded-full bg-black/20">
        <div className="h-full bg-[#CFE8D8]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
