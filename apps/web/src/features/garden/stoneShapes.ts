import {
  STONE_CARVINGS,
  STONE_SHAPE_IDS,
  type StoneCarving,
  type StoneShape,
} from '@/core/memorial';
import { HEADSTONE } from './headstone';

export { STONE_CARVINGS };
export type { StoneCarving, StoneShape };

export type NameBox = {
  maxWidth: number;
  maxSize: number;
  minSize: number;
  comfortableSize: number;
  maxLines: number;
};

export type StoneShapeSpec = {
  face: string;
  groove: string | null;
  crown: string;
  foot: string;
  nameCenter: number;
  nameBox: NameBox;
  emblem: { x: number; y: number; scale: number } | null;
  top: number;
  dateSize?: number;
};

const NAME = HEADSTONE.nameBox;

export const STONE_SHAPES: Record<StoneShape, StoneShapeSpec> = {
  arch: {
    face: HEADSTONE.face,
    groove: HEADSTONE.groove,
    crown: HEADSTONE.crown,
    foot: HEADSTONE.foot,
    nameCenter: HEADSTONE.nameCenter,
    nameBox: NAME,
    emblem: { x: 400, y: 222, scale: 1 },
    top: 188,
  },
  slab: {
    face: 'M332 392 L332 210 Q332 188 354 188 L446 188 Q468 188 468 210 L468 392Z',
    groove: 'M343 389 L343 212 Q343 199 356 199 L444 199 Q457 199 457 212 L457 389',
    crown: 'M332 300 L332 210 Q332 188 354 188 L446 188 Q468 188 468 210 L468 286',
    foot: HEADSTONE.foot,
    nameCenter: 286,
    nameBox: NAME,
    emblem: { x: 400, y: 222, scale: 1 },
    top: 188,
  },
  tablet: {
    face: 'M332 392 L332 206 L350 188 L450 188 L468 206 L468 392Z',
    groove: 'M343 389 L343 210 L355 199 L445 199 L457 210 L457 389',
    crown: 'M332 300 L332 206 L350 188 L450 188 L468 206 L468 286',
    foot: HEADSTONE.foot,
    nameCenter: 286,
    nameBox: NAME,
    emblem: { x: 400, y: 222, scale: 1 },
    top: 188,
  },
  serpentine: {
    face: 'M332 392 L332 226 Q332 212 346 212 Q362 212 372 202 Q384 188 400 188 Q416 188 428 202 Q438 212 454 212 Q468 212 468 226 L468 392Z',
    groove:
      'M343 389 L343 230 Q343 223 351 223 Q367 223 378 212 Q388 199 400 199 Q412 199 422 212 Q433 223 449 223 Q457 223 457 230 L457 389',
    crown:
      'M332 300 L332 226 Q332 212 346 212 Q362 212 372 202 Q384 188 400 188 Q416 188 428 202 Q438 212 454 212 Q468 212 468 226 L468 286',
    foot: HEADSTONE.foot,
    nameCenter: 292,
    nameBox: NAME,
    emblem: { x: 400, y: 232, scale: 0.9 },
    top: 188,
  },
  gothic: {
    face: 'M332 392 L332 282 Q332.0 260.6 340.4 240.8 Q348.9 221.1 364.4 206.3 Q379.9 191.5 400.0 184.0 Q420.1 191.5 435.6 206.3 Q451.1 221.1 459.6 240.8 Q468.0 260.6 468.0 282.0 L468 392Z',
    groove:
      'M343 389 L343 284 Q343.0 265.3 350.0 247.9 Q357.0 230.6 370.0 217.1 Q382.9 203.6 400.0 196.0 Q417.1 203.6 430.0 217.1 Q443.0 230.6 450.0 247.9 Q457.0 265.3 457.0 284.0 L457 389',
    crown:
      'M332 310 L332 282 Q332.0 260.6 340.4 240.8 Q348.9 221.1 364.4 206.3 Q379.9 191.5 400.0 184.0 Q420.1 191.5 435.6 206.3 Q451.1 221.1 459.6 240.8 Q468.0 260.6 468.0 282.0 L468 296',
    foot: HEADSTONE.foot,
    nameCenter: 296,
    nameBox: NAME,
    emblem: { x: 400, y: 236, scale: 0.9 },
    top: 184,
  },
  cross: {
    face: 'M332 392 L332 300 L380 300 L380 254 L346 254 L346 228 L380 228 L380 188 L420 188 L420 228 L454 228 L454 254 L420 254 L420 300 L468 300 L468 392Z',
    groove: 'M343 389 L343 311 L457 311 L457 389 Z',
    crown:
      'M332 330 L332 300 L380 300 L380 254 L346 254 L346 228 L380 228 L380 188 L420 188 L420 228 L454 228 L454 254 L420 254 L420 300 L468 300 L468 330',
    foot: HEADSTONE.foot,
    nameCenter: 336,
    nameBox: { maxWidth: 100, maxSize: 14, minSize: 9, comfortableSize: 12, maxLines: 2 },
    emblem: null,
    top: 188,
  },
  celtic: {
    face: 'M332 392 L332 300 L390 300 L390 248 L352 248 L352 224 L390 224 L390 186 L410 186 L410 224 L448 224 L448 248 L410 248 L410 300 L468 300 L468 392Z M410.0 203.5 A34 34 0 0 1 431.8 224.0 L424.2 224.0 A27 27 0 0 0 410.0 210.9Z M410.0 268.5 A34 34 0 0 0 431.8 248.0 L424.2 248.0 A27 27 0 0 1 410.0 261.1Z M390.0 268.5 A34 34 0 0 1 368.2 248.0 L375.8 248.0 A27 27 0 0 0 390.0 261.1Z M390.0 203.5 A34 34 0 0 0 368.2 224.0 L375.8 224.0 A27 27 0 0 1 390.0 210.9Z',
    groove: 'M343 389 L343 311 L457 311 L457 389 Z',
    crown:
      'M332 330 L332 300 L390 300 L390 248 L352 248 L352 224 L390 224 L390 186 L410 186 L410 224 L448 224 L448 248 L410 248 L410 300 L468 300 L468 330',
    foot: HEADSTONE.foot,
    nameCenter: 336,
    nameBox: { maxWidth: 100, maxSize: 14, minSize: 9, comfortableSize: 12, maxLines: 2 },
    emblem: null,
    top: 186,
  },
  pillar: {
    face: 'M330 392 L330 364 L342 364 L342 340 L354 340 L354 192 L400 182 L446 192 L446 340 L458 340 L458 364 L470 364 L470 392Z',
    groove: 'M363 330 L363 201 L437 201 L437 330 Z',
    crown: 'M354 260 L354 192 L400 182 L446 192 L446 250',
    foot: 'M329 391 L471 391',
    nameCenter: 270,
    nameBox: { maxWidth: 66, maxSize: 14, minSize: 9, comfortableSize: 12, maxLines: 4 },
    emblem: { x: 400, y: 224, scale: 0.75 },
    dateSize: 8.5,
    top: 185,
  },
  stele: {
    face: 'M342 392 L342 218 L458 218 L458 392Z M330 220 Q336 208 348 206 Q372 196 400 192 Q428 196 452 206 Q464 208 470 220 Q466 223 458 222 L342 222 Q334 223 330 220Z',
    groove: 'M353 389 L353 232 L447 232 L447 389',
    crown: 'M330 220 Q336 208 348 206 Q372 196 400 192 Q428 196 452 206 Q464 208 470 220',
    foot: HEADSTONE.foot,
    nameCenter: 296,
    nameBox: { maxWidth: 84, maxSize: 16, minSize: 10, comfortableSize: 13, maxLines: 3 },
    emblem: { x: 400, y: 254, scale: 0.85 },
    top: 194,
  },
};

export const STONE_SHAPE_LIST: readonly StoneShape[] = STONE_SHAPE_IDS;

export function hasCarving(shape: StoneShape): boolean {
  return STONE_SHAPES[shape].emblem !== null;
}
