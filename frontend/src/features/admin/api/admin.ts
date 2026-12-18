import type { CategoryInput, MenuItemInput, MenuItemPatch, StaffInput, StaffPatch } from '@pos/shared/schemas';
import { api } from '@/lib/api-client';
import type { AdminStaff, Category, MenuItem } from '../types';

// ── Menu ───────────────────────────────────────────────
export const listCategories = () => api<Category[]>('/menu/categories');
export const listItems = () => api<MenuItem[]>('/menu/items');

export const createCategory = (body: Omit<CategoryInput, 'sortOrder'> & { sortOrder?: number }) =>
  api<Category>('/menu/categories', { method: 'POST', body });
export const updateCategory = (id: string, body: Partial<CategoryInput>) =>
  api<Category>(`/menu/categories/${id}`, { method: 'PATCH', body });
export const deleteCategory = (id: string) => api<unknown>(`/menu/categories/${id}`, { method: 'DELETE' });

export type ItemDraft = Omit<MenuItemInput, 'sortOrder' | 'imageUrl'> & { imageUrl?: string | null };
export const createItem = (body: ItemDraft) => api<MenuItem>('/menu/items', { method: 'POST', body });
export const updateItem = (id: string, body: MenuItemPatch) => api<MenuItem>(`/menu/items/${id}`, { method: 'PATCH', body });
export const deleteItem = (id: string) => api<unknown>(`/menu/items/${id}`, { method: 'DELETE' });
export const setAvailable = (id: string, isAvailable: boolean) =>
  api<MenuItem>(`/menu/items/${id}/availability`, { method: 'POST', body: { isAvailable } });

// ── Staff ──────────────────────────────────────────────
export const listStaff = () => api<AdminStaff[]>('/staff/all');
export const createStaff = (body: StaffInput) => api<AdminStaff>('/staff', { method: 'POST', body });
export const updateStaff = (id: string, body: StaffPatch) => api<AdminStaff>(`/staff/${id}`, { method: 'PATCH', body });
