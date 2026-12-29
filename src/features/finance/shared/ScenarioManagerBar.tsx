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
    <div className="fin-card-compact p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs fin-muted">
          <div className="w-8 h-8 rounded-xl bg-[var(--fin-primary-soft)] text-[var(--fin-primary)] flex items-center justify-center shrink-0">
            <HardDrive className="w-4 h-4" />
          </div>
          <span>
            <strong className="fin-text">Kịch bản lưu cục bộ</strong> (chỉ lưu trong <code>localStorage</code> trên thiết bị của bạn)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <input
              type="text"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder={defaultNameHint}
              aria-label="Tên kịch bản lưu cục bộ"
              className="fin-input-sm w-full sm:w-52 text-xs"
            />
            <button
              type="button"
              onClick={handleSave}
              className="fin-btn-primary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Lưu</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="fin-btn-outline inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[var(--fin-primary)]" />
            <span>Đã lưu ({scenarios.length})</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="text-xs font-semibold fin-badge-soft rounded-xl px-3.5 py-2">
          {statusMessage}
        </div>
      )}

      {isOpen && (
        <div className="pt-3 border-t border-[var(--fin-border)] space-y-2.5">
          {scenarios.length === 0 ? (
            <p className="text-xs fin-muted py-2 text-center">
              Chưa có kịch bản nào được lưu. Đặt tên và nhấn <strong className="fin-text">Lưu</strong> để lưu lại thông số hiện tại.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {scenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="fin-subcard p-3 flex items-center justify-between gap-2 hover:border-[var(--fin-primary)] transition"
                  >
                    {editingId === sc.id ? (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="fin-input-sm w-full text-xs"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameSubmit(sc.id)}
                          className="p-2 rounded-lg bg-[#006B68] text-white cursor-pointer"
                          aria-label="Lưu tên mới"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-2 rounded-lg border border-[var(--fin-border)] fin-muted cursor-pointer"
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
                          <div className="text-xs font-bold fin-text group-hover:text-[var(--fin-primary)] truncate">
                            {sc.name}
                          </div>
                          <div className="text-[10px] fin-muted tabular-nums mt-0.5">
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
                            className="p-1.5 rounded-lg fin-muted hover:text-[var(--fin-primary)] hover:bg-[var(--fin-surface)] cursor-pointer transition"
                            title="Đổi tên"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(sc.id)}
                            className="p-1.5 rounded-lg fin-muted hover:text-[#DC2626] hover:bg-[var(--fin-surface)] cursor-pointer transition"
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
                  className="text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171] hover:underline cursor-pointer"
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
