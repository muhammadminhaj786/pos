import Image from 'next/image';
import type { MenuItem } from '@pos/shared/schemas';
import { cn } from '@/lib/utils';

/**
 * Picture of a dish, in its own frame (never with text on top).
 * Order of preference: photo → emoji drawing → first letter on the category colour.
 */
export function ItemPicture({
  item,
  label,
  color,
  className,
  emojiClassName = 'text-5xl',
}: {
  item: Pick<MenuItem, 'imageUrl' | 'emoji'>;
  /** Used for the letter fallback. */
  label: string;
  color: string;
  className?: string;
  emojiClassName?: string;
}) {
  return (
    <span aria-hidden className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-paper', className)}>
      {item.imageUrl ? (
        <Image src={item.imageUrl} alt="" fill unoptimized sizes="200px" className="object-cover" />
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
