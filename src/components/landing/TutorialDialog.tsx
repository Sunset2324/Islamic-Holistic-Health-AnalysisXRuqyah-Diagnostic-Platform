import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { TUTORIAL_STEPS } from '@/data/tutorial';

interface TutorialDialogProps {
  open: boolean;
  onClose: () => void;
  /** Tombol di langkah terakhir: tutup tutorial lalu mulai analisis. */
  onStart: () => void;
}

/** Tutorial bergambar: satu langkah per layar, tombol Sebelumnya/Berikutnya, Esc untuk menutup, panah kiri/kanan untuk pindah. */
export default function TutorialDialog({ open, onClose, onStart }: TutorialDialogProps) {
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const total = TUTORIAL_STEPS.length;
  const step = TUTORIAL_STEPS[index];
  const isFirst = index === 0;
  const isLast = index === total - 1;

  const go = useCallback((delta: number) => setIndex((i) => Math.min(total - 1, Math.max(0, i + delta))), [total]);

  // Halaman di belakang tidak ikut tergulir; fokus kembali ke tombol pembuka saat ditutup.
  // Kembali ke langkah 1 setelah ditutup, supaya saat dibuka lagi tidak sempat tampil langkah lama.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    nextRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
      setIndex(0);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') go(1);
      else if (event.key === 'ArrowLeft') go(-1);
      else if (event.key === 'Tab') {
        // Jaga fokus tetap di dalam dialog.
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, go]);

  // Muat gambar berikutnya lebih dulu agar perpindahan langkah tidak berkedip.
  useEffect(() => {
    if (!open || isLast) return;
    const img = new Image();
    img.src = TUTORIAL_STEPS[index + 1].image;
  }, [open, index, isLast]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/60 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        className="flex max-h-[100dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-lavender-100 px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-lavender-700">
            Tutorial mengisi · Langkah {index + 1} dari {total}
          </p>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-stone-500 hover:bg-stone-100" aria-label="Tutup tutorial">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="bg-lavender-50 px-6 pt-4">
            <img
              key={step.image}
              src={step.image}
              alt={`Contoh layar: ${step.title}`}
              width={780}
              height={1560}
              className="mx-auto block h-auto max-h-[52dvh] w-auto rounded-t-2xl shadow-[0_10px_30px_-12px_rgba(100,67,185,0.35)] ring-1 ring-lavender-100"
            />
          </div>
          <div className="space-y-2 px-5 py-4">
            <h2 id="tutorial-title" className="text-lg font-bold leading-[1.3] text-stone-900">
              {index + 1}. {step.title}
            </h2>
            <p className="text-sm leading-[1.6] text-stone-600" aria-live="polite">
              {step.body}
            </p>
            <p className="text-xs text-stone-400">Gambar contoh dengan nama Fulan, bukan data pasien.</p>
          </div>
        </div>

        <div className="border-t border-lavender-100 px-5 py-3">
          <div className="mb-3 flex justify-center gap-1.5" aria-hidden>
            {TUTORIAL_STEPS.map((s, i) => (
              <span key={s.image} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-mint-600' : 'w-1.5 bg-lavender-200'}`} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => go(-1)} disabled={isFirst} className="btn-soft">
              <ArrowLeft className="h-4 w-4" />
              Sebelumnya
            </button>
            {/* Satu tombol yang sama (bukan dua elemen) supaya fokus keyboard tidak hilang saat sampai di langkah terakhir. */}
            <button
              ref={nextRef}
              type="button"
              onClick={() => {
                if (!isLast) return go(1);
                onClose();
                onStart();
              }}
              className="btn-mint"
            >
              {isLast ? 'Mulai Analisis' : 'Berikutnya'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
