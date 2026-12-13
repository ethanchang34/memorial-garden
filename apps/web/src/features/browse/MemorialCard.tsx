import { Link } from 'react-router';
import { useDateFormat } from '@/app/useDateFormat';
import type { Memorial } from '@/core/memorial';
import { StoneThumb } from '@/features/garden/StoneThumb';

export function MemorialCard({ memorial }: { memorial: Memorial }) {
  const format = useDateFormat();

  return (
    <Link
      to={`/m/${memorial.slug}`}
      className="min-h-touch border-border bg-card shadow-soft focus-visible:outline-ring can-hover:hover:shadow-lift flex items-center gap-4 rounded-xl border p-4 transition-shadow focus-visible:outline-3 focus-visible:outline-offset-2"
      data-memorial-card=""
    >
      <StoneThumb
        shape={memorial.stoneShape}
        carving={memorial.stoneCarving}
        className="h-16 w-14 shrink-0"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-display text-xl [overflow-wrap:anywhere]">{memorial.fullName}</span>
        <span className="text-muted-foreground">
          {format.lifespan(memorial.born, memorial.died)}
        </span>
        {memorial.epitaph ? (
          <span className="text-muted-foreground line-clamp-1 text-sm italic">
            {memorial.epitaph}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
