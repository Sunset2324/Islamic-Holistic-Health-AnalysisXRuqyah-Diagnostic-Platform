import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  createSubmission,
  deleteSubmission,
  getSubmission,
  issueAccessCode,
  updateSubmission,
  type ApiErrorKind,
  type IssuedCode,
  type StoredSubmission,
  type SubmissionPayload,
} from '@/lib/api';
import { clearSaved, daysLeft, loadSaved, writeSaved, type SavedSubmission } from '@/lib/savedSubmission';

export type SaveStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; expiresAt: string | null; rememberedOnDevice: boolean }
  /** Gagal menyimpan; hasil di layar tetap bisa dipakai. */
  | { kind: 'error'; error: ApiErrorKind }
  /** Data tersimpan tidak bisa diubah lagi (berakhir, dikunci konsultan, atau tidak ditemukan). */
  | { kind: 'blocked' }
  | { kind: 'deleted' };

/** Keadaan data tersimpan di perangkat ini, dipakai halaman awal. */
export type RestoreState =
  | { kind: 'checking' }
  | { kind: 'none' }
  | { kind: 'available'; daysLeft: number | null; locked: boolean }
  | { kind: 'ended' }
  | { kind: 'unreachable' };

export function useSubmission() {
  const [saved, setSaved] = useState<SavedSubmission | null>(() => loadSaved());
  const [restore, setRestore] = useState<RestoreState>(() => (loadSaved() ? { kind: 'checking' } : { kind: 'none' }));
  const [status, setStatus] = useState<SaveStatus>({ kind: 'idle' });
  const [code, setCode] = useState<IssuedCode | null>(null);
  const [codeError, setCodeError] = useState<ApiErrorKind | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const restored = useRef<StoredSubmission | null>(null);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  /** Naik setiap pengisian berganti; jawaban server untuk pengisian sebelumnya diabaikan. */
  const session = useRef(0);

  // Periksa data tersimpan sekali saat aplikasi dibuka.
  useEffect(() => {
    const current = savedRef.current;
    if (!current) return;
    let cancelled = false;
    getSubmission(current.id, current.editToken)
      .then((data) => {
        if (cancelled) return;
        restored.current = data;
        setRestore({ kind: 'available', daysLeft: daysLeft(data.expiresAt), locked: data.status !== 'draft' });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.kind === 'not_found') {
          clearSaved();
          setSaved(null);
          setRestore({ kind: 'ended' });
        } else {
          setRestore({ kind: 'unreachable' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const remember = useCallback((next: SavedSubmission) => {
    const ok = writeSaved(next);
    setSaved(next);
    return ok;
  }, []);

  /** Mengambil data yang sudah dipulihkan (sekali pakai). */
  const takeRestored = useCallback((): StoredSubmission | null => {
    const data = restored.current;
    if (data) {
      // Kembali ke data lama: pasang lagi tokennya (bisa sudah dilepas oleh startNew).
      session.current += 1;
      const stored = loadSaved();
      savedRef.current = stored;
      setSaved(stored);
      setCode(null);
      setStatus(
        data.status === 'draft'
          ? { kind: 'saved', expiresAt: data.expiresAt, rememberedOnDevice: true }
          : { kind: 'blocked' },
      );
    }
    return data;
  }, []);

  /**
   * Mulai pengisian baru. Data sebelumnya TIDAK boleh ikut ditimpa atau dihapus, walau namanya sama: token lama
   * dilepas dari memori sehingga penyimpanan berikutnya membuat data baru. Token di perangkat baru diganti
   * setelah data baru benar-benar tersimpan.
   */
  const startNew = useCallback(() => {
    session.current += 1;
    savedRef.current = null;
    setSaved(null);
    setCode(null);
    setCodeError(null);
    setStatus({ kind: 'idle' });
  }, []);

  const save = useCallback(
    async (build: () => SubmissionPayload, options: { asNew?: boolean } = {}) => {
      setStatus({ kind: 'saving' });
      const mine = session.current;
      try {
        const payload = build();
        const current = options.asNew ? null : savedRef.current;
        if (options.asNew) {
          clearSaved();
          setSaved(null);
          setCode(null);
        }
        if (current) {
          await updateSubmission(current.id, current.editToken, payload);
          if (mine !== session.current) return;
          setStatus({ kind: 'saved', expiresAt: current.expiresAt, rememberedOnDevice: true });
        } else {
          const created = await createSubmission(payload);
          if (mine !== session.current) return;
          const ok = remember({ id: created.id, editToken: created.editToken, expiresAt: created.expiresAt });
          setStatus({ kind: 'saved', expiresAt: created.expiresAt, rememberedOnDevice: ok });
        }
        // Salinan yang dimuat saat aplikasi dibuka sudah usang; jangan ditawarkan lagi di halaman awal.
        restored.current = null;
        setRestore({ kind: 'none' });
      } catch (err) {
        if (mine !== session.current) return;
        const kind = err instanceof ApiError ? err.kind : 'server';
        setStatus(kind === 'not_found' ? { kind: 'blocked' } : { kind: 'error', error: kind });
      }
    },
    [remember],
  );

  /** Menerbitkan kode baru (kode lama dicabut). Mengembalikan kodenya, atau null bila gagal. */
  const requestCode = useCallback(async (): Promise<string | null> => {
    const current = savedRef.current;
    if (!current) return null;
    setCodeBusy(true);
    setCodeError(null);
    const mine = session.current;
    try {
      const issued = await issueAccessCode(current.id, current.editToken);
      if (mine !== session.current) return null;
      setCode(issued);
      return issued.code;
    } catch (err) {
      if (mine !== session.current) return null;
      const kind = err instanceof ApiError ? err.kind : 'server';
      if (kind === 'not_found') setStatus({ kind: 'blocked' });
      else setCodeError(kind);
      return null;
    } finally {
      setCodeBusy(false);
    }
  }, []);

  /** Hapus data di server atas permintaan pasien. Token lokal ikut dihapus hanya bila server sudah menjawab. */
  const remove = useCallback(async (): Promise<boolean> => {
    const current = savedRef.current;
    if (!current) return true;
    try {
      await deleteSubmission(current.id, current.editToken);
    } catch (err) {
      // 404 berarti data memang sudah tidak ada/terkunci di server; token lokal tidak berguna lagi.
      if (!(err instanceof ApiError && err.kind === 'not_found')) {
        setStatus({ kind: 'error', error: err instanceof ApiError ? err.kind : 'server' });
        return false;
      }
    }
    clearSaved();
    setSaved(null);
    setCode(null);
    setStatus({ kind: 'deleted' });
    setRestore({ kind: 'none' });
    restored.current = null;
    return true;
  }, []);

  return { saved, restore, status, code, codeError, codeBusy, startNew, save, requestCode, remove, takeRestored };
}

export type SubmissionApi = ReturnType<typeof useSubmission>;
