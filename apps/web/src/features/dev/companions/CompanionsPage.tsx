import { useSearchParams } from 'react-router';
import { GardenScene } from '@/features/garden/GardenScene';

const FLOWERS = Array.from(
  { length: 15 },
  (_, index) => (['rose', 'tulip', 'daisy', 'poppy'] as const)[(index * 3) % 4]!,
);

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
        companion={params.get('companion') !== 'none'}
        petting={params.get('petting') === '1'}
      />
    </div>
  );
}
