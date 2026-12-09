/*
 * Lapisan komunikasi dengan server. Kontrak API (untuk Web App Apps Script atau server lain):
 *   POST API_URL  body: text/plain JSON { aksi, data }   -> { ok: true, hasil } | { ok: false, pesan }
 *   aksi:
 *     login        data: { pin, peran }          ->{ nama, peran: 'pengawas'|'direksi', proyek: [{id, nama, lokasi, mulai, totalMinggu}] }
 *     minggu       data: { pin, pid, minggu }    -> { periode, status, catatan, items: [{id, uraian, bagian, bobot, fisikLalu, fisikSd}], rencanaSd }
 *     simpan       data: { pin, pid, minggu, entries:[{id,nilai}], catatan, kirim:boolean } -> { status }
 *     dashboard    data: { pin }                 -> { proyek: [...] } (lihat js/app.js untuk bentuk datanya)
 *
 * Tanpa API_URL, aplikasi tidak mengarang data: semua layar menampilkan keadaan kosong/belum terhubung.
 */
(function (root) {
  'use strict';

  const cfg = root.TWK_CONFIG || {};

  function terhubung() { return !!cfg.API_URL; }

  async function panggil(aksi, data) {
    if (!terhubung()) {
      const e = new Error('BELUM_TERHUBUNG');
      e.kode = 'BELUM_TERHUBUNG';
      throw e;
    }
    let res;
    try {
      res = await fetch(cfg.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ aksi, data: data || {} }),
      });
    } catch (err) {
      const e = new Error('JARINGAN');
      e.kode = 'JARINGAN';
      throw e;
    }
    let json;
    try { json = await res.json(); } catch (err) {
      const e = new Error('Respons server tidak dikenali.');
      e.kode = 'SERVER';
      throw e;
    }
    if (!json.ok) {
      const e = new Error(json.pesan || 'Terjadi kesalahan.');
      e.kode = 'SERVER';
      throw e;
    }
    return json.hasil;
  }

  /** Pesan ramah untuk pengguna awam. */
  function pesanGalat(err) {
    switch (err && err.kode) {
      case 'BELUM_TERHUBUNG': return 'Aplikasi belum tersambung ke data proyek. Minta admin mengisi alamat server di config.js.';
      case 'JARINGAN': return 'Tidak ada koneksi internet. Data Anda tetap tersimpan di HP. Coba lagi saat sinyal membaik.';
      default: return (err && err.message) || 'Terjadi kesalahan. Silakan coba lagi.';
    }
  }

  root.TWK = root.TWK || {};
  root.TWK.api = { panggil, terhubung, pesanGalat };
})(typeof window !== 'undefined' ? window : globalThis);
