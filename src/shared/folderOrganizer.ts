import { z } from 'zod';
import {
  PlaylistFolder,
  PlaylistFolderSchema,
  SpotifyPlaylistSummary,
} from './types';

interface SmartFolderRule {
  id: string;
  name: string;
  keywords: RegExp;
}

const SMART_FOLDER_RULES: SmartFolderRule[] = [
  {
    id: 'smart-sleep',
    name: 'Sleep & Cozy',
    keywords: /\b(sleep|sleepish|bedtime|night|academia|lullaby|calm|chill|study|cozy|ambient|rain|soft|dream|quiet)\b/i,
  },
  {
    id: 'smart-sad',
    name: 'Sad & Emotional',
    keywords: /\b(sad|cry|crying|heartbreak|lonely|depress|melancholy|tears|broken|miss|grief|letting go|hurt|too much|dysphoria|emo)\b/i,
  },
  {
    id: 'smart-workout',
    name: 'Workout & Energy',
    keywords: /\b(workout|working out|gym|run|running|cardio|pump|lift|training|fitness|beast|adrenaline)\b/i,
  },
  {
    id: 'smart-hype',
    name: 'Hype & Dance',
    keywords: /\b(hype|dance|party|club|vibe|pop|summer|upbeat|happy|feel good|banger|throwback|hits|fun)\b/i,
  },
  {
    id: 'smart-angry',
    name: 'Angry & Rock',
    keywords: /\b(angry|rage|mad|rock|metal|punk|grunge|scream|alt|rebellion|fury|chaos|revenge)\b/i,
  },
  {
    id: 'smart-mixes',
    name: 'Spotify Mixes',
    keywords: /\b(daily mix|discover weekly|release radar|daylist|on repeat|repeat rewind|time capsule|blend|radio)\b/i,
  },
];

/**
 * Pure, on-device helper that inspects a user's playlists and proposes tidy
 * collapsible folders by mood/category without modifying anything until confirmed.
 */
export function suggestSmartFolders(playlists: SpotifyPlaylistSummary[]): PlaylistFolder[] {
  const buckets = new Map<string, { name: string; ids: string[] }>();
  const unmatchedIds: string[] = [];

  for (const pl of playlists) {
    const haystack = `${pl.name} ${pl.description || ''}`;
    let matchedRule: SmartFolderRule | undefined;

    if (pl.ownerId === 'spotify') {
      matchedRule = SMART_FOLDER_RULES.find((r) => r.id === 'smart-mixes');
    }
    if (!matchedRule) {
      matchedRule = SMART_FOLDER_RULES.find((r) => r.keywords.test(haystack));
    }

    if (matchedRule) {
      const existing = buckets.get(matchedRule.id) ?? { name: matchedRule.name, ids: [] };
      if (!existing.ids.includes(pl.id)) existing.ids.push(pl.id);
      buckets.set(matchedRule.id, existing);
    } else {
      unmatchedIds.push(pl.id);
    }
  }

  const folders: PlaylistFolder[] = [];
  for (const rule of SMART_FOLDER_RULES) {
    const bucket = buckets.get(rule.id);
    if (bucket && bucket.ids.length > 0) {
      folders.push({
        id: `${rule.id}-${Date.now().toString(36)}`,
        name: bucket.name,
        playlistIds: bucket.ids,
        collapsed: true,
      });
    }
  }

  if (unmatchedIds.length > 0) {
    folders.push({
      id: `smart-misc-${Date.now().toString(36)}`,
      name: 'Misc & Favorites',
      playlistIds: unmatchedIds,
      collapsed: true,
    });
  }

  return folders;
}

const ExportedFoldersSchema = z.object({
  app: z.literal('cupid-player').optional(),
  version: z.number().optional(),
  folders: z.array(PlaylistFolderSchema),
});

export function serializeFoldersToJson(folders: PlaylistFolder[]): string {
  return JSON.stringify(
    {
      app: 'cupid-player',
      version: 1,
      exportedAt: new Date().toISOString(),
      folders,
    },
    null,
    2
  );
}

export function parseImportedFoldersJson(raw: string): PlaylistFolder[] {
  const parsed = JSON.parse(raw);
  const directArray = z.array(PlaylistFolderSchema).safeParse(parsed);
  if (directArray.success) return directArray.data;

  const wrapped = ExportedFoldersSchema.safeParse(parsed);
  if (wrapped.success) return wrapped.data.folders;

  throw new Error('Invalid Cupid Player folders JSON format.');
}
