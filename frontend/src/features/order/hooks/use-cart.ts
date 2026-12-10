'use client';

import { useMemo, useReducer } from 'react';
import { priceItem } from '@pos/shared';
import type { MenuItem } from '@pos/shared/schemas';
import type { CartLine } from '../types';

const MAX_QTY = 99;

type State = { lines: CartLine[]; /** Row touched last: highlighted so staff see what changed. */ lastKey: string | null };
type Action =
  | { type: 'add'; item: MenuItem; choiceIds: string[]; quantity: number }
  | { type: 'step'; key: string; by: 1 | -1 }
  | { type: 'remove'; key: string }
  | { type: 'clear' };

const lineKey = (itemId: string, choiceIds: string[]) => [itemId, ...[...choiceIds].sort()].join('|');

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'add': {
      const priced = priceItem(action.item, action.choiceIds);
      if (!priced.ok) return state;
      const key = lineKey(action.item.id, priced.choices.map((c) => c.id));
      const existing = state.lines.find((l) => l.key === key);
      const lines = existing
        ? state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + action.quantity) } : l))
        : [...state.lines, { key, item: action.item, choices: priced.choices, unitPrice: priced.unitPrice, quantity: action.quantity }];
      return { lines, lastKey: key };
    }
    case 'step':
      return {
        lastKey: action.key,
        lines: state.lines.map((l) =>
          l.key === action.key ? { ...l, quantity: Math.max(1, Math.min(MAX_QTY, l.quantity + action.by)) } : l,
        ),
      };
    case 'remove':
      return { lines: state.lines.filter((l) => l.key !== action.key), lastKey: null };
    case 'clear':
      return { lines: [], lastKey: null };
  }
}

/** The order being built on this tablet. Removing a row is a separate, confirmed action (never by "−"). */
export function useCart() {
  const [state, dispatch] = useReducer(reducer, { lines: [], lastKey: null });

  const summary = useMemo(() => {
    const perItem = new Map<string, number>();
    let total = 0;
    let count = 0;
    for (const l of state.lines) {
      perItem.set(l.item.id, (perItem.get(l.item.id) ?? 0) + l.quantity);
      total += l.unitPrice * l.quantity;
      count += l.quantity;
    }
    return { perItem, total, count };
  }, [state.lines]);

  return {
    ...state,
    ...summary,
    add: (item: MenuItem, choiceIds: string[] = [], quantity = 1) => dispatch({ type: 'add', item, choiceIds, quantity }),
    step: (key: string, by: 1 | -1) => dispatch({ type: 'step', key, by }),
    remove: (key: string) => dispatch({ type: 'remove', key }),
    clear: () => dispatch({ type: 'clear' }),
  };
}
