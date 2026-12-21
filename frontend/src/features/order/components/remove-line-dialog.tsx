import { useLocale, useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Icon } from '@/components/ui/icon';
import { names } from '../lib/names';
import type { LocalizedText } from '@pos/shared/i18n';
import type { MenuItem } from '@pos/shared/schemas';

/** A cart row, or a saved row shown with its menu item. */
export type RemovableLine = {
  item: Pick<MenuItem, 'imageUrl' | 'emoji' | 'name'> & { dealItems?: MenuItem['dealItems'] };
  dealItems?: MenuItem['dealItems'];
  choices: { name: LocalizedText }[];
  unitPrice: number;
  quantity: number;
};
import { ItemPicture } from './item-picture';
import { choiceText } from './order-panel';

/** "Remove this item?" (design/07-remove-confirm.png). Shows exactly what will go, red only on the remove button. */
export function RemoveLineDialog({
  line,
  color,
  onCancel,
  onConfirm,
  needsManager = false,
}: {
  line: RemovableLine | null;
  color: string;
  onCancel: () => void;
  onConfirm: () => void;
  /** Food the kitchen already has: say a manager must approve. */
  needsManager?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations('order');
  const n = line ? names(line.item.name, locale) : null;

  return (
    <AlertDialog open={line !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent className="gap-5 rounded-3xl p-8 data-[size=default]:max-w-xl data-[size=default]:sm:max-w-xl">
        <span aria-hidden className="mx-auto grid size-24 place-items-center rounded-full bg-danger-tint text-danger">
          <Icon name="trash" size={48} />
        </span>
        <AlertDialogTitle className="text-center text-3xl font-extrabold">{t('removeTitle')}</AlertDialogTitle>

        {line && n && (
          <AlertDialogDescription asChild>
            <div className="flex items-center gap-4 rounded-2xl border border-line p-4 text-ink">
              <ItemPicture item={line.item} label={n.main} color={color} className="size-16" emojiClassName="text-4xl" />
              <div className="min-w-0 flex-1">
                <p className="text-2xl font-extrabold text-ink">
                  <span className="num">{line.quantity} ×</span> {n.main}
                </p>
                <p className="text-lg text-ink-soft">{choiceText(line, locale) || n.other}</p>
              </div>
              <span className="num text-2xl font-extrabold">{formatMoney(line.unitPrice * line.quantity)}</span>
            </div>
          </AlertDialogDescription>
        )}

        {needsManager && <p className="text-center text-lg font-bold text-ink-soft">{t('managerNeeded')}</p>}

        <AlertDialogFooter className="mx-0 mb-0 grid grid-cols-2 gap-4 rounded-none border-0 bg-transparent p-0">
          <AlertDialogCancel size="lg" onClick={onCancel}>
            <Icon name="back" size={30} /> {t('keep')}
          </AlertDialogCancel>
          <AlertDialogAction variant="danger" size="lg" onClick={onConfirm}>
            <Icon name="trash" size={30} /> {t('yesRemove')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
