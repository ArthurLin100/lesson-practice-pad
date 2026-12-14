import React, { useState } from 'react';
import type { GeminiSettings } from '../types/quiz';
import { exportAiPoolAsJsonBlob, loadAiCachedPool } from '../services/storage';

interface ApiKeyModalProps {
  open: boolean;
  settings: GeminiSettings;
  onSave: (next: GeminiSettings) => void;
  onClose: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  open,
  settings,
  onSave,
  onClose,
}) => {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState<GeminiSettings['model']>(settings.model);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const cachedCount = loadAiCachedPool().length;
  const shareUrl =
    typeof window !== 'undefined' && apiKey.trim()
      ? `${window.location.origin}${window.location.pathname}#key=${encodeURIComponent(apiKey.trim())}`
      : '';

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCachedPool = () => {
    const json = exportAiPoolAsJsonBlob();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-cached-questions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">⚙️ Gemini API 與本機題庫設定</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-slate-500">
          純前端架構：API Key 只儲存在這台裝置的瀏覽器 <code className="rounded bg-slate-100 px-1">localStorage</code>，絕不會上傳到 GitHub。若只使用綠色「⚡ 秒出練習題（0 Token）」，甚至不需設定金鑰即可無限刷題！
        </p>

        <label className="mb-1.5 block text-xs font-bold text-slate-700">
          Gemini API Key（可由 Google AI Studio 免費申請）
        </label>
        <input
          type="search"
          name="gemini_token_local"
          autoComplete="off"
          spellCheck={false}
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
          style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="貼上從 Google AI Studio 複製的 API Key"
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />

        <label className="mb-1.5 block text-xs font-bold text-slate-700">預設出題模型</label>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value as GeminiSettings['model'])}
          className="mb-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="gemini-3.5-flash-lite">
            gemini-3.5-flash-lite（預設推薦：速度最快、免費額度最高、最省 Token）
          </option>
          <option value="gemini-3.8-flash">
            gemini-3.8-flash（均衡穩定：適合一般各科綜合命題）
          </option>
          <option value="gemini-4-hydrogen">
            gemini-4-hydrogen（Gemini 4 輕快版：推理力更強）
          </option>
          <option value="gemini-4-neon">
            gemini-4-neon（Gemini 4 進階版：適合五年級高難度素養應用題）
          </option>
        </select>

        {shareUrl && (
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                📱 傳到小孩平板免打字書籤（點開自動存入並抹除網址）
              </span>
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="shrink-0 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {copied ? '✔ 已複製' : '複製連結'}
              </button>
            </div>
            <div className="mt-1.5 truncate font-mono text-[11px] text-slate-500">{shareUrl}</div>
          </div>
        )}

        <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div>
            <div className="text-xs font-bold text-emerald-900">
              📦 本機已快取 AI 題目：{cachedCount} 題
            </div>
            <div className="text-[11px] text-emerald-700">
              AI 出過的新題會自動留在本機重用，也可匯出 JSON 備份回 GitHub
            </div>
          </div>
          {cachedCount > 0 && (
            <button
              type="button"
              onClick={handleDownloadCachedPool}
              className="shrink-0 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              匯出 JSON
            </button>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({ apiKey: apiKey.trim(), model });
              onClose();
            }}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            儲存設定
          </button>
        </div>
      </div>
    </div>
  );
};
