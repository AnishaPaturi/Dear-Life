import { isSafeBooklynnDeepLink } from './validators';
import { ReadingFormat } from './types';

export const BOOKLYNN_PROVIDER_ID = 'booklynn' as const;
export const BOOKLYNN_SCHEMA_VERSION = '1.0' as const;

export const BOOKLYNN_FORMAT_LABELS: Record<ReadingFormat, string> = {
  print: 'Print book',
  ebook: 'E-book',
  epub: 'EPUB',
  pdf: 'PDF',
  audiobook: 'Audiobook',
  mixed: 'Print & audio',
  unknown: 'Book',
};

/**
 * Builds the documented Booklynn deep-link URL for opening a book directly in Booklynn.
 * Never returns unsafe schemes.
 */
export function buildBooklynnDeepLink(externalBookId?: string, overrideUrl?: string): string | null {
  if (overrideUrl && isSafeBooklynnDeepLink(overrideUrl)) {
    return overrideUrl.trim();
  }
  if (!externalBookId || !externalBookId.trim()) {
    return 'booklynn://library';
  }
  return `booklynn://book/${encodeURIComponent(externalBookId.trim())}`;
}
