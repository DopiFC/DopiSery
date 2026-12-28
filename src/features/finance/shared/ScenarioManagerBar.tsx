import React, { useState, useEffect } from 'react';
import {
  BookmarkPlus,
  FolderOpen,
  Trash2,
  Pencil,
  Check,
  X,
  HardDrive,
  ChevronDown,
} from 'lucide-react';
import {
  ScenarioDomain,
  SavedFinanceScenario,
  listSavedScenarios,
  saveFinanceScenario,
  renameFinanceScenario,
  deleteFinanceScenario,
  clearAllFinanceScenarios,
} from '../../../services/finance/scenarioStorage';

interface ScenarioManagerBarProps<T> {
  domain: ScenarioDomain;
  currentPayload: T;
  subType?: string;
  defaultNameHint: string;
  onLoadScenario: (payload: T, subType?: string) => void;
}

export function ScenarioManagerBar<T>({
  domain,
  currentPayload,
  subType,
  defaultNameHint,
  onLoadScenario,
}: ScenarioManagerBarProps<T>) {
  const [scenarios, setScenarios] = useState<SavedFinanceScenario<T>[]>([]);
  const [scenarioName, setScenarioName] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refresh = () => {
    setScenarios(listSavedScenarios<T>(domain));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain]);

  const showTempStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleSave = () => {
    const finalName = scenarioName.trim() || defaultNameHint;
    saveFinanceScenario<T>(domain, finalName, currentPayload, { subType });
    setScenarioName('');
    refresh();
    showTempStatus(`Đã lưu kịch bản "${finalName}" vào trình duyệt.`);
  };

  const handleRenameSubmit = (id: string) => {
    if (!editingName.trim()) return;
    renameFinanceScenario(domain, id, editingName);
    setEditingId(null);
    setEditingName('');
    refresh();
    showTempStatus('Đã đổi tên kịch bản.');
  };

  const handleDelete = (id: string) => {
    deleteFinanceScenario(domain, id);
    refresh();
    showTempStatus('Đã xóa kịch bản.');
  };

  const handleClearAll = () => {
    clearAllFinanceScenarios(domain);
    refresh();
    showTempStatus('Đã xóa toàn bộ kịch bản đã lưu trên thiết bị này.');
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            <strong>Kịch bản lưu cục bộ</strong> (chỉ lưu trong <code>localStorage</code> trên thiết bị của bạn)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
            <input
              type="text"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder={defaultNameHint}
              aria-label="Tên kịch bản lưu cục bộ"
              className="w-full sm:w-48 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-[#0B132B] dark:text-white focus:border-blue-500 outline-none"
            />
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Lưu</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Đã lưu ({scenarios.length})</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 rounded-xl px-3 py-1.5">
          {statusMessage}
        </div>
      )}

      {isOpen && (
        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          {scenarios.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2 text-center">
              Chưa có kịch bản nào được lưu. Đặt tên và nhấn <strong>Lưu</strong> để lưu lại thông số hiện tại.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {scenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2"
                  >
                    {editingId === sc.id ? (
                      <div className="flex items-center gap-1 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-blue-400 text-xs text-[#0B132B] dark:text-white outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameSubmit(sc.id)}
                          className="p-1 rounded-lg bg-emerald-600 text-white cursor-pointer"
                          aria-label="Lưu tên mới"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                          aria-label="Hủy đổi tên"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onLoadScenario(sc.payload, sc.subType);
                            showTempStatus(`Đã tải kịch bản "${sc.name}".`);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer group"
                        >
                          <div className="text-xs font-bold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] truncate">
                            {sc.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {new Date(sc.updatedAt).toLocaleString('vi-VN')}
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(sc.id);
                              setEditingName(sc.name);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-700 cursor-pointer"
                            title="Đổi tên"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(sc.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-700 cursor-pointer"
                            title="Xóa kịch bản"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Xóa toàn bộ kịch bản đã lưu
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
