import { useSearchParams } from 'react-router';
import type { Habitat } from '@/features/garden/Companion';
import { GardenScene, type CompanionSpot } from '@/features/garden/GardenScene';

export function CompanionsPage() {
  const [params] = useSearchParams();
  const habitat = (params.get('habitat') ?? 'bed') as Habitat;
  const spot = (params.get('spot') ?? 'side') as CompanionSpot;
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
        candlesLit={6}
        flowers={['rose', 'tulip', 'daisy', 'poppy', 'rose', 'daisy']}
        incenseLit={2}
        companion={habitat}
        companionSpot={spot}
      />
    </div>
  );
}
