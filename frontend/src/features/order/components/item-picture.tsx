import Image from 'next/image';
import type { MenuItem } from '@pos/shared/schemas';
import { cn } from '@/lib/utils';

/**
 * Picture of a dish, in its own frame (never with text on top).
 * Order of preference: photo → emoji drawing → first letter on the category colour.
 * `plate`: a dish with no photo sits on a soft round "plate" over a gentle wash of its food-group colour,
 * so it looks drawn on purpose next to the photos instead of like a missing picture.
 */
export function ItemPicture({
  item,
  label,
  color,
  className,
  emojiClassName = 'text-5xl',
  plate = false,
  sizes = '200px',
}: {
  item: Pick<MenuItem, 'imageUrl' | 'emoji'>;
  /** Used for the letter fallback. */
  label: string;
  color: string;
  className?: string;
  emojiClassName?: string;
  plate?: boolean;
  sizes?: string;
}) {
  const drawn = !item.imageUrl;
  return (
    <span
      aria-hidden
      style={plate && drawn ? { backgroundImage: `radial-gradient(circle at 30% 20%, color-mix(in oklab, ${color} 10%, white) 0%, color-mix(in oklab, ${color} 26%, var(--color-paper)) 70%)` } : undefined}
      className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-paper', className)}
    >
      {item.imageUrl ? (
        <Image src={item.imageUrl} alt="" fill unoptimized sizes={sizes} className="object-cover" />
      ) : plate ? (
        <>
          {/* faint dotted pattern, like a tablecloth */}
          <span
            className="absolute inset-0 opacity-[0.18]"
            style={{ backgroundImage: `radial-gradient(${color} 1.2px, transparent 1.4px)`, backgroundSize: '14px 14px' }}
          />
          <span className="relative grid aspect-square w-[58%] max-w-36 place-items-center rounded-full bg-white/85 shadow-[0_10px_24px_-10px_rgb(56_38_10/0.45),inset_0_0_0_6px_rgb(255_255_255/0.9),inset_0_0_0_7px_rgb(56_38_10/0.08)]">
            {item.emoji ? (
              <span className={cn('font-emoji leading-none', emojiClassName)}>{item.emoji}</span>
            ) : (
              <span className="text-4xl font-extrabold" style={{ color }}>
                {label.trim()[0]}
              </span>
            )}
          </span>
        </>
      ) : item.emoji ? (
        <span className={cn('font-emoji leading-none', emojiClassName)}>{item.emoji}</span>
      ) : (
        <span className="grid size-14 place-items-center rounded-full text-3xl font-extrabold text-white shadow-(--shadow-soft)" style={{ background: color }}>
          {label.trim()[0]}
        </span>
      )}
    </span>
  );
}
