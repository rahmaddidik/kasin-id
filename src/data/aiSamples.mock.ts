export const VOICE_SAMPLE_TRANSCRIPTS: readonly {
  label: string;
  text: string;
}[] = [
  {
    label: "Alfamart + Bensin",
    text: "Barusan beli groceries di Alfamart 185 ribu bayar pakai Bank Jago, sama isi bensin 100 ribu pakai GoPay",
  },
  {
    label: "Makan + Bonus",
    text: "Makan siang keluarga di Warung Sunda 250 ribu pakai Bank Jago",
  },
  {
    label: "Bonus Proyek",
    text: "Terima bonus desain sprint 3,5 juta masuk ke Bank Jago",
  },
] as const;

export const MUTATION_SAMPLE_TEXT =
  "20/11/2026 QRIS Kopi Kenangan DB Rp 68.000 Bank Jago\n20/11/2026 Top Up OVO DB Rp 150.000 Bank Jago\n20/11/2026 Refund Marketplace CR Rp 120.000 Bank Jago";
