/** Jenis kelamin pasien. Wajib dipilih tepat satu di form pertama. */
export const GENDERS = ['laki-laki', 'perempuan'] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = { 'laki-laki': 'Laki-laki', perempuan: 'Perempuan' };

export const isGender = (value: unknown): value is Gender => typeof value === 'string' && (GENDERS as readonly string[]).includes(value);

export const EMAIL_MAX_LENGTH = 254;
const EMAIL_RE = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const PHONE_RE = /^\+?\d{9,15}$/;

export const isEmail = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= EMAIL_MAX_LENGTH && EMAIL_RE.test(value);

/** Membuang spasi, titik, tanda hubung, dan kurung yang lazim diketik pada nomor telepon. */
export const normalizePhone = (value: string) => value.replace(/[\s().-]/g, '');

export const isPhone = (value: unknown): value is string => typeof value === 'string' && PHONE_RE.test(value);

export const hasContact = (intake: Partial<PatientIntake> | null) => isEmail(intake?.email) && isPhone(intake?.phone);

export interface PatientIntake {
  /** Nama panggilan, wajib diisi. */
  name: string;
  /** Wajib. Data lama (sebelum field ini ada) bisa tidak memilikinya; tampilan harus tetap aman. */
  gender: Gender;
  age: number;
  /** Wajib untuk isian baru. Data lama bisa tidak memilikinya. */
  email: string;
  /** Wajib untuk isian baru, tanpa spasi/tanda baca (lihat normalizePhone). */
  phone: string;
  /** Keluhan utama (opsional, maksimal 1.000 karakter). Tidak masuk perhitungan HHS. */
  mainComplaint: string;
  complaintDuration: string;
  complaintFrequency: string;
  complaintImpact: string;
  /** Riwayat medis, opsional ("jika mau"). Tidak diberi skor. */
  medicalHistory: string;
}
