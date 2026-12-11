import type { MemorialDate, MemorialInput } from '@memorial-garden/shared';

export type MemorialStatus = 'draft' | 'published' | 'hidden' | 'removed';

export const COMPANIONS = ['cat_calico', 'bird_sparrow', 'dog_corgi', 'none'] as const;
export type Companion = (typeof COMPANIONS)[number];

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
  update(id: string, input: MemorialInput): Promise<Memorial>;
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
  setCompanion(memorialId: string, companion: Companion): Promise<Memorial>;
}

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;

export function searchQuery(raw: string): string | null {
  const query = raw.trim().replace(/\s+/g, ' ');
  return query.length >= SEARCH_MIN_LENGTH && query.length <= SEARCH_MAX_LENGTH ? query : null;
}
