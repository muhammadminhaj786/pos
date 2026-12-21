import { hashPin } from '../lib/pin.ts';
import { CategoryModel, MenuItemModel, StaffModel } from './models/index.ts';

export { hashPin };

/** Demo menu + staff. Safe to call twice: does nothing if staff already exist. */
export async function seedDemoData(): Promise<boolean> {
  if (await StaffModel.exists({})) return false;

  const cats = await CategoryModel.insertMany([
    { name: { en: 'Karahi', ur: 'کڑاہی', bal: 'کڑاہی' }, color: '#8A5A3B', icon: '🥘', sortOrder: 1 },
    { name: { en: 'Rice', ur: 'چاول', bal: 'برنج' }, color: '#C9A227', icon: '🍛', sortOrder: 2 },
    { name: { en: 'BBQ', ur: 'باربی کیو', bal: 'باربی کیو' }, color: '#E07A2F', icon: '🍢', sortOrder: 3 },
    { name: { en: 'Fast Food', ur: 'فاسٹ فوڈ', bal: 'فاسٹ فوڈ' }, color: '#C0573A', icon: '🌯', sortOrder: 4 },
    { name: { en: 'Roti', ur: 'روٹی', bal: 'نگن' }, color: '#8FA33F', icon: '🫓', sortOrder: 5 },
    { name: { en: 'Drinks', ur: 'مشروبات', bal: 'نوشیدنی' }, color: '#2F7FC1', icon: '🥤', sortOrder: 6 },
    { name: { en: 'Sweet', ur: 'میٹھا', bal: 'شیرین' }, color: '#D47FA6', icon: '🍮', sortOrder: 7 },
  ]);
  const cat = (en: string) => cats.find((c) => c.name.en === en)!._id;

  // Reusable option groups. "one" = pick one (first is default), "many" = pick any.
  const fullHalf = (halfOff: number) => ({
    id: 'size',
    name: { en: 'Size', ur: 'سائز' },
    kind: 'one',
    choices: [
      { id: 'full', name: { en: 'Full', ur: 'فل' }, priceDelta: 0 },
      { id: 'half', name: { en: 'Half', ur: 'ہاف' }, priceDelta: -halfOff },
    ],
  });
  const riceExtras = {
    id: 'extra',
    name: { en: 'Add extra', ur: 'اضافی' },
    kind: 'many',
    choices: [
      { id: 'raita', name: { en: 'Raita', ur: 'رائتہ' }, priceDelta: 80, emoji: '🥣' },
      { id: 'salad', name: { en: 'Salad', ur: 'سلاد' }, priceDelta: 100, emoji: '🥗' },
      { id: 'egg', name: { en: 'Egg', ur: 'انڈا' }, priceDelta: 60, emoji: '🥚' },
    ],
  };
  const bottle = {
    id: 'size',
    name: { en: 'Size', ur: 'سائز' },
    kind: 'one',
    choices: [
      { id: 'regular', name: { en: 'Regular', ur: 'ریگولر' }, priceDelta: 0 },
      { id: '1-5l', name: { en: '1.5 litre', ur: 'ڈیڑھ لیٹر' }, priceDelta: 100 },
    ],
  };

  // `img` is a photo in frontend/public/menu (free Pexels photos, see design/redesign.md).
  type Item = { en: string; ur: string; bal?: string; price: number; emoji: string; img?: string; optionGroups?: object[]; isAvailable?: boolean };
  const items: Record<string, Item[]> = {
    Karahi: [
      { en: 'Chicken Karahi', ur: 'چکن کڑاہی', bal: 'مرگ کڑاہی', price: 2000, emoji: '🥘', img: 'chicken-karahi', optionGroups: [fullHalf(900)] },
      { en: 'Mutton Karahi', ur: 'مٹن کڑاہی', price: 3200, emoji: '🥘', optionGroups: [fullHalf(1500)], isAvailable: false },
      { en: 'White Karahi', ur: 'وائٹ کڑاہی', price: 2200, emoji: '🍲', optionGroups: [fullHalf(1000)] },
      { en: 'Chicken Handi', ur: 'چکن ہانڈی', price: 1900, emoji: '🍲', img: 'chicken-handi', optionGroups: [fullHalf(850)] },
      { en: 'Daal Mash', ur: 'دال ماش', price: 450, emoji: '🫘' },
      { en: 'Mix Sabzi', ur: 'مکس سبزی', price: 400, emoji: '🥬' },
      { en: 'Mutton Dum Pukht', ur: 'مٹن دم پخت', price: 2800, emoji: '🍲', img: 'mutton-dum-pukht', optionGroups: [fullHalf(1300)] },
    ],
    Rice: [
      { en: 'Chicken Biryani', ur: 'چکن بریانی', bal: 'مرگ بریانی', price: 450, emoji: '🍛', img: 'chicken-biryani', optionGroups: [fullHalf(200), riceExtras] },
      { en: 'Beef Biryani', ur: 'بیف بریانی', price: 550, emoji: '🍛', img: 'beef-biryani', optionGroups: [fullHalf(250), riceExtras] },
      { en: 'Mutton Pulao', ur: 'مٹن پلاؤ', price: 750, emoji: '🍚', img: 'mutton-pulao', optionGroups: [fullHalf(350), riceExtras] },
      { en: 'Sindhi Biryani', ur: 'سندھی بریانی', price: 500, emoji: '🍛', optionGroups: [fullHalf(220), riceExtras] },
      { en: 'Veg Pulao', ur: 'سبزی پلاؤ', price: 350, emoji: '🍚' },
      { en: 'Plain Rice', ur: 'سادہ چاول', price: 200, emoji: '🍚' },
      { en: 'Egg Fried Rice', ur: 'انڈا فرائیڈ رائس', price: 400, emoji: '🍳' },
      { en: 'Chicken Fried Rice', ur: 'چکن فرائیڈ رائس', price: 480, emoji: '🍳' },
      { en: 'Family Biryani', ur: 'فیملی بریانی', price: 1400, emoji: '🍛', optionGroups: [riceExtras] },
    ],
    BBQ: [
      {
        en: 'Chicken Tikka', ur: 'چکن تکہ', price: 450, emoji: '🍗', img: 'chicken-tikka',
        optionGroups: [{ id: 'piece', name: { en: 'Piece', ur: 'پیس' }, kind: 'one', choices: [
          { id: 'leg', name: { en: 'Leg', ur: 'لیگ' }, priceDelta: 0 },
          { id: 'chest', name: { en: 'Chest', ur: 'چیسٹ' }, priceDelta: 50 },
        ] }],
      },
      { en: 'Seekh Kabab', ur: 'سیخ کباب', price: 400, emoji: '🍢', img: 'seekh-kabab' },
      { en: 'Chicken Boti', ur: 'چکن بوٹی', price: 550, emoji: '🍢', img: 'chicken-boti' },
      { en: 'Malai Boti', ur: 'ملائی بوٹی', price: 650, emoji: '🍢', img: 'malai-boti' },
      { en: 'Reshmi Kabab', ur: 'ریشمی کباب', price: 600, emoji: '🍢', img: 'reshmi-kabab' },
      { en: 'Fried Fish', ur: 'فرائی فش', price: 1100, emoji: '🐟', img: 'fried-fish' },
      { en: 'Fish Tikka', ur: 'فش تکہ', price: 900, emoji: '🐟', img: 'fish-tikka' },
    ],
    'Fast Food': [
      { en: 'Chicken Shawarma', ur: 'چکن شوارما', price: 350, emoji: '🌯', img: 'shawarma' },
      { en: 'Chicken Roll', ur: 'چکن رول', price: 300, emoji: '🌯', img: 'chicken-roll' },
      { en: 'Chicken Tikka Pizza', ur: 'چکن تکہ پیزا', price: 1200, emoji: '🍕', img: 'chicken-pizza' },
      { en: 'Grilled Sandwich', ur: 'گرلڈ سینڈوچ', price: 450, emoji: '🥪', img: 'sandwich' },
      { en: 'Club Sandwich', ur: 'کلب سینڈوچ', price: 650, emoji: '🥪', img: 'club-sandwich' },
      { en: 'Chicken Pasta', ur: 'چکن پاستا', price: 800, emoji: '🍝', img: 'pasta' },
    ],
    Roti: [
      { en: 'Naan', ur: 'نان', bal: 'نان', price: 40, emoji: '🫓', img: 'naan' },
      { en: 'Roti', ur: 'روٹی', bal: 'نگن', price: 25, emoji: '🫓' },
      { en: 'Roghni Naan', ur: 'روغنی نان', price: 70, emoji: '🫓' },
      { en: 'Garlic Naan', ur: 'گارلک نان', price: 100, emoji: '🧄' },
      { en: 'Paratha', ur: 'پراٹھا', price: 60, emoji: '🥞' },
    ],
    Drinks: [
      { en: 'Soft Drink', ur: 'کولڈ ڈرنک', price: 100, emoji: '🥤', img: 'soft-drink', optionGroups: [bottle] },
      { en: 'Mineral Water', ur: 'پانی', price: 60, emoji: '💧', optionGroups: [bottle] },
      {
        en: 'Lassi', ur: 'لسی', price: 180, emoji: '🥛', img: 'lassi',
        optionGroups: [{ id: 'taste', name: { en: 'Taste', ur: 'ذائقہ' }, kind: 'one', choices: [
          { id: 'sweet', name: { en: 'Sweet', ur: 'میٹھی' }, priceDelta: 0 },
          { id: 'salty', name: { en: 'Salty', ur: 'نمکین' }, priceDelta: 0 },
        ] }],
      },
      { en: 'Chai', ur: 'چائے', bal: 'چاہ', price: 80, emoji: '☕', img: 'chai' },
      { en: 'Fresh Lime', ur: 'فریش لائم', price: 150, emoji: '🍋' },
    ],
    Sweet: [
      { en: 'Kheer', ur: 'کھیر', price: 200, emoji: '🍮' },
      { en: 'Zarda', ur: 'زردہ', price: 300, emoji: '🍚' },
      { en: 'Gulab Jamun', ur: 'گلاب جامن', price: 180, emoji: '🍡', img: 'gulab-jamun' },
      { en: 'Ice Cream', ur: 'آئس کریم', price: 250, emoji: '🍨' },
      { en: 'Firni', ur: 'فرنی', price: 220, emoji: '🍮' },
    ],
  };

  await MenuItemModel.insertMany(
    Object.entries(items).flatMap(([category, list]) =>
      list.map(({ en, ur, bal, img, ...rest }, i) => ({
        categoryId: cat(category),
        name: { en, ur, ...(bal ? { bal } : {}) },
        imageUrl: img ? `/menu/${img}.jpg` : null,
        sortOrder: i + 1,
        ...rest,
      })),
    ),
  );

  // Deals (features.deals): sold at one price, made of dishes already on the menu.
  const dealsCat = await CategoryModel.create({ name: { en: 'Deals', ur: 'ڈیلز', bal: 'ڈیلز' }, color: '#B4373B', icon: '🎁', sortOrder: 8 });
  const idOf = async (en: string) => (await MenuItemModel.findOne({ 'name.en': en }, { _id: 1 }).lean())!._id;
  await MenuItemModel.insertMany([
    {
      categoryId: dealsCat._id,
      name: { en: 'Biryani Deal for 2', ur: 'بریانی ڈیل (دو افراد)' },
      price: 1000,
      emoji: '🎁',
      imageUrl: '/menu/chicken-biryani.jpg',
      sortOrder: 1,
      dealItems: [
        { menuItemId: await idOf('Chicken Biryani'), quantity: 2 },
        { menuItemId: await idOf('Soft Drink'), quantity: 2 },
      ],
    },
    {
      categoryId: dealsCat._id,
      name: { en: 'BBQ Platter', ur: 'باربی کیو پلیٹر' },
      price: 1400,
      emoji: '🍢',
      imageUrl: '/menu/bbq-platter.jpg',
      sortOrder: 2,
      dealItems: [
        { menuItemId: await idOf('Seekh Kabab'), quantity: 2 },
        { menuItemId: await idOf('Chicken Boti'), quantity: 1 },
        { menuItemId: await idOf('Naan'), quantity: 4 },
      ],
    },
  ]);

  await StaffModel.insertMany([
    { name: 'Ali', role: 'waiter', pinHash: hashPin('1234'), avatarColor: '#0F766E' },
    { name: 'Sara', role: 'cashier', pinHash: hashPin('2222'), avatarColor: '#9D174D' },
    { name: 'Usman', role: 'manager', pinHash: hashPin('9999'), avatarColor: '#4D7C0F' },
    { name: 'Kitchen', role: 'kitchen', pinHash: hashPin('5555'), avatarColor: '#9A3412' },
  ]);
  return true;
}
