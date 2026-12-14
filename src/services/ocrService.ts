/**
 * Client-Side OCR Service using Tesseract.js with locally bundled worker,
 * WASM cores, and Vietnamese/English traineddata models.
 * Runs in an isolated Web Worker, reuses worker across pages,
 * forwards live progress, and supports immediate abort/termination.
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

function mapStatusToVietnamese(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('loading tesseract core')) return 'Đang nạp nhân OCR WebAssembly...';
  if (s.includes('initializing tesseract')) return 'Đang khởi tạo bộ nhận dạng...';
  if (s.includes('loading language traineddata')) return 'Đang nạp từ điển ngôn ngữ OCR...';
  if (s.includes('initializing api')) return 'Đang chuẩn bị mô hình nhận diện...';
  if (s.includes('recognizing text')) return 'Đang nhận dạng ký tự';
  return status;
}

/**
 * Creates a reusable OCR session for an entire document conversion batch.
 * Loads local worker.min.js, core WASM, and vie/eng traineddata from /DopiSery/tesseract/
 * with live progress forwarding and instant termination support.
 */
export async function createOcrSession(
  language: OcrLanguage = 'vie+eng',
  onInitProgress?: (status: string) => void,
  signal?: AbortSignal
): Promise<OcrSession> {
  let worker: Worker | null = null;
  let isTerminated = false;
  let activeRecognizeProgress: ((p: OcrProgress) => void) | null = null;

  const terminateInternal = async () => {
    if (isTerminated) return;
    isTerminated = true;
    activeRecognizeProgress = null;
    if (worker) {
      const w = worker;
      worker = null;
      try {
        await w.terminate();
      } catch (e) {
        console.warn('Error terminating OCR worker', e);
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

  const initWorker = async (): Promise<Worker> => {
    if (isTerminated || signal?.aborted) {
      throw new Error('Tác vụ OCR đã được hủy.');
    }
    if (worker) return worker;

    onInitProgress?.('Đang khởi tạo OCR WebAssembly (cục bộ)...');

    try {
      const created = await createWorker(language, 1, {
        workerPath: getAssetUrl('tesseract/worker.min.js'),
        corePath: getAssetUrl('tesseract/'),
        langPath: getAssetUrl('tesseract/lang/'),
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
          console.error('OCR Worker error:', err);
        },
      });

      if (isTerminated || signal?.aborted) {
        try {
          await created.terminate();
        } catch {
          // ignore
        }
        throw new Error('Tác vụ OCR đã được hủy.');
      }

      worker = created;
      return worker;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('hủy') || signal?.aborted) {
        throw new Error('Tác vụ OCR đã được hủy.');
      }
      throw new Error(
        `Không thể khởi tạo mô hình OCR (${language}). Vui lòng thử lại hoặc kiểm tra bộ nhớ trình duyệt. Chi tiết: ${msg}`
      );
    }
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

      const activeWorker = await initWorker();

      if (isTerminated || signal?.aborted || callSignal?.aborted) {
        throw new Error('Tác vụ OCR đã được hủy.');
      }

      const onAbort = () => {
        void terminateInternal();
      };
      callSignal?.addEventListener('abort', onAbort, { once: true });
      activeRecognizeProgress = onProgress || null;

      try {
        const ret = await activeWorker.recognize(canvas);
        if (isTerminated || signal?.aborted || callSignal?.aborted) {
          throw new Error('Tác vụ OCR đã được hủy.');
        }
        return (ret.data.text || '').normalize('NFC').trim();
      } catch (err: unknown) {
        if (isTerminated || signal?.aborted || callSignal?.aborted) {
          throw new Error('Tác vụ OCR đã được hủy.');
        }
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Nhận dạng chữ OCR thất bại: ${msg}`);
      } finally {
        activeRecognizeProgress = null;
        callSignal?.removeEventListener('abort', onAbort);
      }
    },

    terminate: terminateInternal,
    abort: terminateInternal,
  };
}

/**
 * Single-shot recognize helper for one-off tasks (e.g. single page).
 * Automatically cleans up worker after execution.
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
