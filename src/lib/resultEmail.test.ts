import { describe, expect, it } from 'vitest';
import { INDICATORS } from '@/data/indicators';
import { computeAssessment, type Answers } from '@/lib/Hhs';
import { buildResultMailto, buildResultSummary } from '@/lib/resultEmail';

const answers: Answers = Object.fromEntries(INDICATORS.map((i) => [i.id, i.id === 'PL-01' ? 1 : 4]));
const date = new Date('2026-12-04T08:00:00Z');

describe('salinan hasil ke email pasien', () => {
  it('memuat nama, skor, empat pilar, dan indikator yang perlu perhatian', () => {
    const assessment = computeAssessment(answers);
    const text = buildResultSummary('Fulan', assessment, answers, date);
    expect(text).toContain('Fulan');
    expect(text).toContain(`Skor total: ${assessment.hhs100Display}/100`);
    for (const label of ['Pola Hidup', 'Pola Makan', 'Pola Pikir', 'Faktor X']) expect(text).toContain(label);
    expect(text).toContain(`${INDICATORS[0].title} (skor 1/5)`);
  });

  it('jawaban belum lengkap tidak diberi skor total', () => {
    expect(buildResultSummary('Fulan', computeAssessment({}), {}, date)).toContain('belum dihitung');
  });

  it('mailto: alamat dan isi di-encode sehingga tidak bisa menambah penerima', () => {
    const url = new URL(buildResultMailto('a+b@contoh.test', 'baris 1\n&cc=orang@lain.test'));
    expect(url.protocol).toBe('mailto:');
    expect(decodeURIComponent(url.pathname)).toBe('a+b@contoh.test');
    expect([...url.searchParams.keys()]).toEqual(['subject', 'body']);
  });
});
