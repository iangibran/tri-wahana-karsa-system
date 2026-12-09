// Jalankan: node --test test/
// Data di sini adalah contoh uji buatan (bukan data proyek).
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../js/domain.js');

test('angka membaca format Indonesia dan angka biasa', () => {
  assert.equal(T.angka('1.234.567,89'), 1234567.89);
  assert.equal(T.angka('300.532.500'), 300532500);
  assert.equal(T.angka('30,00'), 30);
  assert.equal(T.angka(''), 0);
  assert.equal(T.angka(42), 42);
});

test('rupiah dan persen ditampilkan dengan format Indonesia', () => {
  assert.equal(T.rupiah(1234567.4), 'Rp 1.234.567');
  assert.equal(T.rupiah(0), 'Rp 0');
  assert.equal(T.persen(12.3456, 2), '12,35%');
});

test('tanggal Indonesia', () => {
  assert.equal(T.tanggalPanjang(new Date(2026, 11, 9)), '9 Desember 2026');
  assert.equal(T.tanggalPendek(new Date(2026, 11, 9)), '09/12/2026');
});

test('periode minggu dimulai dari tanggal mulai', () => {
  const p = T.periodeMinggu(new Date(2026, 8, 13), 2); // Minggu 2 dari 13 Sep 2026
  assert.equal(p.label, '20 September 2026 – 26 September 2026');
});

test('fisik dibawa maju dari minggu terakhir yang diisi', () => {
  const prog = { A: { 1: 10, 3: 40 } };
  assert.equal(T.fisikAt(prog, 'A', 1), 10);
  assert.equal(T.fisikAt(prog, 'A', 2), 10);
  assert.equal(T.fisikAt(prog, 'A', 3), 40);
  assert.equal(T.fisikAt(prog, 'B', 3), 0);
});

test('bobot s/d dan bobot minggu ini', () => {
  const items = [{ id: 'A', bobot: 60, uraian: 'a' }, { id: 'B', bobot: 40, uraian: 'b' }];
  const prog = { A: { 1: 50 }, B: { 1: 0, 2: 100 } };
  const c = T.hitungBobot(items, prog, 2);
  assert.ok(Math.abs(c.sd - (50 * 0.6 + 100 * 0.4)) < 1e-9); // 70
  assert.ok(Math.abs(c.lalu - 30) < 1e-9);                    // minggu 1: 50% x 60
  assert.ok(Math.abs(c.ini - 40) < 1e-9);
});

test('validasi: negatif, di atas 100, dan turun dari minggu lalu ditolak', () => {
  const items = [{ id: 'A', bobot: 100, uraian: 'Galian' }];
  const prog = { A: { 1: 40 } };
  assert.equal(T.validasiIsian(items, prog, 2, [{ id: 'A', nilai: -1 }]).length, 1);
  assert.equal(T.validasiIsian(items, prog, 2, [{ id: 'A', nilai: 101 }]).length, 1);
  assert.equal(T.validasiIsian(items, prog, 2, [{ id: 'A', nilai: 30 }]).length, 1);
  assert.equal(T.validasiIsian(items, prog, 2, [{ id: 'A', nilai: 55 }]).length, 0);
});

test('rencana kumulatif membagi bobot rata ke minggu yang direncanakan', () => {
  const rows = [{ key: 'X', minggu: [1, 2] }];
  const r = T.hitungRencana(rows, { X: 40 }, 2);
  assert.deepEqual(r.kumulatif.slice(0, 3).map((v) => Math.round(v * 100) / 100), [0, 20, 40]);
});

test('parseMinggu', () => {
  assert.deepEqual(T.parseMinggu('1-3, 5, 7-8'), [1, 2, 3, 5, 7, 8]);
});

test('tagihan mode Progres mengikuti rumus sistem lama', () => {
  // Contoh uji: kontrak 1.000.000.000, progres 50%, DP 200.000.000, retensi 5%, tanpa pembayaran sebelumnya
  const t = T.hitungTagihan({ kontrakAkhir: 1e9, bobotPersen: 50, dp: 2e8, retensiPersen: 5, telahDiterima: 0, pembulatan: 10000 });
  assert.equal(t.nilai, 500000000);
  assert.equal(t.dpKembali, 100000000);
  assert.equal(t.retensi, 25000000);
  assert.equal(t.jumlah, 375000000);
  assert.equal(t.dibulatkan, 375000000);
});

test('pembulatan ke bawah per nilai pembulatan', () => {
  const t = T.hitungTagihan({ kontrakAkhir: 1000005, bobotPersen: 100, retensiPersen: 0, pembulatan: 10000 });
  assert.equal(t.dibulatkan, 1000000);
});
