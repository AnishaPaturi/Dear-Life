import { isSafeImageUrl } from '../supabase';

export interface BookSearchResult {
  key: string;
  title: string;
  author: string;
  totalPages: number;
  isbn?: string;
  coverUrl?: string;
  year?: number;
}

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  number_of_pages_median?: number;
  isbn?: string[];
  cover_i?: number;
  first_publish_year?: number;
}

/**
 * Fetches real book metadata directly inside Dear, Life using Open Library's
 * free public search API (no API key required). Validates cover URLs strictly.
 */
export async function searchOpenLibraryBooks(
  query: string,
  signal?: AbortSignal,
): Promise<{ results: BookSearchResult[]; error?: string }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { results: [] };
  }

  try {
    const url =
      `https://openlibrary.org/search.json?q=${encodeURIComponent(trimmed)}` +
      '&limit=6&fields=key,title,author_name,number_of_pages_median,isbn,cover_i,first_publish_year';
    const res = await fetch(url, { signal });
    if (!res.ok) {
      return { results: [], error: 'Book search is temporarily unavailable. You can still add details manually.' };
    }
    const json = (await res.json()) as { docs?: OpenLibraryDoc[] };
    const docs = Array.isArray(json.docs) ? json.docs : [];

    const results: BookSearchResult[] = docs
      .filter((doc) => typeof doc.title === 'string' && doc.title.trim().length > 0)
      .slice(0, 6)
      .map((doc, idx) => {
        const coverCandidate =
          typeof doc.cover_i === 'number' && Number.isFinite(doc.cover_i)
            ? `https://covers.openlibrary.org/b/id/${Math.floor(doc.cover_i)}-M.jpg`
            : undefined;
        const safeCover = coverCandidate && isSafeImageUrl(coverCandidate) ? coverCandidate : undefined;
        const pages =
          typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0
            ? Math.min(3000, Math.round(doc.number_of_pages_median))
            : 250;
        const isbn = Array.isArray(doc.isbn) && typeof doc.isbn[0] === 'string' ? doc.isbn[0] : undefined;

        return {
          key: doc.key || `ol_${idx}_${doc.title}`,
          title: doc.title!.trim(),
          author: Array.isArray(doc.author_name) && doc.author_name[0] ? doc.author_name[0].trim() : 'Unknown author',
          totalPages: pages,
          isbn,
          coverUrl: safeCover,
          year: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : undefined,
        };
      });

    return { results };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { results: [] };
    }
    return {
      results: [],
      error: 'Could not reach Open Library right now. Check your connection or add the book manually.',
    };
  }
}
