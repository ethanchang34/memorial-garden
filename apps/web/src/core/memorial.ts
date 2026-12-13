import type { MemorialDate, MemorialInput } from '@memorial-garden/shared';

export type MemorialStatus = 'draft' | 'published' | 'hidden' | 'removed';

export const COMPANION_ANIMALS = {
  cat: ['cat_calico', 'cat_tabby', 'cat_ginger', 'cat_black', 'cat_tuxedo', 'cat_grey'],
  bird: ['bird_sparrow', 'bird_robin', 'bird_bluebird'],
  dog: [
    'dog_corgi',
    'dog_corgi_tricolor',
    'dog_golden',
    'dog_lab_yellow',
    'dog_lab_black',
    'dog_lab_chocolate',
    'dog_shepherd',
    'dog_beagle',
    'dog_dachshund',
    'dog_pug',
    'dog_husky',
    'dog_collie',
    'dog_mixed',
  ],
  rabbit: ['rabbit_brown', 'rabbit_white', 'rabbit_grey', 'rabbit_black', 'rabbit_dutch'],
  none: ['none'],
} as const;

export type CompanionAnimal = keyof typeof COMPANION_ANIMALS;
export type Companion = (typeof COMPANION_ANIMALS)[CompanionAnimal][number];

export const COMPANIONS: readonly Companion[] = Object.values(COMPANION_ANIMALS).flat();

const FALLBACK_BY_PREFIX: Record<string, Companion> = {
  cat: 'cat_calico',
  bird: 'bird_sparrow',
  dog: 'dog_mixed',
  rabbit: 'rabbit_brown',
};

export function knownCompanion(value: string): Companion {
  if ((COMPANIONS as readonly string[]).includes(value)) return value as Companion;
  return FALLBACK_BY_PREFIX[value.split('_')[0] ?? ''] ?? 'none';
}

export function companionAnimal(companion: Companion): CompanionAnimal {
  const found = (Object.keys(COMPANION_ANIMALS) as CompanionAnimal[]).find((animal) =>
    (COMPANION_ANIMALS[animal] as readonly Companion[]).includes(companion),
  );
  return found ?? 'none';
}

export type Memorial = {
  id: string;
  slug: string;
  ownerId: string | null;
  fullName: string;
  born: MemorialDate | null;
  died: MemorialDate;
  epitaph: string | null;
  lifeStory: string | null;
  status: MemorialStatus;
  stonePhotoId: string | null;
  companion: Companion;
};

export type MemorialErrorCode = 'draft_limit' | 'sharing_closed' | 'not_a_draft' | 'unknown';

export class MemorialError extends Error {
  constructor(readonly code: MemorialErrorCode) {
    super(code);
  }
}

export interface MemorialRepository {
  create(ownerId: string, input: MemorialInput): Promise<Memorial>;
  update(id: string, input: MemorialInput, companion?: Companion): Promise<Memorial>;
  updateLifeStory(id: string, story: string | null): Promise<Memorial>;
  getBySlug(slug: string): Promise<Memorial | null>;
  listMine(ownerId: string): Promise<Memorial[]>;
  publish(id: string): Promise<string>;
  deleteDraft(id: string): Promise<void>;
  search(query: string): Promise<Memorial[]>;
  listNeedingLove(limit: number): Promise<Memorial[]>;
  listFavorites(): Promise<Memorial[]>;
  isFavorite(memorialId: string): Promise<boolean>;
  setFavorite(userId: string, memorialId: string, favorite: boolean): Promise<void>;
  setStonePhoto(memorialId: string, photoId: string | null): Promise<void>;
}

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;

export function searchQuery(raw: string): string | null {
  const query = raw.trim().replace(/\s+/g, ' ');
  return query.length >= SEARCH_MIN_LENGTH && query.length <= SEARCH_MAX_LENGTH ? query : null;
}
