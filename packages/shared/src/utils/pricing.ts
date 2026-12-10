import type { MenuItem, OptionChoice } from '../schemas/menu.ts';

type Priceable = Pick<MenuItem, 'price' | 'optionGroups'>;

export type PricedChoice = OptionChoice & { groupId: string };

export type PriceResult =
  | { ok: true; unitPrice: number; choices: PricedChoice[] }
  | { ok: false; code: 'UNKNOWN_CHOICE' | 'TOO_MANY_CHOICES' | 'NEGATIVE_PRICE'; message: string };

/**
 * Price of ONE unit of an item with the chosen options.
 * Used by the tablet (to show the price) and by the server (to charge it), so both always agree.
 *  - "one" groups: exactly one choice; if none was sent, the first choice is used.
 *  - "many" groups: any number of choices.
 */
export function priceItem(item: Priceable, choiceIds: readonly string[] = []): PriceResult {
  const wanted = new Set(choiceIds);
  const choices: PricedChoice[] = [];

  for (const group of item.optionGroups) {
    const picked = group.choices.filter((c) => wanted.has(c.id));
    picked.forEach((c) => wanted.delete(c.id));

    if (group.kind === 'one') {
      if (picked.length > 1) {
        return { ok: false, code: 'TOO_MANY_CHOICES', message: `Pick only one "${group.name.en}"` };
      }
      choices.push({ ...(picked[0] ?? group.choices[0]!), groupId: group.id });
    } else {
      choices.push(...picked.map((c) => ({ ...c, groupId: group.id })));
    }
  }

  if (wanted.size > 0) {
    return { ok: false, code: 'UNKNOWN_CHOICE', message: `Unknown option: ${[...wanted].join(', ')}` };
  }
  const unitPrice = item.price + choices.reduce((sum, c) => sum + c.priceDelta, 0);
  if (unitPrice < 0) return { ok: false, code: 'NEGATIVE_PRICE', message: 'Options make the price negative' };
  return { ok: true, unitPrice, choices };
}

/** Choices the options dialog starts with: the first choice of every "pick one" group. */
export const defaultChoiceIds = (item: Pick<MenuItem, 'optionGroups'>) =>
  item.optionGroups.filter((g) => g.kind === 'one').map((g) => g.choices[0]!.id);
