import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env?.VITE_SUPABASE_URL as string | undefined;
const rawKey = (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env?.VITE_SUPABASE_ANON_KEY) as string | undefined;

const isPlaceholder = (val?: string) =>
  !val ||
  val.includes('YOUR_PROJECT_REF') ||
  val.includes('YOUR_PUBLISHABLE_KEY') ||
  val.includes('YOUR_SUPABASE_');

export const supabaseUrl = !isPlaceholder(rawUrl) ? rawUrl!.trim() : '';
export const supabaseKey = !isPlaceholder(rawKey) ? rawKey!.trim() : '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseKey &&
    /^https:\/\//i.test(supabaseUrl) &&
    supabaseUrl.includes('.supabase.'),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'dear-life-auth:' + new URL(supabaseUrl).hostname,
      },
    })
  : null;

export const MEDIA_BUCKET = 'dear-life-media';
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/** Validates and uploads a user-owned image to the private dear-life-media bucket. */
export async function uploadPrivateMedia(
  userId: string,
  file: Blob,
  purpose: 'vision-board' | 'book-cover' | 'avatar',
): Promise<{ path: string; signedUrl: string } | null> {
  if (!supabase) return null;
  if (!userId || !ALLOWED_MIME.has(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are permitted.');
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Images must be smaller than 5 MB.');
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${userId}/${purpose}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(objectPath, file, {
      contentType: file.type,
      upsert: false,
      cacheControl: '3600',
    });

  if (uploadError) throw uploadError;

  // Record metadata row (best effort if additive migration hasn't run yet)
  await supabase
    .from('user_media')
    .insert({
      user_id: userId,
      bucket: MEDIA_BUCKET,
      object_path: objectPath,
      purpose,
      content_type: file.type,
      byte_size: file.size,
    })
    .then(() => undefined, () => undefined);

  const { data: signed, error: signErr } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(objectPath, 60 * 60 * 24 * 7);

  if (signErr || !signed?.signedUrl) {
    throw signErr ?? new Error('Unable to generate signed image URL');
  }

  return { path: objectPath, signedUrl: signed.signedUrl };
}

/** Validates image URLs before rendering to block dangerous URI schemes. */
export function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('data:image/jpeg;base64,')) return true;
  if (url.startsWith('data:image/png;base64,')) return true;
  if (url.startsWith('data:image/webp;base64,')) return true;
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://dear-life-five.vercel.app';
    const parsed = new URL(url, base);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getAuthRedirectUrl(path = '/'): string {
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
