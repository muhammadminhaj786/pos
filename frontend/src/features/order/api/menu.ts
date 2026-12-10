import type { Category, MenuItem } from '@pos/shared/schemas';
import { api } from '@/lib/api-client';
import type { Menu } from '../types';

/** Server-side: the whole menu in two requests (a restaurant menu is small). */
export async function getMenu(): Promise<Menu> {
  const [categories, items] = await Promise.all([api<Category[]>('/menu/categories'), api<MenuItem[]>('/menu/items')]);
  return { categories, items };
}
