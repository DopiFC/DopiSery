/**
 * Client-Side OCR Service using Tesseract.js v7 with locally bundled worker,
 * WASM cores, and Vietnamese/English traineddata models (/DopiSery/tesseract/).
 *
 * Key reliability guarantees:
 * 1. Reuses a single Web Worker across all scanned pages in a document.
 * 2. Defeats Tesseract.js v7's swallowed loadLanguage/initialize rejection bug by wiring
 *    errorHandler + initialization timeout + automatic cacheMethod:'none' retry fallback.
 * 3. Converts HTMLCanvasElement to a compressed JPEG Blob safely (with toDataURL fallback)
 *    instead of relying on Tesseract's internal canvas.toBlob() which hangs if blob is null.
 * 4. Races recognize() against AbortSignal and per-page timeout so Cancel settles in <10ms
 *    and frees memory immediately instead of leaving orphaned promises.
 */
import { createWorker, Worker } from 'tesseract.js';
import { getAssetUrl } from '../utils/assetUtils';

export interface OcrProgress {
  status: string;
  progress: number;
}

export type OcrLanguage = 'vie' | 'eng' | 'vie+eng';

export interface OcrSession {
  recognize: (
    canvas: HTMLCanvasElement,
    onProgress?: (p: OcrProgress) => void,
    signal?: AbortSignal
  ) => Promise<string>;
  terminate: () => Promise<void>;
  abort: () => Promise<void>;
}

const OCR_INIT_TIMEOUT_MS = 45_000;
const OCR_PAGE_TIMEOUT_MS = 60_000;
const OCR_CACHE_KEY = 'dopisery-ocr-cache-v3';

function mapStatusToVietnamese(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('loading tesseract core')) return 'Đang nạp nhân OCR WebAssembly...';
  if (s.includes('initializing tesseract')) return 'Đang khởi tạo bộ nhận dạng...';
  if (s.includes('loading language traineddata')) return 'Đang nạp dữ liệu ngôn ngữ OCR...';
  if (s.includes('initializing api')) return 'Đang chuẩn bị mô hình nhận diện...';
  if (s.includes('recognizing text')) return 'Đang nhận dạng ký tự';
  return status;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binStr = atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

/**
 * Safely serializes an HTMLCanvasElement to a Blob (JPEG 0.92) with a timeout and
 * synchronous toDataURL fallback so null-blob browser quirks never hang OCR.
 */
async function serializeCanvasForOcr(canvas: HTMLCanvasElement): Promise<Blob | Uint8Array> {
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, 4000);

      try {
        canvas.toBlob(
          (b) => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              resolve(b);
            }
          },
          'image/jpeg',
          0.92
        );
      } catch {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      }
    });

    if (blob && blob.size > 0) {
      return blob;
    }
  }

  // Fallback to synchronous dataURL decoding
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  return dataUrlToUint8Array(dataUrl);
}

function makeAbortRace(
  signals: Array<AbortSignal | undefined>,
  onAborted: () => void
): { promise: Promise<never>; cleanup: () => void } {
  const cleanups: Array<() => void> = [];
  const promise = new Promise<never>((_, reject) => {
    for (const sig of signals) {
      if (!sig) continue;
      if (sig.aborted) {
        onAborted();
        reject(new Error('Tác vụ OCR đã được hủy.'));
        return;
      }
      const handler = () => {
        onAborted();
        reject(new Error('Tác vụ OCR đã được hủy.'));
      };
      sig.addEventListener('abort', handler, { once: true });
      cleanups.push(() => sig.removeEventListener('abort', handler));
    }
  });

  return {
    promise,
    cleanup: () => {
      for (const fn of cleanups) fn();
    },
  };
}

/**
 * Creates a reusable OCR session for an entire document conversion batch.
 */
export async function createOcrSession(
  language: OcrLanguage = 'vie+eng',
  onInitProgress?: (status: string) => void,
  signal?: AbortSignal
): Promise<OcrSession> {
  let worker: Worker | null = null;
  let initPromise: Promise<Worker> | null = null;
  let isTerminated = false;
  let activeRecognizeProgress: ((p: OcrProgress) => void) | null = null;
  let activeErrorReject: ((err: Error) => void) | null = null;

  const terminateInternal = async () => {
    if (isTerminated) return;
    isTerminated = true;
    activeRecognizeProgress = null;
    if (activeErrorReject) {
      activeErrorReject(new Error('Tác vụ OCR đã được hủy.'));
      activeErrorReject = null;
    }
    if (worker) {
      const w = worker;
      worker = null;
      try {
        await w.terminate();
      } catch {
        // ignore termination errors
      }
    }
  };

  if (signal) {
    if (signal.aborted) {
      throw new Error('Tác vụ OCR đã được hủy.');
    }
    signal.addEventListener(
      'abort',
      () => {
        void terminateInternal();
      },
      { once: true }
    );
  }

  const spawnConfiguredWorker = async (cacheMethod: 'write' | 'none'): Promise<Worker> => {
    let initTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const workerErrorPromise = new Promise<never>((_, reject) => {
      activeErrorReject = (err: Error) => reject(err);
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      initTimeoutId = setTimeout(() => {
        reject(
          new Error(
            `Quá thời gian khởi tạo bộ nhận dạng OCR (${language}) sau ${Math.round(
              OCR_INIT_TIMEOUT_MS / 1000
            )} giây.`
          )
        );
      }, OCR_INIT_TIMEOUT_MS);
    });

    const abortRace = makeAbortRace([signal], () => {
      void terminateInternal();
    });

    try {
      const createPromise = createWorker(language, 1, {
        workerPath: getAssetUrl('tesseract/worker.min.js'),
        corePath: getAssetUrl('tesseract/'),
        langPath: getAssetUrl('tesseract/lang/'),
        cachePath: OCR_CACHE_KEY,
        cacheMethod,
        workerBlobURL: false,
        logger: (m) => {
          if (isTerminated) return;
          const label = m.status ? mapStatusToVietnamese(m.status) : 'Đang xử lý OCR...';
          const progress = typeof m.progress === 'number' ? m.progress : 0;

          if (activeRecognizeProgress) {
            activeRecognizeProgress({
              status: `${label} (${Math.round(progress * 100)}%)`,
              progress,
            });
          } else {
            onInitProgress?.(label);
          }
        },
        errorHandler: (err) => {
          const errMsg = err instanceof Error ? err.message : String(err);
          if (activeErrorReject) {
            activeErrorReject(new Error(errMsg));
          }
        },
      });

      const created = await Promise.race([
        createPromise,
        workerErrorPromise,
        timeoutPromise,
        abortRace.promise,
      ]);

      if (isTerminated || signal?.aborted) {
        try {
          await created.terminate();
        } catch {
          // ignore
        }
        throw new Error('Tác vụ OCR đã được hủy.');
      }

      return created;
    } finally {
      if (initTimeoutId) clearTimeout(initTimeoutId);
      abortRace.cleanup();
      activeErrorReject = null;
    }
  };

  const ensureWorker = async (): Promise<Worker> => {
    if (isTerminated || signal?.aborted) {
      throw new Error('Tác vụ OCR đã được hủy.');
    }
    if (worker) return worker;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      onInitProgress?.('Đang khởi tạo OCR WebAssembly (dữ liệu tiếng Việt & Anh cục bộ)...');
      try {
        const created = await spawnConfiguredWorker('write');
        worker = created;
        return created;
      } catch (firstErr: unknown) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        if (isTerminated || signal?.aborted || firstMsg.includes('hủy')) {
          throw new Error('Tác vụ OCR đã được hủy.');
        }

        // Retry once bypassing IndexedDB cache (fixes Private Browsing / stale IndexedDB traineddata)
        onInitProgress?.('Đang nạp trực tiếp dữ liệu ngôn ngữ OCR không qua bộ nhớ đệm...');
        try {
          const fallbackWorker = await spawnConfiguredWorker('none');
          worker = fallbackWorker;
          return fallbackWorker;
        } catch (secondErr: unknown) {
          const msg = secondErr instanceof Error ? secondErr.message : String(secondErr);
          if (isTerminated || signal?.aborted || msg.includes('hủy')) {
            throw new Error('Tác vụ OCR đã được hủy.');
          }
          throw new Error(
            `Không thể nạp mô hình ngôn ngữ OCR (${language}). Vui lòng kiểm tra kết nối tải tệp ngôn ngữ hoặc thử lại. Chi tiết: ${msg}`
          );
        }
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  };

  return {
    recognize: async (
      canvas: HTMLCanvasElement,
      onProgress?: (p: OcrProgress) => void,
      callSignal?: AbortSignal
    ) => {
      if (isTerminated || signal?.aborted || callSignal?.aborted) {
        throw new Error('Tác vụ OCR đã được hủy.');
      }

      const activeWorker = await ensureWorker();

      if (isTerminated || signal?.aborted || callSignal?.aborted) {
        throw new Error('Tác vụ OCR đã được hủy.');
      }

      const imageInput = await serializeCanvasForOcr(canvas);

      if (isTerminated || signal?.aborted || callSignal?.aborted) {
        throw new Error('Tác vụ OCR đã được hủy.');
      }

      let pageTimeoutId: ReturnType<typeof setTimeout> | null = null;
      const workerErrPromise = new Promise<never>((_, reject) => {
        activeErrorReject = (err: Error) => reject(err);
      });

      const pageTimeoutPromise = new Promise<never>((_, reject) => {
        pageTimeoutId = setTimeout(() => {
          // Terminate hung worker so subsequent pages or retries start fresh
          if (worker) {
            const stale = worker;
            worker = null;
            void stale.terminate().catch(() => undefined);
          }
          reject(
            new Error(
              `Quá thời gian nhận dạng OCR trang này (${Math.round(OCR_PAGE_TIMEOUT_MS / 1000)} giây).`
            )
          );
        }, OCR_PAGE_TIMEOUT_MS);
      });

      const abortRace = makeAbortRace([signal, callSignal], () => {
        void terminateInternal();
      });

      activeRecognizeProgress = onProgress || null;

      try {
        const ret = await Promise.race([
          activeWorker.recognize(imageInput as unknown as HTMLCanvasElement),
          workerErrPromise,
          pageTimeoutPromise,
          abortRace.promise,
        ]);

        if (isTerminated || signal?.aborted || callSignal?.aborted) {
          throw new Error('Tác vụ OCR đã được hủy.');
        }

        return (ret.data.text || '').normalize('NFC').trim();
      } catch (err: unknown) {
        if (isTerminated || signal?.aborted || callSignal?.aborted) {
          throw new Error('Tác vụ OCR đã được hủy.');
        }
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('hủy')) {
          throw new Error('Tác vụ OCR đã được hủy.');
        }
        throw new Error(`Nhận dạng chữ OCR thất bại: ${msg}`);
      } finally {
        if (pageTimeoutId) clearTimeout(pageTimeoutId);
        abortRace.cleanup();
        activeRecognizeProgress = null;
        activeErrorReject = null;
      }
    },

    terminate: terminateInternal,
    abort: terminateInternal,
  };
}

/**
 * Single-shot recognize helper for one-off tasks.
 */
export async function recognizeTextFromCanvas(
  canvas: HTMLCanvasElement,
  language: OcrLanguage = 'vie+eng',
  onProgress?: (progress: OcrProgress) => void,
  signal?: AbortSignal
): Promise<string> {
  const session = await createOcrSession(
    language,
    (msg) => {
      onProgress?.({ status: msg, progress: 0.1 });
    },
    signal
  );

  try {
    return await session.recognize(canvas, onProgress, signal);
  } finally {
    await session.terminate();
  }
}
