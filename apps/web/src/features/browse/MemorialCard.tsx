import { useState } from 'react';
import { Link } from 'react-router';
import { useServices } from '@/app/services';
import { useDateFormat } from '@/app/useDateFormat';
import type { Memorial } from '@/core/memorial';
import { StoneThumb } from '@/features/garden/StoneThumb';
import { cn } from '@/lib/utils';

export function CardPicture({
  memorial,
  size = 'large',
}: {
  memorial: Memorial;
  size?: 'large' | 'small';
}) {
  const services = useServices();
  const [failed, setFailed] = useState(false);
  const photo = memorial.stonePhotoId;
  if (photo && services && !failed)
    return (
      <img
        src={services.photos.thumbUrl(photo)}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={cn(
          'border-border shrink-0 rounded-lg border object-cover',
          size === 'large' ? 'size-16' : 'size-10',
        )}
        data-card-photo={photo}
      />
    );
  return (
    <StoneThumb
      shape={memorial.stoneShape}
      carving={memorial.stoneCarving}
      className={size === 'large' ? 'h-16 w-14 shrink-0' : 'h-10 w-9 shrink-0'}
    />
  );
}

export function MemorialCard({ memorial, badge }: { memorial: Memorial; badge?: string }) {
  const format = useDateFormat();

  return (
    <Link
      to={`/m/${memorial.slug}`}
      className="min-h-touch border-border bg-card shadow-soft focus-visible:outline-ring can-hover:hover:shadow-lift flex items-center gap-4 rounded-xl border p-4 transition-shadow focus-visible:outline-3 focus-visible:outline-offset-2"
      data-memorial-card=""
    >
      <CardPicture memorial={memorial} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-display text-xl [overflow-wrap:anywhere]">{memorial.fullName}</span>
        <span className="text-muted-foreground">
          {format.lifespan(memorial.born, memorial.died)}
        </span>
        {badge ? (
          <span className="mt-1 self-start" data-card-badge="">
            {badge}
          </span>
        ) : memorial.epitaph ? (
          <span className="text-muted-foreground line-clamp-1 text-sm italic">
            {memorial.epitaph}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
