/*
 * Logika perhitungan (murni, tanpa DOM dan tanpa Google).
 * Rumus mengikuti Kode.gs dan Penagihan.gs dari sistem lama:
 * - fisik item per minggu = nilai terakhir yang diisi pada minggu <= w (dibawa maju)
 * - bobot s/d = sum(fisik% * bobot item / 100)
 * - rencana: bobot sub bagian dibagi rata ke minggu yang direncanakan
 * - tagihan = round(kontrak * bobot% ) - DP kembali - retensi, lalu dibulatkan ke bawah per pembulatan
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TWK = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  /** Angka dari teks format Indonesia ("1.234.567,89") atau angka biasa. */
  function angka(v) {
    if (v === '' || v == null) return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let t = String(v).replace(/rp\.?/i, '').replace(/\s/g, '');
    let n;
    if (/^-?[\d.]+(,\d+)?$/.test(t)) n = Number(t.replace(/\./g, '').replace(',', '.'));
    else n = Number(t.replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }

  /** Rupiah tanpa koma: 1234567 -> "Rp 1.234.567" */
  function rupiah(n) {
    const v = Math.round(Number(n) || 0);
    const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '-Rp ' : 'Rp ') + s;
  }

  /** Persen dengan koma desimal: 12.3456 -> "12,35%" */
  function persen(n, d) {
    const v = Number(n) || 0;
    return v.toFixed(d == null ? 2 : d).replace('.', ',') + '%';
  }

  /** Tanggal Indonesia: Date -> "9 Desember 2026" */
  function tanggalPanjang(d) {
    const x = d instanceof Date ? d : new Date(d);
    if (isNaN(x)) return '';
    return x.getDate() + ' ' + BULAN[x.getMonth()] + ' ' + x.getFullYear();
  }

  /** Tanggal pendek dd/mm/yyyy */
  function tanggalPendek(d) {
    const x = d instanceof Date ? d : new Date(d);
    if (isNaN(x)) return '';
    return ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2) + '/' + x.getFullYear();
  }

  /** Awal minggu (Senin) dari tanggal. */
  function senin(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const k = (x.getDay() + 6) % 7;
    x.setDate(x.getDate() - k);
    return x;
  }

  /** Periode minggu ke-w (1-based) dari tanggal mulai. */
  function periodeMinggu(mulai, w) {
    const start = new Date(mulai.getFullYear(), mulai.getMonth(), mulai.getDate() + 7 * (w - 1));
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const label = tanggalPanjang(start) + ' – ' + tanggalPanjang(end);
    return { start, end, label };
  }

  /** Minggu berjalan (1-based), minimal 1. */
  function mingguBerjalan(mulai, today) {
    const t = today || new Date();
    const days = Math.floor((t - mulai) / 86400000);
    return Math.max(1, Math.floor(days / 7) + 1);
  }

  /** Fisik item s/d minggu w: nilai terakhir pada minggu <= w. prog = {itemId: {minggu: nilai}} */
  function fisikAt(prog, itemId, w) {
    const m = prog[itemId];
    if (!m) return 0;
    let best = -1, val = 0;
    Object.keys(m).forEach((k) => {
      const kk = Number(k);
      if (kk <= w && kk > best) { best = kk; val = m[k]; }
    });
    return val;
  }

  /**
   * Hitung bobot minggu w.
   * items: [{id, bobot}] ; prog: {itemId: {minggu: fisik%}}
   * Mengembalikan baris per item dan total lalu, ini, s/d.
   */
  function hitungBobot(items, prog, w) {
    let lalu = 0, sd = 0;
    const rows = items.map((it) => {
      const fl = fisikAt(prog, it.id, w - 1);
      const fs = fisikAt(prog, it.id, w);
      const bobotLalu = fl * it.bobot / 100;
      const bobotSd = fs * it.bobot / 100;
      lalu += bobotLalu; sd += bobotSd;
      return Object.assign({}, it, {
        fisikLalu: fl, fisikSd: fs, fisikIni: fs - fl,
        bobotLalu, bobotSd, bobotIni: bobotSd - bobotLalu,
      });
    });
    return { rows, lalu, ini: sd - lalu, sd };
  }

  /**
   * Validasi isian pengawas untuk satu minggu.
   * entries: [{id, nilai}] ; prog: sama seperti di atas.
   * Mengembalikan daftar pesan kesalahan (kosong = valid).
   */
  function validasiIsian(items, prog, w, entries) {
    const byId = {};
    items.forEach((it) => { byId[it.id] = it; });
    const errors = [];
    (entries || []).forEach((e) => {
      const it = byId[e.id];
      if (!it) return;
      const v = angka(e.nilai);
      const lalu = fisikAt(prog, it.id, w - 1);
      if (v < 0 || v > 100) errors.push(`${it.uraian}: harus antara 0 dan 100`);
      else if (v < lalu) errors.push(`${it.uraian}: tidak boleh lebih kecil dari minggu lalu (${persen(lalu, 2)})`);
    });
    return errors;
  }

  /** Rencana kumulatif: rencana[i] = { sub: key, bobot, minggu:[...] } */
  function hitungRencana(rencanaRows, bobotSub, totalMinggu) {
    const maxW = Math.max(totalMinggu || 0, ...rencanaRows.map((s) => s.minggu[s.minggu.length - 1] || 0));
    const perMinggu = new Array(maxW + 1).fill(0);
    rencanaRows.forEach((s) => {
      const b = bobotSub[s.key] || 0;
      const per = s.minggu.length ? b / s.minggu.length : 0;
      s.minggu.forEach((w) => { if (w <= maxW) perMinggu[w] += per; });
    });
    const kumulatif = [];
    perMinggu.reduce((t, v, i) => { kumulatif[i] = t + v; return kumulatif[i]; }, 0);
    return { perMinggu, kumulatif, totalMinggu: maxW };
  }

  /** "1-8, 10, 12-14" -> [1..8, 10, 12, 13, 14] */
  function parseMinggu(s) {
    const out = [];
    String(s || '').split(/[,;]/).forEach((part) => {
      const m = part.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if (!m) return;
      const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.push(i);
    });
    return [...new Set(out)].sort((x, y) => x - y);
  }

  /**
   * Hitung tagihan untuk mode Progres.
   * kontrakAkhir: nilai kontrak + adendum disetujui; bobotPersen: progres s/d (%)
   * dp: uang muka (dikembalikan sebanding bobot); retensiPersen: default 5
   * telahDiterima: total yang sudah diterima sebelumnya; pembulatan: default 1
   */
  function hitungTagihan(o) {
    const bobot = Number(o.bobotPersen) || 0;
    const kontrak = Number(o.kontrakAkhir) || 0;
    const dp = Number(o.dp) || 0;
    const ret = o.retensiPersen == null ? 5 : Number(o.retensiPersen);
    const pemb = Math.max(1, Number(o.pembulatan) || 1);
    const telah = Number(o.telahDiterima) || 0;
    const nilai = Math.round(kontrak * bobot / 100);
    const dpKembali = Math.round(dp * bobot / 100);
    const retensi = Math.round(nilai * ret / 100);
    const jumlah = nilai - telah - dpKembali - retensi;
    const dibulatkan = Math.floor(jumlah / pemb) * pemb;
    return { bobot, nilai, dpKembali, retensi, jumlah, dibulatkan };
  }

  return {
    angka, rupiah, persen, tanggalPanjang, tanggalPendek, senin, periodeMinggu, mingguBerjalan,
    fisikAt, hitungBobot, validasiIsian, hitungRencana, parseMinggu, hitungTagihan,
    BULAN, HARI,
  };
});
