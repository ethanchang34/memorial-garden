export type Guide = { key: string; slug: string; sections: readonly number[] };

export const GUIDES: readonly Guide[] = [
  { key: 'eulogy', slug: 'how-to-write-a-eulogy', sections: [2, 2, 2, 1] },
  { key: 'notes', slug: 'what-to-write-in-a-memorial-note', sections: [1, 1, 1, 1] },
  { key: 'epitaph', slug: 'how-to-write-an-epitaph', sections: [1, 1, 1, 1] },
  {
    key: 'anniversaries',
    slug: 'remembering-on-birthdays-and-anniversaries',
    sections: [1, 2, 1, 2],
  },
  { key: 'children', slug: 'talking-to-children-about-loss', sections: [2, 1, 1, 1] },
  { key: 'pet', slug: 'remembering-a-pet', sections: [1, 1, 1, 1] },
];

export function guideBySlug(slug: string): Guide | null {
  return GUIDES.find((guide) => guide.slug === slug) ?? null;
}
