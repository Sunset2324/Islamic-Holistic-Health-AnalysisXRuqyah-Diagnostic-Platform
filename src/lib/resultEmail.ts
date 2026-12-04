import { ASSESSMENT_PERIOD_LABEL } from '@/config';
import { PILLARS } from '@/data/pillars';
import { lowIndicators, type Answers, type Assessment } from '@/lib/Hhs';

/**
 * Salinan hasil sementara untuk email pasien sendiri. Disusun di perangkat dan dibuka di aplikasi email pasien
 * (mailto:), sehingga tidak melewati server atau pihak ketiga mana pun dari kita.
 * Sengaja TIDAK memuat keluhan, riwayat medis, catatan, tag, kondisi ruqyah, nomor telepon, atau kode konsultasi:
 * email bisa dibaca orang lain yang memegang akunnya.
 */
const SUBJECT = 'Salinan hasil sementara My Herbalis';

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' });

export function buildResultSummary(name: string, assessment: Assessment, answers: Answers, date: Date): string {
  const lines = [`Assalamu'alaikum, ${name}.`, '', `Hasil sementara ${dateFormat.format(date)} (periode ${ASSESSMENT_PERIOD_LABEL}).`];
  lines.push(
    assessment.hhs100Display === null
      ? 'Skor total belum dihitung karena jawaban belum lengkap.'
      : `Skor total: ${assessment.hhs100Display}/100 (${assessment.category})`,
    '',
    'Empat pilar:',
  );
  for (const pillar of PILLARS) {
    const score = assessment.pillars[pillar.id].display;
    lines.push(`- ${pillar.label}: ${score === null ? 'belum lengkap' : `${score}/100`}`);
  }
  const low = lowIndicators(answers);
  if (low.length > 0) {
    lines.push('', 'Perlu perhatian:');
    for (const { indicator, score } of low) lines.push(`- ${indicator.title} (skor ${score}/5)`);
  }
  lines.push('', 'Ini bukan diagnosis medis, psikologis, maupun spiritual.');
  return lines.join('\n');
}

export function buildResultMailto(email: string, summary: string): string {
  const to = encodeURIComponent(email).replace('%40', '@');
  return `mailto:${to}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(summary.replace(/\n/g, '\r\n'))}`;
}
