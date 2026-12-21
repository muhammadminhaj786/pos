import type { CategoryInput, MenuImport, MenuImportResult, MenuItemInput, MenuItemPatch, StaffInput, StaffPatch } from '@pos/shared/schemas';
import { api } from '@/lib/api-client';
import type { AdminStaff, Category, CreditCustomer, CreditEntry, DayClose, DayCloseStatus, MenuItem, Summary, UnsentInvoice } from '../types';

// ── Menu ───────────────────────────────────────────────
export const listCategories = () => api<Category[]>('/menu/categories');
export const listItems = () => api<MenuItem[]>('/menu/items');

export const createCategory = (body: Omit<CategoryInput, 'sortOrder'> & { sortOrder?: number }) =>
  api<Category>('/menu/categories', { method: 'POST', body });
export const updateCategory = (id: string, body: Partial<CategoryInput>) =>
  api<Category>(`/menu/categories/${id}`, { method: 'PATCH', body });
export const deleteCategory = (id: string) => api<unknown>(`/menu/categories/${id}`, { method: 'DELETE' });

/** Stock is not part of the item form: it changes with every order, so it has its own atomic endpoint. */
export type ItemDraft = Omit<MenuItemInput, 'sortOrder' | 'imageUrl' | 'stock'> & { imageUrl?: string | null };
export const createItem = (body: ItemDraft) => api<MenuItem>('/menu/items', { method: 'POST', body });
export const updateItem = (id: string, body: MenuItemPatch) => api<MenuItem>(`/menu/items/${id}`, { method: 'PATCH', body });
export const deleteItem = (id: string) => api<unknown>(`/menu/items/${id}`, { method: 'DELETE' });
export const setAvailable = (id: string, isAvailable: boolean) =>
  api<MenuItem>(`/menu/items/${id}/availability`, { method: 'POST', body: { isAvailable } });

/** Menu photo import: the checked rows in one request (new groups, new dishes, new prices). */
export const importMenu = (body: MenuImport) => api<MenuImportResult>('/menu/import', { method: 'POST', body });

/** set: a number, or null to stop counting. */
export const setStock = (id: string, set: number | null) => api<MenuItem>(`/menu/items/${id}/stock`, { method: 'POST', body: { set } });

// ── Staff ──────────────────────────────────────────────
export const listStaff = () => api<AdminStaff[]>('/staff/all');
export const createStaff = (body: StaffInput) => api<AdminStaff>('/staff', { method: 'POST', body });
export const updateStaff = (id: string, body: StaffPatch) => api<AdminStaff>(`/staff/${id}`, { method: 'PATCH', body });

// ── Reports and closing the day ────────────────────────
export const getSummary = (date: string) => api<Summary>(`/reports/summary?date=${date}`);
/** A span of business days, e.g. a whole month. */
export const getSpanSummary = (from: string, to: string) => api<Summary>(`/reports/summary?from=${from}&to=${to}`);
export const getDayClose = (date: string) => api<DayCloseStatus>(`/reports/day-close?date=${date}`);
export const listDayCloses = () => api<DayClose[]>('/reports/day-closes');
export const closeDay = (body: { date: string; openingCash: number; countedCash: number; note?: string; closeWithOpenOrders: boolean }) =>
  api<DayClose>('/reports/day-close', { method: 'POST', body });

// ── Udhar (credit) ─────────────────────────────────────
export const listCreditAccounts = () => api<{ totalOwed: number; customers: CreditCustomer[] }>('/credit/customers');
export const getLedger = (id: string) => api<{ customer: CreditCustomer; entries: CreditEntry[] }>(`/credit/customers/${id}`);
export const receiveCredit = (id: string, body: { amount: number; method: 'cash' | 'card' | 'bank' | 'wallet'; note?: string }) =>
  api<unknown>(`/credit/customers/${id}/payments`, { method: 'POST', body });
export const setCreditLimit = (id: string, creditLimit: number) =>
  api<CreditCustomer>(`/credit/customers/${id}/limit`, { method: 'POST', body: { creditLimit } });
export const adjustCredit = (id: string, body: { amount: number; note: string }) =>
  api<unknown>(`/credit/customers/${id}/adjust`, { method: 'POST', body });
/** Find any customer (to give them an udhar limit the first time). */
export const searchCustomers = (q: string) => api<CreditCustomer[]>(`/customers?q=${encodeURIComponent(q)}`);

/** Tax authority invoices (features.taxIntegration). */
export const listUnsentInvoices = () => api<UnsentInvoice[]>('/fiscal/unsent');
export const retryInvoice = (orderId: string) => api<unknown>(`/fiscal/orders/${orderId}/retry`, { method: 'POST' });
