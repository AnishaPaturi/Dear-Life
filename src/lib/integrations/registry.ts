import {
  IntegrationConnection,
  IntegrationProviderDef,
  IntegrationProviderId,
  PermissionDefinition,
  PermissionMap,
} from './types';

export const BOOKLYNN_PERMISSIONS: PermissionDefinition[] = [
  {
    key: 'reading_time',
    label: 'Reading time',
    description: 'Import active reading duration from reading sessions.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'pages_read',
    label: 'Pages read',
    description: 'Import measurable page counts (never guessed from audio).',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'reading_progress',
    label: 'Reading progress',
    description: 'Update progress percentages for currently reading books.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'audiobook_listening_time',
    label: 'Audiobook listening time',
    description: 'Import actual audiobook playback minutes separately from pages.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'completed_books',
    label: 'Completed books',
    description: 'Record finished books and completion dates.',
    group: 'library',
    defaultEnabled: true,
  },
  {
    key: 'bookshelf_metadata',
    label: 'Bookshelf metadata',
    description: 'Sync title, author, ISBN, format, and authorized cover URLs (never files).',
    group: 'library',
    defaultEnabled: true,
  },
  {
    key: 'reading_habits',
    label: 'Reading habits',
    description: 'Auto-complete linked Dear, Life habits when targets are met.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'reading_goals',
    label: 'Reading goals',
    description: 'Feed verified reading and listening totals into linked goals.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'reading_streaks',
    label: 'Reading streaks',
    description: 'Display your current Booklynn reading streak.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'achievements',
    label: 'Achievements',
    description: 'Unlock Dear, Life reading milestones from verified progress.',
    group: 'activity',
    defaultEnabled: true,
  },
  {
    key: 'calendar_activity',
    label: 'Calendar activity layer',
    description: 'Show imported reading and listening sessions on your timeline.',
    group: 'activity',
    defaultEnabled: false,
  },
  {
    key: 'book_reviews',
    label: 'Book reviews',
    description: 'Optionally copy your Booklynn book reviews into your journal.',
    group: 'journal',
    defaultEnabled: false,
    sensitive: true,
  },
  {
    key: 'highlights',
    label: 'Highlights',
    description: 'Optionally import selected passages you explicitly share.',
    group: 'journal',
    defaultEnabled: false,
    sensitive: true,
  },
  {
    key: 'annotations',
    label: 'Annotations',
    description: 'Optionally import selected notes and page references.',
    group: 'journal',
    defaultEnabled: false,
    sensitive: true,
  },
  {
    key: 'voice_notes',
    label: 'Voice notes metadata & transcripts',
    description: 'Optionally import transcripts or metadata (never raw audio recordings).',
    group: 'journal',
    defaultEnabled: false,
    sensitive: true,
  },
];

export const PERMISSION_DEFINITIONS_BY_KEY: Record<string, PermissionDefinition> =
  Object.fromEntries(BOOKLYNN_PERMISSIONS.map((p) => [p.key, p]));

export function createDefaultPermissions(): PermissionMap {
  return BOOKLYNN_PERMISSIONS.reduce((acc, def) => {
    acc[def.key] = def.defaultEnabled;
    return acc;
  }, {} as PermissionMap);
}

/** Extensible registry of first-party Dear, Life companion applications. */
export const INTEGRATION_PROVIDERS: IntegrationProviderDef[] = [
  {
    id: 'booklynn',
    name: 'Booklynn',
    tagline: 'Reading & audiobooks',
    description:
      'Automatically bring reading sessions, audiobook listening time, bookshelf progress, goals, and optional reviews or highlights into Dear, Life.',
    category: 'reading',
    availability: 'integration_pending',
    schemaVersion: '1.0',
    accentColor: '#A62435',
    pastelBg: '#F9ECEB',
    deepLinkScheme: 'booklynn://',
    permissionKeys: BOOKLYNN_PERMISSIONS.map((p) => p.key),
  },
  {
    id: 'kitty_bites',
    name: 'Nourishment',
    tagline: 'Your nourishment, meals and rituals',
    description:
      'First-party nourishment tracking for food logs, hydration, fasting, recipes, groceries and mindful meal check-ins.',
    category: 'nutrition',
    availability: 'active',
    schemaVersion: '1.0',
    accentColor: '#D96B43',
    pastelBg: '#FCEBE3',
    permissionKeys: [],
  },
];

export function getProviderDefinition(id: IntegrationProviderId): IntegrationProviderDef | undefined {
  return INTEGRATION_PROVIDERS.find((p) => p.id === id);
}

export function createInitialConnection(providerId: IntegrationProviderId): IntegrationConnection {
  const def = getProviderDefinition(providerId);
  return {
    id: `local_${providerId}`,
    providerId,
    externalAccountId: null,
    externalAccountLabel: null,
    status: def?.availability === 'integration_pending' ? 'integration_pending' : 'not_connected',
    lastSyncedAt: null,
    lastEventAt: null,
    lastErrorCode: null,
    lastErrorMessage: null,
    connectedAt: null,
    disconnectedAt: null,
    permissions: createDefaultPermissions(),
    calendarLayerEnabled: false,
    includeAudiobooksInBookGoals: false,
  };
}

export function createInitialIntegrationState() {
  return {
    connections: {
      booklynn: createInitialConnection('booklynn'),
    } as Record<string, IntegrationConnection>,
    syncLogs: [],
    processedEventIds: [],
    externalActivities: {},
    readingStreakDays: 0,
    lastUpdatedAt: null,
  };
}
