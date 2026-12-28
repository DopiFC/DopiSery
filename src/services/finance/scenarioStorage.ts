/**
 * Local-only Scenario Persistence Service (localStorage on user's device).
 * Never transmits financial inputs externally; supports Save, Rename, Delete, and Clear All.
 */

export type ScenarioDomain = 'loan' | 'investment';

export interface SavedFinanceScenario<T = unknown> {
  id: string;
  domain: ScenarioDomain;
  name: string;
  subType?: string;
  createdAt: string;
  updatedAt: string;
  payload: T;
}

const STORAGE_KEYS: Record<ScenarioDomain, string> = {
  loan: 'dopisery_finance_loan_scenarios_v1',
  investment: 'dopisery_finance_investment_scenarios_v1',
};

function readRawList<T>(domain: ScenarioDomain): SavedFinanceScenario<T>[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[domain]);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedFinanceScenario<T>[]) : [];
  } catch {
    return [];
  }
}

function writeRawList<T>(domain: ScenarioDomain, items: SavedFinanceScenario<T>[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.setItem(STORAGE_KEYS[domain], JSON.stringify(items));
}

export function listSavedScenarios<T = unknown>(domain: ScenarioDomain): SavedFinanceScenario<T>[] {
  return readRawList<T>(domain).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function saveFinanceScenario<T>(
  domain: ScenarioDomain,
  name: string,
  payload: T,
  options: { existingId?: string; subType?: string } = {}
): SavedFinanceScenario<T> {
  const list = readRawList<T>(domain);
  const nowIso = new Date().toISOString();
  const cleanName = name.trim() || `Kịch bản ${new Date().toLocaleDateString('vi-VN')}`;

  if (options.existingId) {
    const idx = list.findIndex((item) => item.id === options.existingId);
    if (idx !== -1) {
      const updated: SavedFinanceScenario<T> = {
        ...list[idx],
        name: cleanName,
        subType: options.subType ?? list[idx].subType,
        updatedAt: nowIso,
        payload,
      };
      list[idx] = updated;
      writeRawList(domain, list);
      return updated;
    }
  }

  const created: SavedFinanceScenario<T> = {
    id: `sc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    domain,
    name: cleanName,
    subType: options.subType,
    createdAt: nowIso,
    updatedAt: nowIso,
    payload,
  };
  list.unshift(created);
  // Keep up to 30 local scenarios per domain
  writeRawList(domain, list.slice(0, 30));
  return created;
}

export function renameFinanceScenario(
  domain: ScenarioDomain,
  id: string,
  newName: string
): void {
  const list = readRawList(domain);
  const idx = list.findIndex((s) => s.id === id);
  if (idx === -1) return;
  list[idx] = {
    ...list[idx],
    name: newName.trim() || list[idx].name,
    updatedAt: new Date().toISOString(),
  };
  writeRawList(domain, list);
}

export function deleteFinanceScenario(domain: ScenarioDomain, id: string): void {
  const list = readRawList(domain).filter((s) => s.id !== id);
  writeRawList(domain, list);
}

export function clearAllFinanceScenarios(domain?: ScenarioDomain): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (domain) {
    window.localStorage.removeItem(STORAGE_KEYS[domain]);
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.loan);
    window.localStorage.removeItem(STORAGE_KEYS.investment);
  }
}
