import { useState } from 'react';
import { Copy, Mail, UserRound } from 'lucide-react';
import type { Answers, Assessment } from '@/lib/Hhs';
import { buildResultMailto, buildResultSummary } from '@/lib/resultEmail';
import { GENDER_LABELS, hasContact, isGender, type PatientIntake } from '@/types/intake';

interface PatientDataCardProps {
  patient: PatientIntake;
  assessment: Assessment;
  answers: Answers;
  assessmentDate: Date;
  onEdit: () => void;
}

export default function PatientDataCard({ patient, assessment, answers, assessmentDate, onEdit }: PatientDataCardProps) {
  const [copied, setCopied] = useState(false);
  const summary = buildResultSummary(patient.name, assessment, answers, assessmentDate);
  const rows: [string, string][] = [
    ['Nama', patient.name],
    ['Jenis kelamin', isGender(patient.gender) ? GENDER_LABELS[patient.gender] : ''],
    ['Usia', `${patient.age} tahun`],
    ['Email', patient.email ?? ''],
    ['Nomor telepon', patient.phone ?? ''],
  ];

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* penyalinan bisa diblokir browser */
    }
  }

  return (
    <section className="soft-card space-y-4 p-6" aria-label="Data Anda">
      <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
        <UserRound className="h-5 w-5 text-mint-700" aria-hidden /> Data Anda
      </h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-stone-500">{label}</dt>
            <dd className="break-words font-medium text-stone-900">{value || 'Belum diisi'}</dd>
          </div>
        ))}
      </dl>
      {hasContact(patient) ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <a href={buildResultMailto(patient.email, summary)} className="btn-mint">
              <Mail className="h-4 w-4" aria-hidden /> Kirim ringkasan ke email saya
            </a>
            <button type="button" onClick={() => void copySummary()} className="inline-flex items-center gap-2 text-sm font-medium text-mint-800 underline underline-offset-2">
              <Copy className="h-4 w-4" aria-hidden /> {copied ? 'Tersalin' : 'Salin ringkasan'}
            </button>
          </div>
          <p className="text-xs leading-[1.5] text-stone-500">
            Aplikasi email Anda akan terbuka dengan ringkasan skor; tekan kirim di sana. Kami tidak mengirim email dari
            server. Bila tidak ada yang terbuka, salin ringkasan lalu tempel ke email Anda.
          </p>
        </div>
      ) : (
        <button type="button" onClick={onEdit} className="btn-mint">
          Lengkapi email dan nomor telepon
        </button>
      )}
    </section>
  );
}
