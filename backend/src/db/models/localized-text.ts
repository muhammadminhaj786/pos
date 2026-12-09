import { Schema } from 'mongoose';
import type { LocalizedText } from '@pos/shared/i18n';

/** { en, ur, bal, ps?, pnb? } — adding a language needs no migration. */
export const localizedTextSchema = new Schema<LocalizedText>(
  {
    en: { type: String, required: true, trim: true },
    ur: String,
    bal: String,
    ps: String,
    pnb: String,
  },
  { _id: false },
);
