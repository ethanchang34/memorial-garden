import type { FlowerType } from '@/core/flowers';
import { mixHex, type Phase } from '@/core/timeOfDay';

export type GardenPalette = {
  skyTop: string;
  skyBottom: string;
  sun: string;
  sunGlow: number;
  farHill: string;
  haze: string;
  hedge: string;
  hedgeShade: string;
  ground: string;
  groundShade: string;
  path: string;
  stone: string;
  stoneShade: string;
  engraving: string;
  leaf: string;
  leafLight: string;
  leafShade: string;
  leafVein: string;
  twig: string;
  wood: string;
  candleGlow: number;
  fireflyMin: number;
  fireflyMax: number;
  fireflyGlow: number;
  firefly: string;
  fireflyHalo: string;
  shadow: string;
  candleLight: string;
  wick: string;
  flameHeart: string;
  flameCore: string;
  flameMid: string;
  flameEdge: string;
  flameTip: string;
  moss: string;
  mossLight: string;
  mossShade: string;
  lichen: string;
  grime: string;
  clay: string;
  clayShade: string;
  wax: string;
  waxShade: string;
  dusk: number;
};

const shared = {
  clay: '#c46b42',
  clayShade: '#8e4429',
  wax: '#f4e6cd',
  waxShade: '#d8c2a0',
  firefly: '#fff1bf',
  fireflyHalo: '#ffe08a',
  shadow: '#2f2e2b',
  candleLight: '#ffd88a',
  wick: '#3d2a1c',
  flameHeart: '#fffef6',
  flameCore: '#fffbe8',
  flameMid: '#ffe08a',
  flameEdge: '#f6a64a',
  flameTip: '#e2763a',
  moss: '#6f8a4a',
  mossLight: '#9aae68',
  mossShade: '#4d6236',
  lichen: '#cfc99a',
  grime: '#5b5145',
};

export const ORCHARD: Record<Phase, GardenPalette> = {
  morning: {
    ...shared,
    dusk: 0,
    skyTop: '#e9d3b8',
    skyBottom: '#f6ead5',
    sun: '#fff0cf',
    sunGlow: 0.45,
    farHill: '#c4b48e',
    haze: '#f3e6cf',
    hedge: '#8f9258',
    hedgeShade: '#767a48',
    ground: '#b9a56a',
    groundShade: '#9c8a55',
    path: '#ead2a6',
    stone: '#dfd2bc',
    stoneShade: '#b6a58a',
    engraving: '#5e4e3e',
    leaf: '#a8703a',
    leafLight: '#d39a4c',
    leafShade: '#7d4f2a',
    leafVein: '#f0d3a0',
    twig: '#5e3f27',
    wood: '#745038',
    candleGlow: 0.15,
    fireflyMin: 0,
    fireflyMax: 0,
    fireflyGlow: 0,
  },
  day: {
    ...shared,
    dusk: 0,
    skyTop: '#e2cfa6',
    skyBottom: '#f5ecd6',
    sun: '#fff6dc',
    sunGlow: 0.35,
    farHill: '#bfb58a',
    haze: '#f3ebd6',
    hedge: '#919858',
    hedgeShade: '#777e47',
    ground: '#bba96a',
    groundShade: '#9e8d56',
    path: '#eed7aa',
    stone: '#e2d6c1',
    stoneShade: '#b9a98e',
    engraving: '#5e4e3e',
    leaf: '#ad763d',
    leafLight: '#d9a352',
    leafShade: '#82532c',
    leafVein: '#f3d9a8',
    twig: '#5e3f27',
    wood: '#745038',
    candleGlow: 0.1,
    fireflyMin: 0,
    fireflyMax: 0,
    fireflyGlow: 0,
  },
  golden: {
    ...shared,
    dusk: 0.05,
    skyTop: '#eebd86',
    skyBottom: '#f7e1bd',
    sun: '#ffd88f',
    sunGlow: 0.65,
    farHill: '#c9a878',
    haze: '#f5dcb4',
    hedge: '#8a8a4e',
    hedgeShade: '#6f7140',
    ground: '#b49a5c',
    groundShade: '#957e48',
    path: '#e8c999',
    stone: '#dcccb2',
    stoneShade: '#b29e80',
    engraving: '#5e4e3e',
    leaf: '#a7652f',
    leafLight: '#d18f3f',
    leafShade: '#7a4524',
    leafVein: '#f2c98a',
    twig: '#58391f',
    wood: '#6e4a32',
    candleGlow: 0.35,
    fireflyMin: 0,
    fireflyMax: 0,
    fireflyGlow: 0,
  },
  evening: {
    ...shared,
    dusk: 0.35,
    clay: '#8a4e34',
    clayShade: '#5e2f1f',
    wax: '#d9cbb3',
    waxShade: '#a8977c',
    skyTop: '#3b3550',
    skyBottom: '#8a6f78',
    sun: '#f1d6a8',
    sunGlow: 0.15,
    farHill: '#5a4c5a',
    haze: '#7c6670',
    hedge: '#4a4a3a',
    hedgeShade: '#3a3a2e',
    ground: '#5a5440',
    groundShade: '#4a4535',
    path: '#8a7d6c',
    stone: '#9d9389',
    stoneShade: '#7e756c',
    engraving: '#3a322b',
    leaf: '#6a4430',
    leafLight: '#8a5a38',
    leafShade: '#4c3022',
    leafVein: '#a3765a',
    twig: '#3a281d',
    wood: '#4f3627',
    candleGlow: 1,
    fireflyMin: 5,
    fireflyMax: 8,
    fireflyGlow: 0.6,
  },
  night: {
    ...shared,
    dusk: 0.55,
    clay: '#5e3626',
    clayShade: '#3c2018',
    wax: '#b9ad99',
    waxShade: '#857a69',
    skyTop: '#161a2e',
    skyBottom: '#3a3a52',
    sun: '#e9e4cf',
    sunGlow: 0.12,
    farHill: '#2e2e3e',
    haze: '#3a3a4e',
    hedge: '#2a2e28',
    hedgeShade: '#202420',
    ground: '#34362c',
    groundShade: '#282a22',
    path: '#5a5650',
    stone: '#77737a',
    stoneShade: '#58555c',
    engraving: '#26232a',
    leaf: '#3e2c24',
    leafLight: '#56402f',
    leafShade: '#2a1e19',
    leafVein: '#7a6352',
    twig: '#241a15',
    wood: '#33261e',
    candleGlow: 1,
    fireflyMin: 12,
    fireflyMax: 16,
    fireflyGlow: 1,
  },
};

export type BloomColors = { deep: string; mid: string; light: string; center: string };

export const FLOWER_COLORS: Record<FlowerType, BloomColors> = {
  rose: { deep: '#8f2f36', mid: '#bf4a50', light: '#e07d7a', center: '#7a2530' },
  tulip: { deep: '#b8506a', mid: '#dc7a8c', light: '#f3b1b5', center: '#9c3f58' },
  daisy: { deep: '#d9cdb4', mid: '#f4eedf', light: '#fffcf3', center: '#d9a23a' },
  poppy: { deep: '#a83c22', mid: '#d65a35', light: '#f08a5c', center: '#2f241d' },
};

export const STEM_COLORS = {
  stem: '#6f7a3e',
  light: '#a9ab5f',
  leaf: '#7d8a45',
  leafLight: '#b0a95a',
};

export const INCENSE_COLORS = {
  bowl: '#a8813f',
  bowlShade: '#6e5226',
  bowlLight: '#d9b46a',
  sand: '#d8c8a6',
  stick: '#7a4a2e',
  ash: '#cfc6b8',
  ember: '#ff8a3d',
  smoke: '#f1ece3',
};

export function sceneLit(hex: string, p: GardenPalette): string {
  return mixHex(mixHex(hex, p.sun, 0.15 * p.sunGlow), p.shadow, p.dusk);
}

export const PHOTO_CARD_COLORS = {
  paper: '#f6efe0',
  paperLight: '#fffaf0',
  paperShade: '#ddd2bc',
  edge: '#b9ad95',
};

export const COMPANION_COLORS = {
  coatLight: '#f4ede1',
  coatShade: '#d9cdb9',
  patchOrange: '#d4843c',
  patchBlack: '#3b332d',
  nose: '#c98a82',
  closedEye: '#4a3c33',
  bed: '#a9b495',
  bedShade: '#7c8a6b',
  bedInner: '#c9b89b',
  post: '#b08f68',
  postShade: '#86684a',
  carpet: '#c7b79c',
  carpetShade: '#9e8e74',
  wicker: '#c29a62',
  wickerShade: '#8f6c3d',
  wickerLine: '#a17d4a',
};

export type CatCoat = 'calico' | 'tabby' | 'ginger' | 'black' | 'tuxedo' | 'grey';

type CoatPatch = { d: string; color: string };

export type CatCoatColors = {
  base: string;
  bodyPatches: CoatPatch[];
  headPatches: CoatPatch[];
  stripes?: string;
  tail: string;
  tailTip: string;
  earLeft: string;
  earRight: string;
  eye: string;
  nose: string;
};

const CAT_CHIN = 'M13 -12 C17 -8.6 27 -8 33 -11.4 L33 -4 L12 -4Z';

export const CAT_COATS: Record<CatCoat, CatCoatColors> = {
  calico: {
    base: '#f4ede1',
    bodyPatches: [
      { d: 'M-30 -34 C-18 -30 -14 -18 -20 -6 L-34 -6Z', color: '#d4843c' },
      { d: 'M-4 -34 C2 -26 12 -26 16 -34Z', color: '#3b332d' },
      { d: 'M2 -16 C8 -22 18 -20 26 -16 L26 0 L4 0Z', color: '#d4843c' },
    ],
    headPatches: [
      { d: 'M6 -30 C14 -30 18 -24 16 -16 L6 -16Z', color: '#3b332d' },
      { d: 'M26 -30 C32 -28 36 -22 34 -16 L28 -18Z', color: '#d4843c' },
    ],
    tail: '#d9cdb9',
    tailTip: '#3b332d',
    earLeft: '#3b332d',
    earRight: '#d4843c',
    eye: '#4a3c33',
    nose: '#c98a82',
  },
  tabby: {
    base: '#a8916f',
    bodyPatches: [{ d: 'M4 -14 C10 -18 20 -16 26 -12 L26 0 L4 0Z', color: '#d3c3a6' }],
    headPatches: [{ d: CAT_CHIN, color: '#d9ccb4' }],
    stripes: '#5f4a35',
    tail: '#a8916f',
    tailTip: '#5f4a35',
    earLeft: '#8c7556',
    earRight: '#8c7556',
    eye: '#3e3024',
    nose: '#b97f70',
  },
  ginger: {
    base: '#d98c4a',
    bodyPatches: [{ d: 'M4 -14 C10 -18 20 -16 26 -12 L26 0 L4 0Z', color: '#f0d2a8' }],
    headPatches: [{ d: CAT_CHIN, color: '#f0d2a8' }],
    stripes: '#b8692f',
    tail: '#d98c4a',
    tailTip: '#b8692f',
    earLeft: '#c27637',
    earRight: '#c27637',
    eye: '#5a3a22',
    nose: '#c97a6e',
  },
  black: {
    base: '#2f2a28',
    bodyPatches: [],
    headPatches: [],
    tail: '#2f2a28',
    tailTip: '#2f2a28',
    earLeft: '#2a2523',
    earRight: '#2a2523',
    eye: '#9a8e80',
    nose: '#4f4442',
  },
  tuxedo: {
    base: '#2f2a28',
    bodyPatches: [{ d: 'M6 -24 C14 -20 22 -14 26 -6 L26 0 L2 0Z', color: '#f2ece2' }],
    headPatches: [
      { d: CAT_CHIN, color: '#f2ece2' },
      {
        d: 'M17.6 -10.6 C20 -14 21.8 -17.6 23 -21.6 C24.2 -17.6 26 -14 28.4 -10.6Z',
        color: '#f2ece2',
      },
    ],
    tail: '#2f2a28',
    tailTip: '#2f2a28',
    earLeft: '#2a2523',
    earRight: '#2a2523',
    eye: '#9a8e80',
    nose: '#c98a82',
  },
  grey: {
    base: '#8e9096',
    bodyPatches: [],
    headPatches: [{ d: CAT_CHIN, color: '#a9abb1' }],
    tail: '#82848b',
    tailTip: '#76787f',
    earLeft: '#7a7c83',
    earRight: '#7a7c83',
    eye: '#3f3f44',
    nose: '#a08a8c',
  },
};

export type CorgiCoat = 'red' | 'tricolor';

export type CorgiCoatColors = {
  coat: string;
  shade: string;
  white: string;
  earInner: string;
  nose: string;
  eye: string;
  saddle?: string;
};

export const CORGI_COATS: Record<CorgiCoat, CorgiCoatColors> = {
  red: {
    coat: '#c97a3d',
    shade: '#a35e2a',
    white: '#f3ebdd',
    earInner: '#e2b48f',
    nose: '#2b2420',
    eye: '#3a2a20',
  },
  tricolor: {
    coat: '#b9763d',
    shade: '#2b2522',
    white: '#f3ebdd',
    earInner: '#b9763d',
    nose: '#211c1a',
    eye: '#1c1715',
    saddle: '#2f2926',
  },
};

export type DogBreed =
  | 'golden'
  | 'lab_yellow'
  | 'lab_black'
  | 'lab_chocolate'
  | 'shepherd'
  | 'beagle'
  | 'dachshund'
  | 'pug'
  | 'husky'
  | 'collie'
  | 'mixed';

export type DogBuild = {
  body: 'medium' | 'large' | 'long' | 'stocky';
  ears: 'prick' | 'drop' | 'long' | 'fold';
  muzzle: 'long' | 'medium' | 'short' | 'flat';
  tail: 'plume' | 'thin' | 'curl' | 'twist';
  fur: 'smooth' | 'feathered' | 'fluffy';
  marks: 'solid' | 'chest' | 'saddle' | 'beagle' | 'husky' | 'collie' | 'mask';
};

export type DogColors = {
  coat: string;
  shade: string;
  light: string;
  dark: string;
  earInner: string;
  nose: string;
  eye: string;
};

export const DOG_BREEDS: Record<DogBreed, DogBuild & DogColors> = {
  golden: {
    body: 'large',
    ears: 'drop',
    muzzle: 'medium',
    tail: 'plume',
    fur: 'feathered',
    marks: 'solid',
    coat: '#d69e4c',
    shade: '#b07d34',
    light: '#e8c27f',
    dark: '#b07d34',
    earInner: '#b07d34',
    nose: '#2b2420',
    eye: '#3a2a20',
  },
  lab_yellow: {
    body: 'large',
    ears: 'drop',
    muzzle: 'medium',
    tail: 'thin',
    fur: 'smooth',
    marks: 'solid',
    coat: '#e2c38e',
    shade: '#c3a36b',
    light: '#eedcb6',
    dark: '#c3a36b',
    earInner: '#c3a36b',
    nose: '#3a2c24',
    eye: '#4a382c',
  },
  lab_black: {
    body: 'large',
    ears: 'drop',
    muzzle: 'medium',
    tail: 'thin',
    fur: 'smooth',
    marks: 'solid',
    coat: '#2f2a28',
    shade: '#1d1a18',
    light: '#45403c',
    dark: '#1d1a18',
    earInner: '#1d1a18',
    nose: '#121010',
    eye: '#8c7e72',
  },
  lab_chocolate: {
    body: 'large',
    ears: 'drop',
    muzzle: 'medium',
    tail: 'thin',
    fur: 'smooth',
    marks: 'solid',
    coat: '#6e4630',
    shade: '#523222',
    light: '#855a40',
    dark: '#523222',
    earInner: '#523222',
    nose: '#2e1c14',
    eye: '#c3a58c',
  },
  shepherd: {
    body: 'large',
    ears: 'prick',
    muzzle: 'long',
    tail: 'plume',
    fur: 'smooth',
    marks: 'saddle',
    coat: '#bf7d3e',
    shade: '#94602d',
    light: '#d9a868',
    dark: '#2a2421',
    earInner: '#6b4a32',
    nose: '#171311',
    eye: '#d9a868',
  },
  beagle: {
    body: 'medium',
    ears: 'long',
    muzzle: 'medium',
    tail: 'thin',
    fur: 'smooth',
    marks: 'beagle',
    coat: '#c78b48',
    shade: '#9b6833',
    light: '#f3ebdd',
    dark: '#2d2724',
    earInner: '#9b6833',
    nose: '#211b18',
    eye: '#3a2a20',
  },
  dachshund: {
    body: 'long',
    ears: 'long',
    muzzle: 'long',
    tail: 'thin',
    fur: 'smooth',
    marks: 'solid',
    coat: '#ad5c2c',
    shade: '#86431f',
    light: '#c47a46',
    dark: '#86431f',
    earInner: '#86431f',
    nose: '#241b17',
    eye: '#3a2218',
  },
  pug: {
    body: 'stocky',
    ears: 'fold',
    muzzle: 'flat',
    tail: 'twist',
    fur: 'smooth',
    marks: 'mask',
    coat: '#dbbf94',
    shade: '#b99c70',
    light: '#e9d6b5',
    dark: '#302826',
    earInner: '#302826',
    nose: '#1c1715',
    eye: '#a8907a',
  },
  husky: {
    body: 'large',
    ears: 'prick',
    muzzle: 'medium',
    tail: 'curl',
    fur: 'fluffy',
    marks: 'husky',
    coat: '#7f858c',
    shade: '#5f656c',
    light: '#f2efe9',
    dark: '#3c3f44',
    earInner: '#e8d8cc',
    nose: '#1f2124',
    eye: '#2a2c30',
  },
  collie: {
    body: 'medium',
    ears: 'drop',
    muzzle: 'long',
    tail: 'plume',
    fur: 'feathered',
    marks: 'collie',
    coat: '#2b2725',
    shade: '#1b1816',
    light: '#f3ebdd',
    dark: '#1b1816',
    earInner: '#1b1816',
    nose: '#141110',
    eye: '#8c7e72',
  },
  mixed: {
    body: 'medium',
    ears: 'drop',
    muzzle: 'medium',
    tail: 'thin',
    fur: 'smooth',
    marks: 'chest',
    coat: '#8c5c36',
    shade: '#6c4529',
    light: '#efe1cc',
    dark: '#6c4529',
    earInner: '#6c4529',
    nose: '#241a14',
    eye: '#2e2018',
  },
};

export type RabbitCoat = 'brown' | 'white' | 'grey' | 'black' | 'dutch';

export type RabbitCoatColors = {
  coat: string;
  shade: string;
  belly: string;
  paw: string;
  earInner: string;
  tail: string;
  nose: string;
  eye: string;
  band?: string;
  blaze?: string;
};

export const RABBIT_COATS: Record<RabbitCoat, RabbitCoatColors> = {
  brown: {
    coat: '#a89580',
    shade: '#8a7864',
    belly: '#ece2d5',
    paw: '#e4d8c8',
    earInner: '#d9a5a0',
    tail: '#f6f0e8',
    nose: '#c98a8a',
    eye: '#4a3c33',
  },
  white: {
    coat: '#f1ece4',
    shade: '#d8d0c4',
    belly: '#faf7f2',
    paw: '#faf7f2',
    earInner: '#e6b9b4',
    tail: '#fffdf9',
    nose: '#d39a98',
    eye: '#6b5a50',
  },
  grey: {
    coat: '#9a989a',
    shade: '#7d7b7e',
    belly: '#dcd9d6',
    paw: '#d2cfcc',
    earInner: '#cfa3a1',
    tail: '#f1eeea',
    nose: '#c08c8c',
    eye: '#3e3a3a',
  },
  black: {
    coat: '#38322f',
    shade: '#2a2523',
    belly: '#4f4744',
    paw: '#5a514d',
    earInner: '#6e5653',
    tail: '#ece6de',
    nose: '#b08080',
    eye: '#c9bcab',
  },
  dutch: {
    coat: '#38322f',
    shade: '#2a2523',
    belly: '#f3eee6',
    paw: '#f3eee6',
    earInner: '#6e5653',
    tail: '#f3eee6',
    nose: '#c98a8a',
    eye: '#c9bcab',
    band: '#f3eee6',
    blaze: '#f3eee6',
  },
};

export const HAY_COLORS = {
  hay: '#d4b263',
  shade: '#a98a45',
  inner: '#e0c887',
  line: '#93763a',
  light: '#eedb9f',
};

export type Songbird = 'sparrow' | 'robin' | 'bluebird';

export type SongbirdColors = {
  body: string;
  breast: string;
  wing: string;
  tail: string;
  feather: string;
  crown: string;
  cheek: string;
  beak: string;
  stripe?: string;
  streak?: string;
  wingBar?: string;
  throat?: string;
  belly?: string;
  eyeRing?: string;
};

export const SONGBIRDS: Record<Songbird, SongbirdColors> = {
  sparrow: {
    body: '#a08566',
    breast: '#e4d6bf',
    wing: '#7d6247',
    tail: '#5e4835',
    feather: '#5e4835',
    crown: '#8a5a36',
    cheek: '#c9c1b2',
    beak: '#8b7a62',
    stripe: '#4e3b2c',
    streak: '#5c4532',
    wingBar: '#efe5d3',
  },
  robin: {
    body: '#6f655c',
    breast: '#d46f36',
    wing: '#5d544c',
    tail: '#3d3631',
    feather: '#433b35',
    crown: '#3a332e',
    cheek: '#4a423c',
    beak: '#e0a53a',
    throat: '#efe7dc',
    belly: '#f1ebe2',
    eyeRing: '#efe7dc',
  },
  bluebird: {
    body: '#5a84b8',
    breast: '#d38a52',
    wing: '#4b75ab',
    tail: '#3e6497',
    feather: '#34578a',
    crown: '#4a73a8',
    cheek: '#5a84b8',
    beak: '#3a3330',
    throat: '#d38a52',
    belly: '#f1ebe2',
  },
};

export const BIRD_COLORS = {
  glint: '#ffffff',
  eye: '#2b2420',
  leg: '#7b5a3c',
  perch: '#9a7650',
  perchShade: '#6c5036',
  leaf: '#7e9461',
  leafLight: '#a3b57f',
};
