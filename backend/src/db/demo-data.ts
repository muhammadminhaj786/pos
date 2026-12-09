import { randomBytes, scryptSync } from 'node:crypto';
import { CategoryModel, MenuItemModel, StaffModel } from './models/index.ts';

export const hashPin = (pin: string) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`;
};

/** Demo menu + staff. Safe to call twice: does nothing if staff already exist. */
export async function seedDemoData(): Promise<boolean> {
  if (await StaffModel.exists({})) return false;

  const cats = await CategoryModel.insertMany([
    { name: { en: 'Karahi', ur: 'کڑاہی', bal: 'کڑاہی' }, color: '#8A5A3B', icon: 'karahi', sortOrder: 1 },
    { name: { en: 'Rice', ur: 'چاول', bal: 'برنج' }, color: '#C9A227', icon: 'rice', sortOrder: 2 },
    { name: { en: 'BBQ', ur: 'باربی کیو', bal: 'باربی کیو' }, color: '#E07A2F', icon: 'bbq', sortOrder: 3 },
    { name: { en: 'Roti', ur: 'روٹی', bal: 'نگن' }, color: '#8FA33F', icon: 'bread', sortOrder: 4 },
    { name: { en: 'Drinks', ur: 'مشروبات', bal: 'نوشیدنی' }, color: '#2F7FC1', icon: 'drink', sortOrder: 5 },
    { name: { en: 'Sweet', ur: 'میٹھا', bal: 'شیرین' }, color: '#D47FA6', icon: 'sweet', sortOrder: 6 },
  ]);
  const rice = cats.find((c) => c.name.en === 'Rice')!;
  const roti = cats.find((c) => c.name.en === 'Roti')!;

  await MenuItemModel.insertMany([
    { categoryId: rice._id, name: { en: 'Chicken Biryani', ur: 'چکن بریانی', bal: 'مرگ بریانی' }, price: 450, sortOrder: 1 },
    { categoryId: rice._id, name: { en: 'Beef Biryani', ur: 'بیف بریانی' }, price: 550, sortOrder: 2 },
    { categoryId: rice._id, name: { en: 'Mutton Pulao', ur: 'مٹن پلاؤ' }, price: 750, sortOrder: 3 },
    { categoryId: roti._id, name: { en: 'Naan', ur: 'نان', bal: 'نان' }, price: 40, sortOrder: 1 },
  ]);

  await StaffModel.insertMany([
    { name: 'Ali', role: 'waiter', pinHash: hashPin('1234'), avatarColor: '#0F766E' },
    { name: 'Sara', role: 'cashier', pinHash: hashPin('2222'), avatarColor: '#9D174D' },
    { name: 'Usman', role: 'manager', pinHash: hashPin('9999'), avatarColor: '#4D7C0F' },
  ]);
  return true;
}
