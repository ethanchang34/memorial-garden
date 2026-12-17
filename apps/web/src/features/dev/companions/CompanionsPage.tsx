import { useSearchParams } from 'react-router';
import { COMPANIONS, type Companion } from '@/core/memorial';
import { GardenScene } from '@/features/garden/GardenScene';
import { STONE_SHAPE_LIST, type StoneShape } from '@/features/garden/stoneShapes';

const FLOWERS = Array.from(
  { length: 15 },
  (_, index) => (['rose', 'tulip', 'daisy', 'poppy'] as const)[(index * 3) % 4]!,
);

function companionParam(value: string | null): Companion {
  return COMPANIONS.find((companion) => companion === value) ?? 'cat_calico';
}

function stirParam(value: string | null) {
  return value === 'a' || value === 'b' ? value : value === 'none' ? null : undefined;
}

export function CompanionsPage() {
  const [params] = useSearchParams();
  const hour = Number(params.get('hour') ?? '16');
  const now = new Date();
  now.setHours(hour, 0, 0, 0);
  return (
    <div className="garden-frame relative w-full overflow-hidden" data-garden="">
      <GardenScene
        name="Rosa Martínez"
        dates="2024"
        label=""
        now={now}
        candlesLit={Number(params.get('candles') ?? '6')}
        flowers={FLOWERS.slice(0, Number(params.get('flowers') ?? '6'))}
        incenseLit={2}
        companion={companionParam(params.get('companion'))}
        petting={params.get('petting') === '1'}
        companionStir={stirParam(params.get('stir'))}
        stoneShape={
          STONE_SHAPE_LIST.find((shape) => shape === params.get('stone')) ?? ('arch' as StoneShape)
        }
      />
    </div>
  );
}
