/* Halaman cetak dokumen: paket laporan mingguan dan paket penagihan.
 * Tata letak mengikuti contoh "Week 41" dan "Termijn VIII" (A4, satuan milimeter).
 * Semua teks data dimasukkan lewat textContent, bukan innerHTML. */
(function () {
  'use strict';
  const LOGO_SVG = "<svg id=\"Layer_2\" data-name=\"Layer 2\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 267.22 47.79\"> <defs> <style> .cls-1 { fill: #f57f20; } .cls-2, .cls-3, .cls-4 { fill: #025f7c; } .cls-3 { font-size: 18px; } .cls-3, .cls-5 { font-family: MontserratRoman-Bold, Montserrat; font-variation-settings: 'wght' 700; font-weight: 700; } .cls-4 { font-family: MontserratRoman-Regular, Montserrat; font-variation-settings: 'wght' 400; } .cls-4, .cls-5 { font-size: 7.25px; } .cls-5 { fill: #fff; } </style> </defs> <g id=\"Layer_1-2\" data-name=\"Layer 1\"> <g> <g> <path class=\"cls-1\" d=\"M40.6,38.32c-3.41,2.15-6.86,3.95-10.23,5.37,6.38-5.29,11.42-11.92,11.42-17.47,0-8.77-7.09-12.14-7.09-12.14l4.29-4.29V1.76c10.43-3.06,19.28-2.18,22.62,3.11,5.03,7.98-4.37,22.95-21.01,33.45Z\"/> <path class=\"cls-2\" d=\"M34,26.7c0,9.62-9.44,20.21-20.34,21.04-4.91,.37-10.15-1.44-12.31-4.86C-3.68,34.91,5.73,19.93,22.37,9.43h7.01l-7.01,6.2s11.63,1.46,11.63,11.08Z\"/> </g> <g> <text class=\"cls-3\" transform=\"translate(70.81 24.64)\"><tspan x=\"0\" y=\"0\">TRI WAHANA KARSA</tspan></text> <rect class=\"cls-1\" x=\"70.87\" y=\"29\" width=\"100.51\" height=\"9.99\" rx=\"5\" ry=\"5\"/> <text class=\"cls-5\" transform=\"translate(74.66 36.44)\"><tspan x=\"0\" y=\"0\">PT. TRI WAHANA KARSA</tspan></text> <text class=\"cls-4\" transform=\"translate(176.48 36.44)\"><tspan x=\"0\" y=\"0\">GENERAL CONTRACTOR</tspan></text> </g> </g> </g> </svg>";
  const WARNA = { teal: '#265c7c', tealGelap: '#1f4f6b', oranye: '#f6b656', oranyeTua: '#e8832c', navy: '#2e3f50', biru: '#50a3df', abu: '#dfe0e0', abuTua: '#cbcacb',
    wmBiru: '#e5ebef', wmOranye: '#fbefe7', coklat: '#d08a45' };
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  // ---------- util ----------
  function h(tag, attrs, ...anak) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.setAttribute('style', v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    anak.flat(Infinity).forEach((c) => {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }
  function svgDari(teks, kelas) {
    const wadah = document.createElement('div');
    wadah.innerHTML = teks;
    const s = wadah.firstElementChild;
    if (kelas) s.setAttribute('class', kelas);
    return s;
  }
  const koma = (n, d) => Number(n || 0).toFixed(d).replace('.', ',');
  const rp = (n) => Math.round(Number(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const bobot4 = (n) => (Math.abs(n) < 0.00005 ? '-' : koma(n, 4));
  const fisik = (n) => { if (Math.abs(n) < 0.005) return '-'; return Number.isInteger(Math.round(n * 100) / 100) ? String(Math.round(n * 100) / 100) : koma(n, 2); };
  const pct2 = (n) => koma(n, 2) + '%';
  const tebal = (t) => h('b', { text: t });

  /** Elemen absolut pada koordinat milimeter. posisi: {x, y, kanan, tengah, lebar}. y = tengah baris. */
  function A(pos, isi, kelas, gaya) {
    const g = [];
    if (pos.tengah != null) { g.push('left:' + (pos.tengah - (pos.lebar || 120) / 2) + 'mm', 'width:' + (pos.lebar || 120) + 'mm', 'text-align:center'); }
    else if (pos.kanan != null) { g.push('right:' + (210 - pos.kanan) + 'mm', 'text-align:right'); }
    else g.push('left:' + pos.x + 'mm');
    if (pos.lebar && pos.tengah == null) g.push('width:' + pos.lebar + 'mm');
    if (pos.atas != null) g.push('top:' + pos.atas + 'mm');
    else g.push('top:' + pos.y + 'mm', 'transform:translateY(-50%)');
    if (gaya) g.push(gaya);
    return h('div', { class: 'dk-a' + (kelas ? ' ' + kelas : ''), style: g.join(';') }, isi);
  }

  // ---------- font dan gaya ----------
  let fontTerpasang = false;
  function pasangFont(aset) {
    if (fontTerpasang) return;
    fontTerpasang = true;
    let css = '';
    ((aset && aset.fonts) || []).forEach((f) => {
      css += '@font-face{font-family:"' + f.keluarga + '";font-weight:' + f.berat + ';font-style:' + f.gaya + ';src:url(data:font/ttf;base64,' + f.b64 + ') format("truetype");}';
    });
    if (css) document.head.appendChild(h('style', { id: 'dk-font', text: css }));
  }

  // ---------- potongan umum ----------
  const LOGO_MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 66 48"><path fill="' + WARNA.wmOranye + '" d="M40.6,38.32c-3.41,2.15-6.86,3.95-10.23,5.37,6.38-5.29,11.42-11.92,11.42-17.47,0-8.77-7.09-12.14-7.09-12.14l4.29-4.29V1.76c10.43-3.06,19.28-2.18,22.62,3.11,5.03,7.98-4.37,22.95-21.01,33.45Z"/><path fill="' + WARNA.wmBiru + '" d="M34,26.7c0,9.62-9.44,20.21-20.34,21.04-4.91,.37-10.15-1.44-12.31-4.86C-3.68,34.91,5.73,19.93,22.37,9.43h7.01l-7.01,6.2s11.63,1.46,11.63,11.08Z"/></svg>';

  function kepala(lebarLogo, kiri, atas) {
    return h('div', { class: 'dk-logo', style: 'left:' + (kiri == null ? 9.2 : kiri) + 'mm;top:' + (atas == null ? 8.8 : atas) + 'mm;width:' + (lebarLogo || 85) + 'mm' }, svgDari(LOGO_SVG));
  }
  function kaki(lanskap) {
    const l = lanskap ? 297 : 210;
    const y = lanskap ? 196.6 : 285;
    return [
      h('div', { class: 'dk-kaki-kiri', style: 'left:' + (lanskap ? 8 : 9) + 'mm;top:' + (y - 1.2) + 'mm' }, h('div', { text: 'info@triwahanakarsa.com' }), h('div', { text: 'Tel : +62815 2402 7905' })),
      h('div', { class: 'dk-kaki-pil', style: 'right:' + (lanskap ? 8.2 : 6.6) + 'mm;top:' + (y - 0.4) + 'mm', text: 'www.triwahanakarsa.com' }),
    ];
  }
  function watermark(besar) {
    if (besar) return h('div', { class: 'dk-wm', style: 'left:108mm;top:218mm;width:118mm' }, svgDari(LOGO_MARK));
    return h('div', { class: 'dk-wm', style: 'left:47mm;top:104mm;width:115mm' }, svgDari(LOGO_MARK));
  }
  function halaman(isi, opsi) {
    opsi = opsi || {};
    return h('section', { class: 'dk-page' + (opsi.lanskap ? ' dk-lanskap' : '') + (opsi.kelas ? ' ' + opsi.kelas : '') },
      opsi.wm === false ? null : watermark(opsi.wmBesar),
      opsi.tanpaKepala ? null : kepala(opsi.lebarLogo, opsi.logoKiri, opsi.logoAtas),
      isi,
      opsi.tanpaKaki ? null : kaki(opsi.lanskap));
  }
  function foto(src, kelas, gaya) {
    return src ? h('img', { class: kelas, src: src, alt: '', style: gaya || '' }) : h('div', { class: kelas + ' dk-foto-kosong', style: gaya || '' });
  }

  // ---------- sampul ----------
  /** Sampul "PERMOHONAN PEMBAYARAN" dan "WEEKLY PROGRESS". */
  function sampul(judulAtas, judulBawah, pr, bawahKiri1, bawahKiri2) {
    return h('section', { class: 'dk-page dk-sampul' },
      h('div', { class: 'dk-wm', style: 'left:108mm;top:218mm;width:118mm' }, svgDari(LOGO_MARK)),
      h('div', { class: 'dk-pil' }, h('div', { class: 'dk-pil-a', text: 'PT. TRI WAHANA KARSA' }), h('div', { class: 'dk-pil-b', text: 'GENERAL CONTRACTOR' })),
      h('div', { class: 'dk-sampul-foto' }, foto(pr.foto, 'dk-sampul-img')),
      h('div', { class: 'dk-sampul-takik', style: 'width:' + (String(judulBawah).toUpperCase() === 'PEMBAYARAN' ? 101.5 : 82.6) + 'mm' }, h('div', { class: 'dk-sampul-atas', text: judulAtas }), h('div', { class: 'dk-sampul-bawah', text: judulBawah })),
      h('div', { class: 'dk-sampul-nama' }, h('div', { text: pr.sampul1 || 'PEKERJAAN PEMBANGUNAN' }), h('div', { text: pr.sampul2 || String(pr.nama || '').toUpperCase() })),
      h('div', { class: 'dk-sampul-alamat' }, (pr.alamat || []).map((x) => h('div', { text: x }))),
      h('div', { class: 'dk-sampul-bawah-kiri' }, h('div', { class: 'dk-b', text: bawahKiri1 }), h('div', { text: bawahKiri2 })));
  }

  /** Sampul bab: foto memudar di atas, judul besar di bawah. */
  function sampulBab(baris1, baris2, pr) {
    return h('section', { class: 'dk-page dk-bab' },
      h('div', { class: 'dk-bab-foto' }, foto(pr.foto, 'dk-bab-img')),
      h('div', { class: 'dk-wm', style: 'left:122mm;top:236mm;width:112mm' }, svgDari(LOGO_MARK)),
      h('div', { class: 'dk-bab-judul' }, h('div', { text: baris1 }), baris2 ? h('div', { text: baris2 }) : null),
      h('div', { class: 'dk-bab-nama' }, h('div', { text: 'Pekerjaan Pembangunan' }), h('div', { text: String(pr.sampul2 || pr.nama || '').replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()) })),
      h('div', { class: 'dk-bab-alamat' }, (pr.alamat || []).map((x) => h('div', { text: x }))));
  }

  // ---------- invoice, sertifikasi, berita acara ----------
  function invoice(dk) {
    const k = dk.kontrak, a = dk.angka, d = dk.dok;
    const dp = dk.jenis === 'uangmuka';
    const uraian = [h('div', null, tebal(dp ? 'Pembayaran Uang Muka :' : 'Pembayaran Termijn :'), ' ', h('span', { class: 'dk-teal dk-b', text: dp ? '' : pct2(d.bobot) }))];
    if (!dp) uraian.push(h('div', { class: 'dk-ur-nilai' }, h('span', { text: 'Nilai Bobot :' }), h('span', { class: 'dk-teal', text: pct2(a.bobotProgres) })));
    uraian.push(h('div', { text: k.jenis }), h('div', { text: dk.proyek.lokasi }));
    return halaman([
      A({ x: 19, y: 37.6 }, 'To      :', 'dk-s5 dk-b'),
      A({ x: 19, y: 42.8 }, (k.pemberi || '').toUpperCase(), 'dk-s43 dk-b'),
      A({ x: 19, y: 51.3 }, [k.alamat1, k.alamat2].filter(String).join(' '), 'dk-s43 dk-b'),
      k.telepon ? A({ x: 19, y: 56.8 }, '☎ ' + k.telepon, 'dk-s43 dk-b') : null,
      A({ x: 20.2, y: 70.3 }, 'SPK No :', 'dk-s4'),
      A({ x: 20.2, y: 75.2 }, k.noKontrak, 'dk-s4 dk-b'),
      A({ kanan: 196, y: 37.6 }, 'INVOICE NO. :', 'dk-s4 dk-b'),
      A({ kanan: 196, y: 42.8 }, d.invoice, 'dk-s4 dk-b dk-teal'),
      A({ kanan: 196, y: 54.0 }, 'DATE :', 'dk-s4'),
      A({ kanan: 196, y: 61.0 }, d.tanggal, 'dk-s4 dk-b dk-teal'),
      A({ kanan: 196, y: 70.3 }, 'ACCOUNT No :', 'dk-s4'),
      A({ kanan: 196, y: 75.4 }, k.bank, 'dk-s4 dk-b'),
      A({ kanan: 196, y: 80 }, k.rekening, 'dk-s4 dk-b'),
      A({ kanan: 196, y: 85 }, 'a/n PT. TRI WAHANA KARSA', 'dk-s4 dk-b'),
      h('div', { class: 'dk-inv-tabel' },
        h('div', { class: 'dk-inv-kepala' }, h('div', { text: 'DESCRIPTION' }), h('div', { text: 'UNIT' }), h('div', null, 'TOTAL', h('br'), '(Rp)')),
        h('div', { class: 'dk-inv-isi' }, h('div', { class: 'dk-inv-uraian' }, uraian), h('div', { class: 'dk-tengah', text: '1' }), h('div', { class: 'dk-kanan', text: rp(a.dibulatkan) })),
        h('div', { class: 'dk-inv-total' }, h('div', { class: 'dk-kanan dk-b', text: 'TOTAL' }), h('div', { class: 'dk-kanan dk-b', text: rp(a.dibulatkan) }))),
      A({ x: 23, y: 145.4 }, 'Terbilang :', 'dk-s43 dk-i'),
      h('div', { class: 'dk-terbilang', style: 'left:18.1mm;top:147.7mm;width:180mm;height:14.3mm' }, h('span', { text: dk.terbilang })),
      A({ tengah: 166.8, lebar: 70, y: 169 }, dk.proyek.kota + ', ' + d.tanggal, 'dk-s4'),
      A({ tengah: 166.8, lebar: 70, y: 173.8 }, 'PT. TRI WAHANA KARSA', 'dk-s4 dk-b'),
      dk.ttd ? h('img', { class: 'dk-ttd', src: dk.ttd, alt: '', style: 'left:140mm;top:176mm;width:52mm' }) : null,
      A({ tengah: 166.8, lebar: 70, y: 204.4 }, '( ' + String(k.direktur).toUpperCase() + ' )', 'dk-s4 dk-b'),
      A({ tengah: 166.8, lebar: 70, y: 209.2 }, k.jabatanDirektur, 'dk-s4'),
      statusCap(d),
    ], { lebarLogo: 85, kelas: 'dk-p-inv' });
  }

  function statusCap(d) {
    if (['Disetujui', 'Diajukan', 'Lunas'].indexOf(d.status) >= 0) return null;
    return h('div', { class: 'dk-cap', text: d.status === 'Dibuat' ? 'DRAF · menunggu persetujuan' : 'TIDAK BERLAKU · ' + String(d.status).toUpperCase() });
  }

  function barisRp(y, label, nilai, opsi) {
    opsi = opsi || {};
    return [
      A({ x: opsi.xLabel || 30.4, y: y }, label, opsi.tebal ? 'dk-s4 dk-b' : 'dk-s4'),
      A({ x: 82.2, y: y }, '=', 'dk-s4'),
      A({ x: 86.4, y: y }, 'Rp.', opsi.tebal ? 'dk-s4 dk-b' : 'dk-s4'),
      A({ kanan: 125.2, y: y }, nilai, opsi.tebal ? 'dk-s4 dk-b' : 'dk-s4'),
    ];
  }

  function sertifikasi(dk) {
    const k = dk.kontrak, a = dk.angka, d = dk.dok;
    const jumlahTerima = dk.riwayat.reduce((s, x) => s + x.nilai, 0);
    const isi = [
      h('div', { class: 'dk-garis', style: 'top:33.3mm;left:11.5mm;width:189.5mm' }),
      h('div', { class: 'dk-garis', style: 'top:48.1mm;left:11.5mm;width:189.5mm' }),
      A({ tengah: 106, lebar: 120, y: 37.6 }, 'SERTIFIKASI ' + d.romawi, 'dk-judul-sert'),
      A({ tengah: 106, lebar: 120, y: 45 }, d.tanggal, 'dk-s4 dk-b'),
    ];
    const baris = [
      ['JENIS PEKERJAAN', k.jenis, true], ['SUB. KONTRAKTOR', k.subKontraktor, true], ['NO KONTRAK', k.noKontrak, false],
    ];
    let y = 52.3;
    baris.forEach(([l, v, t]) => { isi.push(A({ x: 16.7, y: y }, l, 'dk-s4 dk-b'), A({ x: 79.9, y: y }, ':', 'dk-s4'), A({ x: 87.7, y: y }, v, t ? 'dk-s4 dk-b dk-teal' : 'dk-s4')); y += 4.4; });
    const nilaiBaris = [['NILAI KONTRAK AWAL', a.kontrakAwal, k.catatanNilai, false], ['ADENDUM KONTRAK', a.adendum, '', false], ['KONTRAK AKHIR', a.kontrakAkhir, k.catatanNilai, true]];
    nilaiBaris.forEach(([l, v, cat, t]) => {
      isi.push(A({ x: 16.7, y: y }, l, t ? 'dk-s4 dk-b' : 'dk-s4'), A({ x: 79.9, y: y }, ':', 'dk-s4'), A({ x: 86.4, y: y }, 'Rp.', t ? 'dk-s4 dk-b' : 'dk-s4'),
        A({ kanan: 125.2, y: y }, v ? rp(v) : '-', t ? 'dk-s4 dk-b' : 'dk-s4'), cat ? A({ x: 129.3, y: y }, cat, 'dk-s4') : null);
      y += 4.4;
    });
    // 1. bobot
    isi.push(A({ x: 20.9, y: 80.3 }, '1', 'dk-s4 dk-b'), A({ x: 29.2, y: 80.3 }, 'BOBOT / PROGRESS KEMAJUAN PEKERJAAN LAPANGAN', 'dk-s4 dk-b'), A({ x: 137.9, y: 80.3 }, '=', 'dk-s4'),
      A({ x: 147.3, y: 80.3 }, pct2(a.bobotProgres), 'dk-s4 dk-teal'),
      A({ x: 29.2, y: 84.6 }, 'BOBOT YANG DITAGIHKAN', 'dk-s4 dk-b'), A({ x: 137.9, y: 84.6 }, '=', 'dk-s4'), A({ x: 147.3, y: 84.6 }, pct2(d.bobot), 'dk-s4 dk-b dk-teal'));
    // 2. nilai kemajuan
    isi.push(A({ x: 20.9, y: 93.3 }, '2', 'dk-s4 dk-b'), A({ x: 29.2, y: 93.3 }, 'NILAI KEMAJUAN PEKERJAAN', 'dk-s4 dk-b'),
      A({ kanan: 69.3, y: 97.5 }, pct2(d.bobot), 'dk-s4'), A({ x: 82, y: 97.7 }, 'x', 'dk-s4'), A({ x: 86.4, y: 97.7 }, 'Rp.', 'dk-s4'), A({ kanan: 125.2, y: 97.7 }, rp(a.kontrakAkhir), 'dk-s4'),
      h('div', { class: 'dk-garis', style: 'top:99.9mm;left:85.4mm;width:42mm' }),
      A({ x: 82, y: 102.2 }, '=', 'dk-s4 dk-b'), A({ x: 86.4, y: 102.2 }, 'Rp.', 'dk-s4 dk-b'), A({ kanan: 125.2, y: 102.2 }, rp(a.nilaiKemajuan), 'dk-s4 dk-b'));
    // 3. diterima
    let yy = 108.2;
    isi.push(A({ x: 20.9, y: yy }, '3', 'dk-s4 dk-b'), A({ x: 29.2, y: yy }, 'JUMLAH YANG TELAH DITERIMA', 'dk-s4 dk-b'));
    yy += 4.1;
    isi.push(A({ x: 55.3, y: yy }, 'Pembayaran', 'dk-s4'));
    dk.riwayat.forEach((x, i) => {
      isi.push(A({ x: 82.2, y: yy }, String(i + 1), 'dk-s4'), A({ x: 86.4, y: yy }, 'Rp.', 'dk-s4'), A({ kanan: 125.2, y: yy }, rp(x.nilai), 'dk-s4'),
        A({ x: 128.9, y: yy }, 'Tgl. ' + x.tanggal, 'dk-s4 dk-i'));
      yy += 4.4;
    });
    isi.push(h('div', { class: 'dk-garis', style: 'top:' + (yy - 2.3) + 'mm;left:85.4mm;width:42mm' }),
      A({ x: 82.2, y: yy - 0.3 }, '=', 'dk-s4 dk-b'), A({ x: 86.4, y: yy - 0.3 }, 'Rp.', 'dk-s4 dk-b'), A({ kanan: 125.2, y: yy - 0.3 }, rp(jumlahTerima), 'dk-s4 dk-b'));
    yy += 5.2;
    isi.push(A({ x: 29.6, y: yy + 1.5 }, 'Terbilang  :', 'dk-s4 dk-b dk-i'),
      h('div', { class: 'dk-terbilang dk-terbilang-sert', style: 'left:48.9mm;top:' + (yy - 3.2) + 'mm;width:135mm;height:11.4mm' }, h('span', { text: dk.terbilang })));
    yy += 12.8;
    isi.push(A({ x: 30.4, y: yy }, 'SISA SERTIFIKASI :', 'dk-s4 dk-b'));
    yy += 4.4;
    barisRp(yy, 'KONTRAK AKHIR', rp(a.kontrakAkhir)).forEach((e) => isi.push(e)); yy += 4.4;
    barisRp(yy, 'DOWN PAYMENT / UANG MUKA', rp(a.dp)).forEach((e) => isi.push(e)); yy += 4.4;
    barisRp(yy, 'JUMLAH YANG TELAH DITERIMA', rp(jumlahTerima)).forEach((e) => isi.push(e)); yy += 4.4;
    barisRp(yy, 'JUMLAH YANG AKAN DITERIMA', rp(a.dibulatkan)).forEach((e) => isi.push(e));
    isi.push(h('div', { class: 'dk-garis', style: 'top:' + (yy + 2.2) + 'mm;left:92.4mm;width:35mm' }));
    yy += 4.4;
    const sisa = a.kontrakAkhir - a.dp - jumlahTerima - a.dibulatkan;
    barisRp(yy, 'SISA', rp(sisa), { tebal: true }).forEach((e) => isi.push(e));
    // tanda tangan
    const sel = (judul, instansi, nama, jabatan, gambar, lebar) => h('div', { class: 'dk-ttd-sel', style: 'width:' + lebar + 'mm' },
      h('div', { class: 'dk-ttd-kepala', text: judul }),
      h('div', { class: 'dk-ttd-badan' }, h('div', { class: 'dk-b', text: instansi }), gambar ? h('img', { src: gambar, alt: '' }) : null),
      h('div', { class: 'dk-ttd-kaki' }, h('div', { class: 'dk-b', text: nama }), h('div', { text: jabatan })));
    isi.push(h('div', { class: 'dk-ttd-tabel', style: 'top:194.5mm;left:11.8mm' },
      sel('Disetujui', k.setujuInstansi, k.setujuNama, k.setujuJabatan, '', 67),
      sel('Diperiksa', k.periksaInstansi, k.periksaNama, k.periksaJabatan, '', 63),
      sel('Diajukan', 'PT. TRI WAHANA KARSA', k.direkturSert, k.jabatanDirektur, dk.ttd, 55.8)));
    isi.push(statusCap(d));
    return halaman(isi, { lebarLogo: 85, kelas: 'dk-p-sert' });
  }

  function beritaAcara(dk) {
    const k = dk.kontrak, a = dk.angka, d = dk.dok, w = d.kata;
    if (dk.jenis === 'serah') return beritaAcaraSerahTerima(dk);
    return halaman([
      A({ tengah: 107.7, lebar: 180, y: 38.8 }, 'BERITA ACARA KEMAJUAN PEKERJAAN', 'dk-judul-ba'),
      A({ tengah: 107.7, lebar: 180, y: 43.4 }, d.bak.replace(/^No\.\s*/, 'No. '), 'dk-s4 dk-b'),
      h('div', { class: 'dk-ba-isi' },
        h('p', null, 'Pada hari ini ', tebal(w.hari), ' tanggal ', tebal(w.tanggal), ' bulan ', tebal(w.bulan), ' tahun ', tebal(w.tahun), '  ', tebal('( ' + w.angka + ' ),'), ' kami yang bertanda tangan di bawah ini :'),
        h('table', { class: 'dk-ba-orang' }, h('tbody', null,
          h('tr', null, h('td', { text: '1' }), h('td', { text: 'Nama' }), h('td', { text: ':' }), h('td', null, tebal(k.pm))),
          h('tr', null, h('td'), h('td', { text: 'Jabatan' }), h('td', { text: ':' }), h('td', { text: 'Project Manager PT. TRI WAHANA KARSA' })),
          h('tr', { class: 'dk-jeda' }),
          h('tr', null, h('td', { text: '2' }), h('td', { text: 'Nama' }), h('td', { text: ':' }), h('td', null, tebal(k.periksaNama))),
          h('tr', null, h('td'), h('td', { text: 'Jabatan' }), h('td', { text: ':' }), h('td', { text: k.jabatanBa })))),
        h('p', { text: 'Berdasarkan Pemeriksaan Kemajuan Pekerjaan di Lapangan untuk :' }),
        h('table', { class: 'dk-ba-orang dk-ba-proyek' }, h('tbody', null,
          h('tr', null, h('td', { text: '1' }), h('td', { text: 'Project / Pekerjaan' }), h('td', { text: ':' }), h('td', { text: k.jenis })),
          h('tr', null, h('td', { text: '2' }), h('td', { text: 'No. dan Tanggal Kontrak / SPK' }), h('td', { text: ':' }), h('td', null, tebal(k.noKontrak + (k.tglKontrak ? ' / ' + k.tglKontrak : '')))),
          h('tr', null, h('td', { text: '3' }), h('td', { text: 'Nilai  Kontrak' }), h('td', { text: ':' }), h('td', null, tebal('Rp.   ' + rp(a.kontrakAkhir)))),
          h('tr', null, h('td', { text: '5' }), h('td', { text: 'Kontraktor' }), h('td', { text: ':' }), h('td', null, tebal('PT. Tri Wahana Karsa'))))),
        h('p', null, 'Terbukti bahwa pekerjaan tersebut telah mencapai bobot :     ', h('span', { class: 'dk-b dk-teal', text: pct2(a.bobotProgres) })),
        h('p', { text: 'Demikian Berita Acara Kemajuan Pekerjaan ini dibuat untuk dipergunakan sebagaimana mestinya.' })),
      A({ tengah: 49, lebar: 70, y: 147.9 }, (k.mengetahuiInstansi ? '' : '') + (k.setujuInstansi || k.periksaInstansi).toUpperCase(), 'dk-s4 dk-b'),
      A({ tengah: 49, lebar: 70, y: 174 }, '( ' + String(k.periksaNama).toUpperCase() + ' )', 'dk-s4 dk-b'),
      A({ tengah: 49, lebar: 70, y: 178.1 }, k.jabatanBa, 'dk-s4'),
      A({ tengah: 161, lebar: 70, y: 143.5 }, dk.proyek.kota + ',  ' + d.tanggal, 'dk-s4'),
      A({ tengah: 161, lebar: 70, y: 147.9 }, 'PT. TRI WAHANA KARSA', 'dk-s4 dk-b'),
      dk.ttdPm ? h('img', { class: 'dk-ttd', src: dk.ttdPm, alt: '', style: 'left:134mm;top:151mm;width:44mm' }) : null,
      A({ tengah: 161, lebar: 70, y: 174 }, '( ' + String(k.pm) + ' )', 'dk-s4 dk-b'),
      A({ tengah: 161, lebar: 70, y: 178.4 }, 'Project Manager', 'dk-s4'),
      k.mengetahuiNama ? [
        A({ tengah: 108.2, lebar: 80, y: 204.4 }, 'Mengetahui,', 'dk-s4'),
        A({ tengah: 108.2, lebar: 80, y: 208.8 }, String(k.mengetahuiInstansi || '').toUpperCase(), 'dk-s4 dk-b'),
        A({ tengah: 108.2, lebar: 80, y: 230.5 }, '( ' + String(k.mengetahuiNama).toUpperCase() + ' )', 'dk-s4 dk-b'),
        A({ tengah: 108.2, lebar: 80, y: 234.8 }, k.mengetahuiJabatan, 'dk-s4'),
      ] : null,
      statusCap(d),
    ], { lebarLogo: 85, kelas: 'dk-p-ba' });
  }

  function beritaAcaraSerahTerima(dk) {
    const k = dk.kontrak, d = dk.dok, w = d.kata;
    return halaman([
      A({ tengah: 105, lebar: 190, y: 38 }, 'BERITA ACARA SERAH TERIMA ' + d.ke + ' ( ' + (d.ke === 1 ? 'PERTAMA' : d.romawi) + ' )', 'dk-judul-ba dk-kecil'),
      A({ tengah: 105, lebar: 190, y: 43 }, 'PEKERJAAN ' + String(k.jenis).toUpperCase(), 'dk-s4 dk-b'),
      A({ tengah: 105, lebar: 190, y: 48 }, 'NO. ' + (k.nomorBaSt || '—'), 'dk-s4 dk-b'),
      h('div', { class: 'dk-ba-isi dk-ba-st' },
        h('table', { class: 'dk-ba-orang' }, h('tbody', null,
          h('tr', null, h('td', { text: 'PEKERJAAN' }), h('td', { text: ':' }), h('td', null, tebal(String(k.jenis).toUpperCase()))),
          h('tr', null, h('td', { text: 'LOKASI' }), h('td', { text: ':' }), h('td', { text: String(dk.proyek.lokasi).toUpperCase() })),
          h('tr', null, h('td', { text: 'NO. KONTRAK' }), h('td', { text: ':' }), h('td', { text: k.noKontrak })))),
        h('p', { text: 'Yang bertandatangan di bawah ini :' }),
        h('table', { class: 'dk-ba-orang' }, h('tbody', null,
          h('tr', null, h('td', { text: '1.' }), h('td', { text: 'Nama' }), h('td', { text: ':' }), h('td', null, tebal(k.direkturSert))),
          h('tr', null, h('td'), h('td', { text: 'Jabatan' }), h('td', { text: ':' }), h('td', { text: k.jabatanDirektur + ' PT. TRI WAHANA KARSA' })),
          h('tr', null, h('td'), h('td', { colspan: '3', text: 'Dalam hal ini mewakili Perusahaan PT. TRI WAHANA KARSA yang selanjutnya disebut PIHAK PERTAMA' })),
          h('tr', null, h('td', { text: '2' }), h('td', { text: 'Nama' }), h('td', { text: ':' }), h('td', null, tebal(k.periksaNama))),
          h('tr', null, h('td'), h('td', { text: 'Jabatan' }), h('td', { text: ':' }), h('td', { text: k.jabatanBa })),
          h('tr', null, h('td'), h('td', { colspan: '3', text: 'Dalam hal ini mewakili Pemilik Proyek ' + k.pemberi + ' yang selanjutnya disebut PIHAK KEDUA' })))),
        h('p', null, 'Pada Hari ini ', tebal(w.hari), ' Tanggal ', tebal(w.tanggal), ' Bulan ', tebal(w.bulan), ' Tahun ', tebal(w.tahun + ' (' + d.tanggal + ')'), ', ', tebal('PIHAK PERTAMA'),
          ' menyerahkan kepada ', tebal('PIHAK KEDUA,'), ' Hasil Pekerjaan ', k.jenis, ' sesuai dengan Ketentuan yang tercantum dalam Surat Perjanjian Kontrak (SPK) No : ', k.noKontrak, (k.tglKontrak ? ' Tanggal ' + k.tglKontrak : '')),
        h('p', null, tebal('PIHAK KEDUA'), ' menyatakan menerima dengan baik atas penyerahan dari ', tebal('PIHAK PERTAMA'), '.'),
        h('p', { text: 'Demikianlah Berita Acara Serah Terima Pekerjaan ini dibuat dengan sebenarnya dan dibuat dalam rangkap 2 ( dua ) untuk digunakan seperlunya.' })),
      A({ tengah: 52, lebar: 70, y: 205 }, 'PIHAK KEDUA,', 'dk-s4'), A({ tengah: 52, lebar: 70, y: 209.6 }, String(k.pemberi).toUpperCase(), 'dk-s4 dk-b'),
      A({ tengah: 158, lebar: 70, y: 205 }, 'PIHAK PERTAMA,', 'dk-s4'), A({ tengah: 158, lebar: 70, y: 209.6 }, 'PT. TRI WAHANA KARSA', 'dk-s4 dk-b'),
      A({ tengah: 52, lebar: 70, y: 238 }, k.periksaNama, 'dk-s4 dk-b dk-u'), A({ tengah: 52, lebar: 70, y: 242.4 }, k.jabatanBa, 'dk-s4'),
      A({ tengah: 158, lebar: 70, y: 238 }, k.direkturSert, 'dk-s4 dk-b dk-u'), A({ tengah: 158, lebar: 70, y: 242.4 }, k.jabatanDirektur, 'dk-s4'),
      dk.ttd ? h('img', { class: 'dk-ttd', src: dk.ttd, alt: '', style: 'left:132mm;top:213mm;width:52mm' }) : null,
      statusCap(d),
    ], { lebarLogo: 85 });
  }

  // ---------- rekapitulasi ----------
  function kepalaTabelRekap() {
    return [
      h('div', { class: 'dk-rk-h dk-rk-no', text: 'NO.' }), h('div', { class: 'dk-rk-h dk-rk-ur', text: 'URAIAN PEKERJAAN' }),
      h('div', { class: 'dk-rk-h dk-rk-bobot' }, 'BOBOT', h('br'), '(%)'),
      h('div', { class: 'dk-rk-h dk-rk-grup', text: 'BOBOT (%)' }),
      h('div', { class: 'dk-rk-o', text: 'Mgg. Lalu' }), h('div', { class: 'dk-rk-o', text: 'Mgg. Ini' }), h('div', { class: 'dk-rk-o', text: 's/d Mgg. Ini' }),
      ['1', '2', '3', '4', '5', '6'].map((n) => h('div', { class: 'dk-rk-n', text: n })),
    ];
  }

  function metaBaris(label, nilai, y, x1, x2) {
    return [A({ x: x1, y: y }, label, 'dk-meta'), A({ x: x2 - 3, y: y }, ':', 'dk-meta'), A({ x: x2, y: y }, nilai, 'dk-meta')];
  }

  function rekap(pk, aset) {
    const pr = pk.proyek;
    const T_RB = 7.0, T_RR = 4.65, T_RT = 0.5, T_TOTAL = 10.2, T_TTD = 47, T_KEP = 13.5;
    const blok = [];
    pk.rekap.forEach((b) => {
      blok.push({ t: T_RB, jenis: 'band', node: h('div', { class: 'dk-rk-band' }, h('div', { class: 'dk-rk-band-no', text: b.no }), h('div', { class: 'dk-rk-band-nm', text: b.nama })) });
      b.subs.forEach((s) => blok.push({ t: T_RR, node: h('div', { class: 'dk-rk-baris' },
        h('div', { class: 'dk-rk-c1' }), h('div', { class: 'dk-rk-c2', text: s.nama }),
        h('div', { class: 'dk-rk-v', text: bobot4(s.bobot) }), h('div', { class: 'dk-rk-v', text: bobot4(s.lalu) }), h('div', { class: 'dk-rk-v', text: bobot4(s.ini) }), h('div', { class: 'dk-rk-v', text: bobot4(s.sd) })) }));
      blok.push({ t: T_RT, node: h('div', { class: 'dk-rk-tutup' }) });
    });
    const t = pk.total;
    const totalNode = h('div', { class: 'dk-rk-total' }, h('div', { class: 'dk-rk-tl', text: 'Total Bobot Pekerjaan' }),
      h('div', { class: 'dk-rk-tv', text: '100' }), h('div', { class: 'dk-rk-tv', text: koma(t.lalu, 4) }), h('div', { class: 'dk-rk-tv', text: koma(t.ini, 4) }), h('div', { class: 'dk-rk-tv', text: koma(t.sd, 4) }));
    const ttdNode = h('div', { class: 'dk-rk-ttd' },
      h('div', { text: (pr.kotaLaporan || pr.kota || 'Bukaka') + ', ' + pk.tanggalAkhirPendek }), h('div', { class: 'dk-b', text: 'PT. TRI WAHANA KARSA' }),
      aset && aset.ttdPm && pk.persetujuan && pk.persetujuan.disetujui ? h('img', { src: aset.ttdPm, alt: '' }) : h('div', { style: 'height:24mm' }),
      h('div', { class: 'dk-b', text: pk.namaPm || '' }), h('div', { text: 'Project Manager' }));
    const hasil = [];
    let i = 0, pertama = true;
    const KAP_LANJUT = 272 - 13.6 - T_KEP;               // kapasitas halaman lanjutan
    const BUTUH_AKHIR = T_TOTAL + 1 + T_TTD;              // total + tanda tangan harus ikut di halaman terakhir
    const tinggiDari = (a) => { let x = 0; for (let k = a; k < blok.length; k++) x += blok[k].t; return x; };
    while (true) {
      const atas = pertama ? 60.4 : 13.6;
      let sisa = 272 - atas - T_KEP;
      const isi = [];
      // sisa baris muat di halaman ini tetapi total + tanda tangan tidak: tarik beberapa baris ke halaman berikutnya
      let batas = blok.length;
      const sisaBlok = tinggiDari(i);
      if (sisaBlok <= sisa && sisaBlok + BUTUH_AKHIR > sisa) {
        let sb = blok.length, tarik = 0;
        while (sb > i + 1 && tarik < 14) { sb--; tarik += blok[sb].t; }   // tarik secukupnya (sekitar 3 baris) agar tanda tangan ditemani isi tabel
        while (sb > i + 1 && blok[sb - 1].jenis === 'band') sb--;       // judul bagian tidak boleh sendirian di bawah halaman
        batas = sb;
      }
      while (i < batas && blok[i].t <= sisa) { isi.push(blok[i].node); sisa -= blok[i].t; i++; }
      const habis = i >= blok.length;
      const muatTotal = habis && sisa >= T_TOTAL + 1;
      const muatTtd = muatTotal && sisa >= T_TOTAL + 1 + T_TTD;
      const meta = pertama ? [
        A({ x: 13.4, y: 31.6 }, 'REKAPITULASI', 'dk-judul-rk'), A({ x: 13.4, y: 40.4 }, 'BOBOT PEKERJAAN', 'dk-judul-rk'),
        metaBaris('PEKERJAAN', pr.nama, 48.1, 12.8, 36.6), metaBaris('LOKASI', pr.lokasi, 52.4, 12.8, 36.6), metaBaris('PERIODE', pk.periode, 56.8, 12.8, 36.6),
        h('div', { class: 'dk-minggu', style: 'left:159.8mm;top:54.3mm;width:37.8mm' }, 'MINGGU : ' + pk.romawi),
      ] : null;
      hasil.push(halaman([meta, h('div', { class: 'dk-rk-tabel', style: 'left:11.8mm;top:' + atas + 'mm' },
        h('div', { class: 'dk-rk-kepala' }, kepalaTabelRekap()),
        h('div', { class: 'dk-rk-badan' }, isi), muatTotal ? totalNode.cloneNode(true) : null),
        muatTtd ? h('div', { class: 'dk-rk-ttd-pos', style: 'left:11.8mm;top:' + (atas + T_KEP + (272 - atas - T_KEP - sisa) + T_TOTAL + 4) + 'mm' }, ttdNode.cloneNode(true)) : null],
        { lebarLogo: 85, tanpaKepala: !pertama }));
      pertama = false;
      if (habis) {
        if (!muatTotal || !muatTtd) {
          // total dan tanda tangan tidak muat: halaman lanjutan khusus
          hasil.push(halaman([h('div', { class: 'dk-rk-tabel', style: 'left:11.8mm;top:13.6mm' }, muatTotal ? null : totalNode.cloneNode(true)),
            h('div', { class: 'dk-rk-ttd-pos', style: 'left:11.8mm;top:' + (muatTotal ? 20 : 30) + 'mm' }, ttdNode.cloneNode(true))], { tanpaKepala: true }));
        }
        break;
      }
    }
    return hasil;
  }

  // ---------- jadwal (time schedule) ----------
  function jadwal(pk, aset) {
    const j = pk.jadwal, pr = pk.proyek;
    const n = j.minggu.length;
    const X0 = 5.4, LNO = 5.2, LUR = 44.8, LBOB = 9.2;
    const lebarTotal = 286, lebarMgg = (lebarTotal - LNO - LUR - LBOB) / n;
    const tBulan = 3.3, tRange = 2.5, tNomor = 1.9, tBaris0 = 3.7, tGrup0 = 3.7, tRingkas = 4.2;
    const atasTabel = 38.4;
    // tinggi baris dikecilkan bila baris banyak, supaya tanda tangan PM (di bawah tabel) tidak keluar dari halaman atau menimpa footer
    const T_TTD_JS = 28, Y_MAKS = 187;
    const nGrupJs = j.bagian.length, nBarisJs = j.bagian.reduce((a, g) => a + g.baris.length, 0);
    const tersediaJs = Y_MAKS - T_TTD_JS - 6 - tRingkas * 5 - (atasTabel + tBulan + tRange + tNomor);
    const perluJs = nGrupJs * tGrup0 + nBarisJs * tBaris0;
    const skalaJs = perluJs > 0 ? Math.min(1, Math.max(0.45, tersediaJs / perluJs)) : 1;
    const tBaris = Math.round(tBaris0 * skalaJs * 1000) / 1000, tGrup = Math.round(tGrup0 * skalaJs * 1000) / 1000;
    const yBody = atasTabel + tBulan + tRange + tNomor + 0.6;
    // kepala bulan
    const bulanSpan = [];
    j.minggu.forEach((m) => { const l = bulanSpan[bulanSpan.length - 1]; if (l && l.bulan === m.bulan) l.n++; else bulanSpan.push({ bulan: m.bulan, n: 1 }); });
    const kol = (mm) => 'width:' + mm + 'mm';
    const libur = {};
    (j.libur || []).forEach((m) => { libur[m] = true; });
    const kepalaBaris = h('div', { class: 'dk-js-kepala' },
      h('div', { class: 'dk-js-hd dk-js-no', style: kol(LNO) + ';height:' + (tBulan + tRange + tNomor) + 'mm', text: 'NO.' }),
      h('div', { class: 'dk-js-hd dk-js-ur', style: kol(LUR) + ';height:' + (tBulan + tRange + tNomor) + 'mm', text: 'URAIAN PEKERJAAN' }),
      h('div', { class: 'dk-js-hd dk-js-bobot', style: kol(LBOB) + ';height:' + (tBulan + tRange + tNomor) + 'mm' }, 'BOBOT', h('br'), '(%)'),
      h('div', { class: 'dk-js-mgg', style: 'width:' + (lebarMgg * n) + 'mm' },
        h('div', { class: 'dk-js-bulan', style: 'height:' + tBulan + 'mm' }, bulanSpan.map((b) => h('div', { style: 'width:' + (b.n * lebarMgg) + 'mm', text: b.bulan }))),
        h('div', { class: 'dk-js-range', style: 'height:' + tRange + 'mm' }, j.minggu.map((m) => h('div', { style: 'width:' + lebarMgg + 'mm', text: m.a + ' - ' + m.b }))),
        h('div', { class: 'dk-js-nomor', style: 'height:' + tNomor + 'mm' }, j.minggu.map((m) => h('div', { class: libur[m.n] ? 'dk-js-libur' : '', style: 'width:' + lebarMgg + 'mm', text: String(m.n) })))));
    const baris = [];
    let nBaris = 0;
    j.bagian.forEach((g) => {
      baris.push(h('div', { class: 'dk-js-baris dk-js-grup', style: 'height:' + tGrup + 'mm' },
        h('div', { class: 'dk-js-gl', style: 'width:' + (LNO + LUR + LBOB) + 'mm' }, h('b', { text: g.no }), h('b', { text: g.nama })),
        h('div', { class: 'dk-js-gk', style: 'width:' + (lebarMgg * n) + 'mm' })));
      nBaris++;
      g.baris.forEach((s) => {
        baris.push(h('div', { class: 'dk-js-baris', style: 'height:' + tBaris + 'mm' },
          h('div', { class: 'dk-js-no', style: kol(LNO) }), h('div', { class: 'dk-js-nm', style: kol(LUR), text: s.nama }), h('div', { class: 'dk-js-bb', style: kol(LBOB), text: bobot4(s.bobot) }),
          s.sel.map((v, i) => h('div', { class: 'dk-js-sel' + (v ? ' dk-js-isi' : '') + (libur[i + 1] ? ' dk-js-libur' : ''), style: 'width:' + lebarMgg + 'mm;line-height:' + tBaris + 'mm', text: v ? koma(v, 2) : '' }))));
        nBaris++;
      });
    });
    const tinggiBody = nBaris * (tBaris);
    const ringkas = (judul, arr, tebalSaja, desimal, jenis) => h('div', { class: 'dk-js-baris dk-js-rg' + (tebalSaja ? ' dk-b' : ''), style: 'height:' + tRingkas + 'mm' },
      h('div', { class: 'dk-js-rgl', style: 'width:' + (LNO + LUR + LBOB) + 'mm', text: judul }),
      arr.map((v) => {
        if (v == null) return h('div', { class: 'dk-js-rgs', style: 'width:' + lebarMgg + 'mm' });
        if (jenis === 'dev') return h('div', { class: 'dk-js-rgs dk-dev ' + (v >= 0 ? 'dk-dev-p' : 'dk-dev-n'), style: 'width:' + lebarMgg + 'mm', text: (v >= 0 ? '▲ ' + koma(v, 1) : '▼ (' + koma(-v, 1) + ')') });
        return h('div', { class: 'dk-js-rgs', style: 'width:' + lebarMgg + 'mm', text: Math.abs(v) < 0.005 && !tebalSaja ? '0,00' : koma(v, desimal) });
      }));
    const body = h('div', { class: 'dk-js-body' }, baris);
    // kurva: titik di tepi kanan kolom minggu, 0% di dasar baris dan 100% di puncak
    const hBody = baris.length * 0; // dihitung dari data: tinggi nyata = jumlah baris x tinggi
    let tinggi = 0;
    j.bagian.forEach((g) => { tinggi += tGrup + g.baris.length * tBaris; });
    const lebarArea = lebarMgg * n;
    const titik = (arr, sampai) => {
      const p = [[0, 0]];
      arr.forEach((v, i) => { if (v != null && i < sampai) p.push([(i + 1) * lebarMgg, Math.max(0, Math.min(100, v))]); });
      return p;
    };
    const garis = (p, warna, nama) => {
      const d = p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(2) + ',' + (tinggi - q[1] / 100 * tinggi).toFixed(2)).join(' ');
      const dots = p.slice(1).map((q) => '<circle cx="' + q[0].toFixed(2) + '" cy="' + (tinggi - q[1] / 100 * tinggi).toFixed(2) + '" r="0.55" fill="' + warna + '"/>').join('');
      return '<path d="' + d + '" fill="none" stroke="' + warna + '" stroke-width="0.35" stroke-linejoin="round" data-nama="' + nama + '"/>' + dots;
    };
    const kurva = svgDari('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + lebarArea.toFixed(2) + ' ' + tinggi.toFixed(2) + '" width="' + lebarArea + 'mm" height="' + tinggi + 'mm">'
      + garis(titik(j.realSd, j.mingguLaporan), WARNA.navy, 'realisasi') + garis(titik(j.rencanaSd, n), WARNA.oranyeTua, 'rencana') + '</svg>', 'dk-js-kurva');
    kurva.setAttribute('style', 'left:' + (LNO + LUR + LBOB) + 'mm;top:0;width:' + lebarArea + 'mm;height:' + tinggi + 'mm');
    // keterangan hari raya: kotak abu memanjang di kolom minggu libur, teks tegak seperti contoh ("LIBUR HARI RAYA IDUL FITRI")
    const liburNama = j.liburNama || {};
    Object.keys(liburNama).forEach((k) => {
      const no = Number(k);
      if (!(no >= 1 && no <= n) || !String(liburNama[k] || '').trim()) return;
      body.appendChild(h('div', { class: 'dk-js-lbl-libur', style: 'left:' + (LNO + LUR + LBOB + (no - 1) * lebarMgg) + 'mm;top:0;width:' + lebarMgg + 'mm;height:' + tinggi + 'mm' },
        h('span', { text: 'LIBUR HARI RAYA ' + String(liburNama[k]).trim().toUpperCase() })));
    });
    body.appendChild(kurva);
    const dev = j.deviasi.map((v) => (v == null ? null : v));
    const isi = [
      h('div', { class: 'dk-js-judul', text: 'TIME SCHEDULE' }),
      h('div', { class: 'dk-js-meta' }, h('div', null, h('span', { text: 'PEKERJAAN' }), h('span', { text: ': ' + pr.nama })), h('div', null, h('span', { text: 'LOKASI' }), h('span', { text: ': ' + pr.lokasi })),
        h('div', null, h('span', { text: 'TAHUN' }), h('span', { text: ': ' + (j.minggu.length ? j.minggu[0].tahun : '') }))),
      h('div', { class: 'dk-js-tabel', style: 'left:' + X0 + 'mm;top:' + atasTabel + 'mm;width:' + lebarTotal + 'mm' },
        kepalaBaris, body,
        h('div', { class: 'dk-js-ringkas' },
          ringkas('Rencana Progress Minggu Ini', j.rencanaIni, false, 2),
          ringkas('Rencana Progress s/d Minggu Ini', j.rencanaSd, true, 2),
          ringkas('Realisasi Progress Minggu Ini', j.realIni, false, 2),
          ringkas('Realisasi Progress s/d Minggu Ini', j.realSd, true, 2),
          ringkas('Deviasi', dev, true, 1, 'dev'))),
    ];
    const yBawah = atasTabel + tBulan + tRange + tNomor + tinggi + tRingkas * 5 + 6;
    isi.push(h('div', { class: 'dk-js-ttd', style: 'left:240mm;top:' + yBawah + 'mm;width:66mm' },
      h('div', { text: (pr.kotaLaporan || pr.kota || 'Bukaka') + ', ' + pk.tanggalAkhirPendek }), h('div', { class: 'dk-b', text: 'PT. TRI WAHANA KARSA' }),
      aset && aset.ttdPm && pk.persetujuan && pk.persetujuan.disetujui ? h('img', { src: aset.ttdPm, alt: '' }) : h('div', { style: 'height:16mm' }),
      h('div', { class: 'dk-b', text: pk.namaPm || '' }), h('div', { text: 'Project Manager' })));
    return h('section', { class: 'dk-page dk-lanskap' },
      h('div', { class: 'dk-wm', style: 'left:105mm;top:55mm;width:120mm' }, svgDari(LOGO_MARK)),
      kepala(76, 8.4, 7.2), isi, kaki(true));
  }

  // ---------- dokumentasi foto ----------
  function dokumentasi(pk) {
    const pr = pk.proyek;
    const fotos = pk.foto && pk.foto.length ? pk.foto : [];
    const jml = Math.max(1, Math.ceil(fotos.length / 6));
    const hasil = [];
    for (let p = 0; p < jml; p++) {
      const grid = [];
      fotos.slice(p * 6, p * 6 + 6).forEach((f, i) => {
        const kol = i % 2, brs = Math.floor(i / 2);
        grid.push(h('div', { class: 'dk-dok-item', style: 'left:' + (kol ? 107.2 : 14.3) + 'mm;top:' + (56.8 + brs * 74.8) + 'mm' },
          h('img', { src: f.src, alt: '' }), h('div', { class: 'dk-dok-ket' }, h('span', { class: 'dk-dok-titik' }), h('span', { text: f.ket || '' }))));
      });
      if (!fotos.length) grid.push(h('div', { class: 'dk-dok-kosong', text: 'Belum ada foto dokumentasi untuk minggu ini.' }));
      hasil.push(halaman([
        A({ x: 13.4, y: 34.2 }, 'DOKUMENTASI PEKERJAAN', 'dk-judul-rk dk-judul-dok'),
        A({ x: 13.4, y: 42.1 }, 'PEKERJAAN', 'dk-meta'), A({ x: 34.4, y: 42.1 }, ': ' + pr.nama, 'dk-meta'),
        A({ x: 13.4, y: 46.2 }, 'LOKASI', 'dk-meta'), A({ x: 34.4, y: 46.2 }, ': ' + pr.lokasi, 'dk-meta'),
        A({ x: 13.4, y: 50.3 }, 'PERIODE', 'dk-meta'), A({ x: 34.4, y: 50.3 }, ': ' + pk.periode, 'dk-meta'),
        grid,
      ], { lebarLogo: 94, logoKiri: 8, logoAtas: 8, kelas: 'dk-p-dok' }));
    }
    return hasil;
  }

  // ---------- uraian bobot per bab ----------
  const T_BAND = 6.0, T_ITEM = 4.54, T_ISI = 5.2, T_KEPALA = 15.9;
  function kepalaUraian() {
    return h('div', { class: 'dk-ur-kepala' },
      h('div', { class: 'dk-ur-h dk-ur-c1', text: 'NO.' }), h('div', { class: 'dk-ur-h dk-ur-c2', text: 'URAIAN PEKERJAAN' }), h('div', { class: 'dk-ur-h dk-ur-c3' }, 'BOBOT', h('br'), '(%)'),
      h('div', { class: 'dk-ur-h dk-ur-g1', text: 'FISIK (%)' }), h('div', { class: 'dk-ur-h dk-ur-g2', text: 'BOBOT (%)' }),
      ['Mgg. Lalu', 'Mgg. Ini', 's/d Mgg Ini', 'Mgg. Lalu', 'Mgg. Ini', 's/d Mgg Ini'].map((t, i) => h('div', { class: 'dk-ur-o dk-ur-o' + (i + 1), text: t })),
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n, i) => h('div', { class: 'dk-ur-n dk-ur-n' + (i + 1), text: n })));
  }

  function barisItem(it) {
    return h('div', { class: 'dk-ur-r' }, h('div', { class: 'dk-ur-ca', text: it.no }), h('div', { class: 'dk-ur-cb', text: it.uraian }),
      h('div', { class: 'dk-ur-cv', text: bobot4(it.bobot) }), h('div', { class: 'dk-ur-cv', text: fisik(it.fL) }), h('div', { class: 'dk-ur-cv', text: fisik(it.fI) }), h('div', { class: 'dk-ur-cv', text: fisik(it.fS) }),
      h('div', { class: 'dk-ur-cv', text: bobot4(it.bL) }), h('div', { class: 'dk-ur-cv', text: bobot4(it.bI) }), h('div', { class: 'dk-ur-cv', text: bobot4(it.bS) }));
  }

  /** Memecah satu bab menjadi halaman berdasarkan tinggi baris (mm). */
  function uraianBab(bab, pk) {
    const pr = pk.proyek;
    const hasil = [];
    const huruf = (i) => String.fromCharCode(65 + i);
    // daftar blok: {tinggi, node, jenis}
    const blok = [];
    bab.subs.forEach((s) => {
      blok.push({ jenis: 'sub', tinggi: T_BAND, node: h('div', { class: 'dk-ur-band dk-ur-biru', text: s.nama }) });
      s.grup.forEach((g, gi) => {
        blok.push({ jenis: 'grup', tinggi: T_BAND, node: h('div', { class: 'dk-ur-band dk-ur-oranye' }, h('b', { text: huruf(gi) }), h('b', { text: g.nama })) });
        g.items.forEach((it) => blok.push({ jenis: 'item', tinggi: T_ITEM * Math.max(1, Math.ceil(String(it.uraian).length / 46)), node: barisItem(it) }));
        blok.push({ jenis: 'isi', tinggi: T_ISI + 1.2, node: h('div', { class: 'dk-ur-isi' }) });
      });
    });
    let i = 0, hal = 0;
    while (i < blok.length || hal === 0) {
      const pertama = hal === 0;
      const atas = pertama ? 64.5 : 13.6;
      const batas = 273.5;
      let sisa = batas - atas - T_KEPALA;
      const isiHal = [];
      while (i < blok.length) {
        const b = blok[i];
        let butuh = b.tinggi;
        if (b.jenis === 'grup' && blok[i + 1]) butuh += T_ITEM + 1; // pita grup tidak boleh sendirian di dasar halaman
        if (b.jenis === 'sub') butuh += T_BAND + T_ITEM + 1;
        if (butuh > sisa && isiHal.length) break;
        if (b.jenis === 'isi' && !isiHal.length) { i++; continue; }
        isiHal.push(b.node); sisa -= b.tinggi; i++;
      }
      const meta = pertama ? [
        A({ x: 4.8, y: 43.5 }, 'URAIAN BOBOT PEKERJAAN', 'dk-judul-rk dk-judul-ur'),
        metaBaris('PEKERJAAN', bab.judul, 51.3, 5.7, 28), metaBaris('LOKASI', pr.lokasi, 56.2, 5.7, 28), metaBaris('PERIODE', pk.periode, 60.5, 5.7, 28),
        h('div', { class: 'dk-minggu', style: 'left:156.5mm;top:58mm;width:48.3mm' }, 'MINGGU : ' + pk.romawi),
      ] : null;
      hasil.push(halaman([meta, h('div', { class: 'dk-ur-tabel', style: 'left:4.8mm;top:' + atas + 'mm' }, kepalaUraian(), h('div', { class: 'dk-ur-badan' }, isiHal))],
        { lebarLogo: 94, logoKiri: 8, logoAtas: 8, tanpaKepala: !pertama, wm: true }));
      hal++;
      if (i >= blok.length) break;
    }
    return hasil;
  }

  // ---------- paket ----------
  function siapkanData(pk, aset) {
    const t = String(pk.tanggalAkhir || '').split(' ');
    pk.tanggalAkhirPendek = t.length === 3 ? t.join(' ') : pk.tanggalAkhir;
    pk.namaPm = pk.namaPm || (pk.proyek && pk.proyek.pm) || '';
    return pk;
  }

  /** Halaman laporan mingguan tanpa sampul awal (dipakai juga oleh paket penagihan). */
  function isiLaporan(pk, aset, judulBobot) {
    const pr = pk.proyek;
    const hal = [];
    hal.push(sampulBab('Bobot Keseluruhan', 'Pekerjaan', pr));
    rekap(pk, aset).forEach((x) => hal.push(x));
    hal.push(jadwal(pk, aset));
    dokumentasi(pk).forEach((x) => hal.push(x));
    pk.halaman.forEach((bab) => {
      hal.push(sampulBab('Bobot Pekerjaan', bab.sampul || bab.judul, pr));
      uraianBab(bab, pk).forEach((x) => hal.push(x));
    });
    return hal;
  }

  function paketLaporan(pk, aset) {
    siapkanData(pk, aset);
    const pr = pk.proyek;
    const hal = [sampul('WEEKLY', 'PROGRESS', pr, 'WEEK - ' + pk.minggu, pk.periode.replace(/^(\d+)\s*-\s*(\d+)\s+(\w+)\s+(\d+)$/, '$1 - $2 $3 $4').toUpperCase())];
    isiLaporan(pk, aset).forEach((x, i) => { if (i === 0) return; hal.push(x); });
    return h('div', { class: 'dk-dok' }, hal);
  }

  function paketTagihan(dk, aset) {
    const pr = dk.proyek;
    const sampulPr = { foto: dk.paket ? dk.paket.proyek.foto : '', sampul1: dk.kontrak.sampul1, sampul2: dk.kontrak.sampul2, nama: pr.nama, alamat: dk.kontrak.alamatSampul };
    const hal = [];
    const serah = dk.jenis === 'serah';
    hal.push(sampul(serah ? 'SERAH TERIMA' : 'PERMOHONAN', serah ? 'PERTAMA' : 'PEMBAYARAN', sampulPr,
      serah ? 'SERAH TERIMA' : (dk.jenis === 'uangmuka' ? 'UANG MUKA' : 'TERMIJN - ' + dk.dok.romawi), serah ? 'PERTAMA' : dk.dok.bulanTahun));
    hal.push(invoice(dk));
    hal.push(sertifikasi(dk));
    hal.push(beritaAcara(dk));
    if (dk.paket) {
      const pk = siapkanData(dk.paket, aset);
      pk.namaPm = dk.kontrak.pm;
      isiLaporan(pk, aset).forEach((x) => hal.push(x));
    }
    return h('div', { class: 'dk-dok' }, hal);
  }

  window.TWK_CETAK = { paketLaporan: paketLaporan, paketTagihan: paketTagihan, pasangFont: pasangFont };
})();
