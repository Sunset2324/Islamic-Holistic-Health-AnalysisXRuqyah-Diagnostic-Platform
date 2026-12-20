/**
 * Langkah tutorial mengisi di halaman depan. Gambar adalah tangkapan layar aplikasi asli ukuran HP
 * dengan contoh nama "Fulan" (bukan data pasien). Gambar dibuat ulang dengan scripts/tutorial-screenshots.py
 * bila tampilan berubah.
 */
export interface TutorialStep {
  image: string;
  title: string;
  body: string;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    image: '/tutorial/01-mulai.webp',
    title: 'Tekan "Mulai Analisis"',
    body: 'Di halaman depan, tekan tombol hijau Mulai Analisis.',
  },
  {
    image: '/tutorial/02-data-diri.webp',
    title: 'Isi data diri',
    body: 'Tulis nama panggilan (contoh: Fulan) dan usia, lalu centang jenis kelamin. Ketiganya wajib. Keluhan dan riwayat medis boleh dikosongkan.',
  },
  {
    image: '/tutorial/02b-lanjut.webp',
    title: 'Lanjut ke pertanyaan',
    body: 'Gulir ke bawah, lalu tekan Lanjut ke Pertanyaan.',
  },
  {
    image: '/tutorial/03-pertanyaan.webp',
    title: 'Jawab 12 pertanyaan',
    body: 'Pilih satu jawaban yang paling sesuai dengan 7 hari terakhir. Kalau belum nyaman menjawab, pilih "Saya tidak ingin menjawab" di paling bawah.',
  },
  {
    image: '/tutorial/04-micro-tag.webp',
    title: 'Pilih yang dirasakan (opsional)',
    body: 'Bila memilih jawaban 1 atau 2, muncul pilihan keluhan. Boleh pilih lebih dari satu, lalu tekan Lanjut.',
  },
  {
    image: '/tutorial/05-lihat-hasil.webp',
    title: 'Lihat hasil',
    body: 'Di pertanyaan ke-12, tekan Lihat hasil sementara.',
  },
  {
    image: '/tutorial/06-hasil.webp',
    title: 'Baca hasil Anda',
    body: 'Hasil menyapa nama Anda dan merangkum kebiasaan 7 hari terakhir. Hasil ini bukan diagnosis medis.',
  },
  {
    image: '/tutorial/07-ajukan.webp',
    title: 'Kirim kode ke konsultan',
    body: 'Di kotak hijau Kode konsultasi, tekan Kirim kode via WhatsApp, atau Buat kode saja. Tombol yang sama juga ada di pita bawah layar.',
  },
  {
    image: '/tutorial/08-kode.webp',
    title: 'Kode siap dikirim',
    body: 'Salin kode, tunjukkan QR ke konsultan, atau kirim lewat WhatsApp. Yang terkirim hanya kode, tanpa nama atau keluhan Anda.',
  },
];
