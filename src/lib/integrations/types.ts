// Extensible Dear, Life Connected Apps & Integration Framework Types

export type IntegrationProviderId = 'booklynn' | 'kitty_bites' | (string & {});

export type ProviderAvailability = 'active' | 'integration_pending' | 'planned' | 'deprecated';

export type ConnectionStatus = 'not_connected' | 'integration_pending' | 'pending' | 'connected' | 'error' | 'disconnected' | 'revoked';

export type IntegrationPermissionKey =
  | 'reading_time'
  | 'pages_read'
  | 'reading_progress'
  | 'audiobook_listening_time'
  | 'completed_books'
  | 'bookshelf_metadata'
  | 'reading_habits'
  | 'reading_goals'
  | 'reading_streaks'
  | 'achievements'
  | 'calendar_activity'
  | 'book_reviews'
  | 'highlights'
  | 'annotations'
  | 'voice_notes';

export type PermissionMap = Record<IntegrationPermissionKey, boolean>;

export interface PermissionDefinition {
  key: IntegrationPermissionKey;
  label: string;
  description: string;
  group: 'activity' | 'library' | 'journal';
  defaultEnabled: boolean;
  sensitive?: boolean;
}

export interface IntegrationProviderDef {
  id: IntegrationProviderId;
  name: string;
  tagline: string;
  description: string;
  category: 'reading' | 'nutrition' | 'wellness' | 'personal';
  availability: ProviderAvailability;
  schemaVersion: string;
  accentColor: string;
  pastelBg: string;
  deepLinkScheme?: string;
  webFallbackUrl?: string;
  permissionKeys: IntegrationPermissionKey[];
}

export interface IntegrationConnection {
  id: string;
  providerId: IntegrationProviderId;
  externalAccountId: string | null;
  externalAccountLabel: string | null;
  status: ConnectionStatus;
  lastSyncedAt: string | null;
  lastEventAt: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  connectedAt: string | null;
  disconnectedAt: string | null;
  permissions: PermissionMap;
  calendarLayerEnabled: boolean;
  includeAudiobooksInBookGoals: boolean;
  keepImportedOnDisconnect?: boolean;
}

export interface IntegrationSyncLog {
  id: string;
  providerId: IntegrationProviderId;
  action:
    | 'link_started'
    | 'link_completed'
    | 'link_failed'
    | 'sync_requested'
    | 'event_processed'
    | 'batch_imported'
    | 'permission_updated'
    | 'error'
    | 'retry'
    | 'disconnected'
    | 'revoked'
    | 'data_removed';
  status: 'ok' | 'pending' | 'warning' | 'error';
  summary: string;
  eventsProcessed?: number;
  eventsSkipped?: number;
  eventsFailed?: number;
  createdAt: string;
}

export type BooklynnEventType =
  // Reading
  | 'reading.session.completed'
  | 'reading.session.updated'
  | 'reading.session.deleted'
  | 'reading.progress.updated'
  | 'reading.book.started'
  | 'reading.book.completed'
  | 'reading.book.updated'
  | 'reading.book.removed'
  // Audiobooks
  | 'audiobook.session.completed'
  | 'audiobook.session.updated'
  | 'audiobook.session.deleted'
  | 'audiobook.progress.updated'
  | 'audiobook.completed'
  // Additional reading activity
  | 'reading.goal.updated'
  | 'reading.streak.updated'
  | 'reading.milestone.completed'
  | 'reading.review.created'
  | 'reading.review.updated'
  | 'reading.review.deleted'
  | 'reading.highlight.created'
  | 'reading.highlight.updated'
  | 'reading.highlight.deleted'
  | 'reading.annotation.created'
  | 'reading.annotation.updated'
  | 'reading.annotation.deleted'
  | 'reading.voice_note.created'
  | 'reading.voice_note.deleted';

export type ReadingFormat = 'print' | 'ebook' | 'epub' | 'pdf' | 'audiobook' | 'mixed' | 'unknown';

export interface BooklynnEventPayload {
  bookId?: string;
  title?: string;
  author?: string;
  isbn?: string;
  coverImageUrl?: string;
  deepLinkUrl?: string;
  format?: ReadingFormat;
  startedAt?: string;
  endedAt?: string;
  /** Reading sessions only — active reading duration in seconds. */
  activeDurationSeconds?: number;
  /** Reading sessions only — pages read when measurable (never set from audiobook duration). */
  pagesRead?: number;
  currentPage?: number;
  totalPages?: number;
  /** Audiobook sessions only — actual playback listening duration in seconds. */
  listeningDurationSeconds?: number;
  playbackProgressPct?: number;
  progressPct?: number;
  chapterRef?: string;
  chaptersCompleted?: number;
  pageRef?: string;
  completed?: boolean;
  rating?: number;
  streakDays?: number;
  goalTarget?: number;
  goalCurrent?: number;
  milestoneTitle?: string;
  /** Optional user-consented journal content (disabled by default). */
  textContent?: string;
  transcript?: string;
  /** Optional local date override helper for tests; otherwise derived from endedAt/occurredAt. */
  timezoneOffsetMinutes?: number;
}

export interface IntegrationEventEnvelope<TPayload = BooklynnEventPayload> {
  schemaVersion: '1.0';
  eventId: string;
  eventType: BooklynnEventType | string;
  providerId: IntegrationProviderId;
  externalAccountId: string;
  externalRecordId: string;
  occurredAt: string;
  recordVersion: number;
  payload: TPayload;
}

export interface StoredExternalActivity {
  externalRecordId: string;
  providerId: IntegrationProviderId;
  externalBookId?: string;
  eventType: string;
  sourceEventId: string;
  recordVersion: number;
  occurredAt: string;
  dateKey: string; // Local YYYY-MM-DD derived from endedAt/occurredAt
  startedAt?: string;
  endedAt?: string;
  activeDurationSeconds: number;
  listeningDurationSeconds: number;
  pagesRead: number;
  chaptersCompleted: number;
  progressPct?: number;
  chapterRef?: string;
  pageRef?: string;
  bookTitle?: string;
  bookAuthor?: string;
  format?: ReadingFormat;
  completed: boolean;
  isDeleted: boolean;
  payload: BooklynnEventPayload;
}

export type ReadingHabitConditionType =
  | 'minutes'
  | 'pages'
  | 'sessions'
  | 'audiobook_minutes'
  | 'books'
  | 'chapters';

export interface HabitIntegrationRule {
  providerId: IntegrationProviderId;
  enabled: boolean;
  condition: ReadingHabitConditionType;
  threshold: number;
}

export interface HabitCompletionSourceMeta {
  source: 'manual' | 'integration';
  providerId?: IntegrationProviderId;
  autoCompletedAt?: string;
  matchedValue?: number;
}

export interface IntegrationLinkStartResult {
  providerId: IntegrationProviderId;
  authorizationCode: string;
  state: string;
  expiresAt: string;
  deepLinkUrl: string | null;
  availability: ProviderAvailability;
}

export interface IntegrationStateSnapshot {
  connections: Record<string, IntegrationConnection>;
  syncLogs: IntegrationSyncLog[];
  processedEventIds: string[];
  externalActivities: Record<string, StoredExternalActivity>; // key: `${providerId}:${externalRecordId}`
  readingStreakDays: number;
  lastUpdatedAt: string | null;
}
