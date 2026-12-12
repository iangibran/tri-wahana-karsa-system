/* Aplikasi satu halaman: beranda, lapangan (pengawas), dan direksi.
 * Tanpa framework. Semua teks dari data dimasukkan dengan textContent (aman dari penyisipan HTML). */
(function () {
  'use strict';
  const T = window.TWK;
  const API = T.api;
  const layar = document.getElementById('layar');
  const banner = document.getElementById('banner');
  const btnKeluar = document.getElementById('btn-keluar');
  const footerInfo = document.getElementById('footer-info');
  const CFG = window.TWK_CONFIG || {};
  const MODE_CONTOH = /[?&]contoh=1/.test(location.search); // hanya pratinjau tampilan, bukan data proyek

  // Sesi: PIN hanya di sessionStorage (hilang saat tab ditutup), tidak pernah di localStorage.
  const sesi = {
    get() { try { return JSON.parse(sessionStorage.getItem('twk-sesi') || 'null'); } catch (e) { return null; } },
    set(v) { sessionStorage.setItem('twk-sesi', JSON.stringify(v)); },
    clear() { sessionStorage.removeItem('twk-sesi'); },
  };

  // ---------- util DOM ----------
  function h(tag, attrs, ...anak) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    anak.flat(Infinity).forEach((c) => {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }
  function tampil(...nodes) {
    // buang null/false agar tidak tampil sebagai teks "null"
    layar.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
    layar.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  function pesan(jenis, teks) {
    if (!teks) { banner.hidden = true; banner.textContent = ''; return; }
    banner.className = 'banner ' + jenis; banner.textContent = teks; banner.hidden = false;
  }
  function muat(teks) { tampil(h('p', { class: 'muat', text: teks || 'Memuat…' })); }
  function kosong(judul, uraian, aksi) {
    return h('div', { class: 'card kosong' }, h('strong', { text: judul }), h('p', { text: uraian }), aksi || null);
  }
  function kembali(hash, teks) {
    return h('a', { class: 'btn btn-sekunder', href: hash, text: teks || '← Kembali' });
  }
  function footer() { footerInfo.textContent = CFG.NAMA_PERUSAHAAN + ' · ' + (new Date()).getFullYear(); }

  // ---------- panggil API dengan penanganan galat seragam ----------
  async function panggil(aksi, data) {
    if (MODE_CONTOH) return contoh(aksi, data);
    return API.panggil(aksi, data);
  }
  function galat(err, ulang) {
    pesan('bad', API.pesanGalat(err));
    if (ulang) {
      tampil(kosong('Data belum bisa ditampilkan', API.pesanGalat(err),
        h('button', { class: 'btn btn-besar', type: 'button', onclick: ulang, text: 'Coba lagi' })));
    } else {
      tampil(kosong('Data belum bisa ditampilkan', API.pesanGalat(err)));
    }
  }

  // ---------- Beranda ----------
  function beranda() {
    pesan(null);
    btnKeluar.hidden = !sesi.get();
    tampil(
      h('div', { class: 'hero' },
        h('h1', { text: 'Selamat datang' }),
        h('p', { text: 'Pilih sesuai pekerjaan Anda hari ini.' })),
      MODE_CONTOH ? h('div', { class: 'banner warn', text: 'Mode pratinjau: data di layar ini adalah CONTOH, bukan data proyek.' }) : null,
      h('div', { class: 'pilihan' },
        h('a', { href: '#/masuk/lapangan' },
          h('span', { class: 'ikon', 'aria-hidden': 'true', text: '👷' }),
          h('span', { class: 'judul', text: 'Isi progres lapangan' }),
          h('span', { class: 'desk', text: 'Untuk pengawas. Catat progres pekerjaan minggu ini dan kirim ke PM.' })),
        h('a', { href: '#/masuk/direksi' },
          h('span', { class: 'ikon', 'aria-hidden': 'true', text: '📊' }),
          h('span', { class: 'judul', text: 'Lihat ringkasan proyek' }),
          h('span', { class: 'desk', text: 'Untuk direksi. Lihat progres, nilai pekerjaan, dan tagihan.' }))),
    );
  }

  // ---------- Masuk dengan PIN ----------
  function masuk(peran) {
    const judul = peran === 'direksi' ? 'Ringkasan proyek' : 'Isi progres lapangan';
    pesan(null);
    const input = h('input', { id: 'pin', type: 'password', inputmode: 'numeric', autocomplete: 'off',
      class: 'pin-input', 'aria-describedby': 'pin-bantu', maxlength: '8', required: true });
    const galatEl = h('p', { class: 'pesan-galat', role: 'alert', id: 'pin-galat' });
    const tombol = h('button', { class: 'btn btn-besar', type: 'submit', text: 'Masuk' });
    const form = h('form', { class: 'card', novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        const pin = input.value.trim();
        galatEl.textContent = '';
        if (pin.length < 4) { galatEl.textContent = 'PIN minimal 4 angka.'; input.focus(); return; }
        tombol.disabled = true; tombol.textContent = 'Memeriksa…';
        try {
          const hasil = await panggil('login', { pin, peran });
          if (!MODE_CONTOH && hasil.peran && hasil.peran !== peran) throw new Error('PIN ini bukan untuk halaman ini.');
          sesi.set({ peran, pin: MODE_CONTOH ? 'contoh' : pin, nama: hasil.nama, bolehBuat: hasil.bolehBuat !== false, proyek: hasil.proyek || [] });
          location.hash = peran === 'direksi' ? '#/direksi' : '#/lapangan';
        } catch (err) {
          galatEl.textContent = API.pesanGalat(err);
          tombol.disabled = false; tombol.textContent = 'Masuk';
          input.select(); input.focus();
        }
      } },
      h('div', { class: 'field' },
        h('label', { for: 'pin', text: 'Masukkan PIN Anda' }),
        input,
        h('p', { id: 'pin-bantu', class: 'kecil muted', text: 'PIN adalah 6 angka yang diberikan admin. Jangan bagikan ke orang lain.' })),
      galatEl,
      tombol);
    tampil(h('h1', { text: judul }), kembali('#/', '← Beranda'), form);
    setTimeout(() => input.focus(), 50);
  }

  // ---------- LAPANGAN ----------
  function langkahIndikator(aktif) {
    const daftar = ['Proyek', 'Minggu', 'Isi progres', 'Kirim'];
    return h('ol', { class: 'langkah', 'aria-label': 'Langkah' },
      daftar.map((t, i) => h('li', { class: i + 1 === aktif ? 'aktif' : (i + 1 < aktif ? 'selesai' : '') },
        (i + 1) + '. ' + t)));
  }
  function badgeStatus(s) {
    const map = { Draft: ['draf', 'Draf (belum dikirim)'], Diajukan: ['kirim', 'Menunggu PM'], Final: ['final', 'Dikunci PM'] };
    const m = map[s] || ['kosong', 'Belum diisi'];
    return h('span', { class: 'badge ' + m[0], text: m[1] });
  }
  function kunciDraf(pid, w) { return 'twk-draf-' + pid + '-' + w; }
  function bacaDraf(pid, w) { try { return JSON.parse(localStorage.getItem(kunciDraf(pid, w)) || 'null'); } catch (e) { return null; } }
  function simpanDrafLokal(pid, w, nilai, catatan) {
    localStorage.setItem(kunciDraf(pid, w), JSON.stringify({ nilai, catatan, waktu: new Date().toISOString() }));
  }

  async function lapanganProyek() {
    const s = sesi.get();
    if (!s || s.peran !== 'pengawas') { location.hash = '#/masuk/lapangan'; return; }
    const daftar = s.proyek || [];
    btnKeluar.hidden = false;
    if (!daftar.length) {
      tampil(h('h1', { text: 'Halo, ' + (s.nama || '') }), kosong('Belum ada proyek', 'PIN ini belum ditugaskan ke proyek. Hubungi admin.'));
      return;
    }
    tampil(
      h('h1', { text: 'Halo, ' + s.nama }),
      h('p', { class: 'muted', text: 'Pilih proyek yang akan Anda isi.' }),
      langkahIndikator(1),
      h('div', { class: 'daftar-pilih' }, daftar.map((p) => h('button', { class: 'pilih-item', type: 'button',
        onclick: () => { location.hash = '#/lapangan/' + encodeURIComponent(p.id); } },
        h('span', { class: 'kode', text: p.id }),
        h('span', { class: 'nama', text: p.nama }),
        h('span', { class: 'sub', text: p.lokasi || '' }))))
    );
  }

  function mingguPilihan(p) {
    const cw = T.mingguBerjalan(new Date(p.mulai));
    const daftar = [];
    for (let w = Math.max(1, cw - 2); w <= cw; w++) daftar.push(w);
    return daftar.reverse();
  }

  function lapanganMinggu(pid) {
    const s = sesi.get();
    if (!s) { location.hash = '#/masuk/lapangan'; return; }
    const p = (s.proyek || []).find((x) => x.id === pid);
    if (!p) { location.hash = '#/lapangan'; return; }
    const minggu = mingguPilihan(p);
    tampil(
      h('h1', { text: p.nama }),
      langkahIndikator(2),
      h('p', { class: 'muted', text: 'Pilih minggu yang akan diisi. Minggu berjalan ada di paling atas.' }),
      h('div', { class: 'daftar-pilih' }, minggu.map((w, i) => {
        const periode = T.periodeMinggu(new Date(p.mulai), w).label;
        return h('button', { class: 'pilih-item', type: 'button',
          onclick: () => { location.hash = '#/lapangan/' + encodeURIComponent(pid) + '/minggu/' + w; } },
          h('span', { class: 'kode', text: 'MINGGU KE-' + w + (i === 0 ? ' (BERJALAN)' : '') }),
          h('span', { class: 'nama', text: periode }));
      })),
      h('div', { class: 'bilah-bawah' }, kembali('#/lapangan', '← Ganti proyek'))
    );
  }

  async function lapanganIsi(pid, w) {
    const s = sesi.get();
    if (!s) { location.hash = '#/masuk/lapangan'; return; }
    const p = (s.proyek || []).find((x) => x.id === pid);
    if (!p) { location.hash = '#/lapangan'; return; }
    muat('Mengambil daftar pekerjaan…');
    let data;
    try {
      data = await panggil('minggu', { pin: s.pin, pid, minggu: w });
    } catch (err) { galat(err, () => lapanganIsi(pid, w)); return; }

    const terkunci = data.status === 'Final';
    const draf = bacaDraf(pid, w);
    const nilai = {};
    (data.items || []).forEach((it) => {
      const dr = draf && draf.nilai && draf.nilai[it.id] != null ? draf.nilai[it.id] : null;
      nilai[it.id] = dr != null ? dr : (it.fisikSd != null ? it.fisikSd : it.fisikLalu || 0);
    });
    const catatanIsi = h('textarea', { id: 'catatan', 'aria-label': 'Catatan untuk PM (opsional)', maxlength: '500',
      placeholder: 'Contoh: hujan dua hari, pekerja kurang satu orang', text: (draf && draf.catatan) || data.catatan || '' });
    const ringkas = h('p', { class: 'kecil', 'aria-live': 'polite' });
    const galatBox = h('div', { role: 'alert' });
    const daftarItem = h('div', { id: 'daftar-item' });
    const cari = h('input', { type: 'text', id: 'cari', placeholder: 'Cari pekerjaan…', 'aria-label': 'Cari pekerjaan',
      oninput: () => gambarItem() });
    let sembunyikanSelesai = false, hanyaBerubah = false;
    const cbSelesai = h('input', { type: 'checkbox', id: 'hide100', onchange: (e) => { sembunyikanSelesai = e.target.checked; gambarItem(); } });
    const cbBerubah = h('input', { type: 'checkbox', id: 'hideChanged', onchange: (e) => { hanyaBerubah = e.target.checked; gambarItem(); } });
    const filterBar = h('div', { class: 'filter-bar' }, cari,
      h('label', { class: 'cb', for: 'hide100' }, cbSelesai, ' Sembunyikan yang sudah 100%'),
      h('label', { class: 'cb', for: 'hideChanged' }, cbBerubah, ' Hanya yang berubah minggu ini'));
    const barLalu = (v) => h('div', { class: 'bar lalu', role: 'presentation' }, h('span', { style: 'width:' + Math.min(100, v) + '%' }));

    function hitungRingkas() {
      const entries = Object.keys(nilai).map((id) => ({ id, nilai: nilai[id] }));
      const c = T.hitungBobot(data.items || [], Object.fromEntries((data.items || []).map((it) => [it.id, { [w - 1]: it.fisikLalu, [w]: Number(nilai[it.id]) || 0 }])), w);
      ringkas.textContent = 'Bobot s/d minggu ini: ' + T.persen(c.sd, 2) +
        (data.rencanaSd != null ? ' · Rencana s/d: ' + T.persen(data.rencanaSd, 2) : '');
      return entries;
    }

    function gambarItem() {
      const q = cari.value.trim().toLowerCase();
      const tampilItems = (data.items || []).filter((it) => {
        if (q && !(it.uraian + ' ' + (it.bagian || '') + ' ' + (it.sub || '')).toLowerCase().includes(q)) return false;
        if (sembunyikanSelesai && (Number(nilai[it.id]) || 0) >= 100) return false;
        if (hanyaBerubah && (Number(nilai[it.id]) || 0) === (it.fisikLalu || 0)) return false;
        return true;
      });
      if (!tampilItems.length) {
        daftarItem.replaceChildren(h('p', { class: 'kosong', text: 'Tidak ada pekerjaan yang cocok dengan pencarian atau filter.' }));
        return;
      }
      daftarItem.replaceChildren(...tampilItems.map((it) => {
        const inp = h('input', { type: 'number', inputmode: 'decimal', min: '0', max: '100', step: '1',
          value: String(nilai[it.id]), 'aria-label': 'Progres ' + it.uraian + ' (persen)', disabled: terkunci,
          'aria-describedby': 'g-' + it.id, id: 'in-' + it.id });
        const bagian = [it.bagian, it.sub].filter(Boolean).join(' · ');
        const pesanEl = h('div', { class: 'pesan-galat', id: 'g-' + it.id, role: 'alert' });
        const set = (v) => {
          const x = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
          nilai[it.id] = x;
          inp.value = String(x);
          validasi(); cekTombol();
        };
        function validasi() {
          const err = T.validasiIsian([it], { [it.id]: { [w - 1]: it.fisikLalu } }, w, [{ id: it.id, nilai: nilai[it.id] }]);
          pesanEl.textContent = err.length ? err[0].replace(it.uraian + ': ', '') : '';
          inp.setAttribute('aria-invalid', err.length ? 'true' : 'false');
          return err.length === 0;
        }
        inp.addEventListener('input', () => { nilai[it.id] = inp.value === '' ? NaN : Number(inp.value); validasi(); hitungRingkas(); });
        inp.addEventListener('change', () => { if (!isNaN(nilai[it.id])) set(nilai[it.id]); });
        const tombolKurang = h('button', { type: 'button', 'aria-label': 'Kurangi 5 persen', disabled: terkunci,
          onclick: () => set((nilai[it.id] || 0) - 5), text: '−' });
        const tombolTambah = h('button', { type: 'button', 'aria-label': 'Tambah 5 persen', disabled: terkunci,
          onclick: () => set((nilai[it.id] || 0) + 5), text: '+' });
        return h('article', { class: 'item-kartu' },
          h('p', { class: 'uraian', text: it.uraian }),
          h('p', { class: 'info', text: (bagian ? bagian + ' · ' : '') + 'Bobot ' + T.persen(it.bobot, 2) + ' dari proyek' }),
          h('div', { class: 'kontrol' },
            tombolKurang,
            h('div', { class: 'satuan' }, h('label', { class: 'sr-only', for: 'in-' + it.id, text: 'Progres (persen)' }), inp),
            tombolTambah),
          h('p', { class: 'kecil muted' }, 'Minggu lalu: ' + T.persen(it.fisikLalu || 0, 0)),
          barLalu(it.fisikLalu || 0),
          pesanEl);
      }));
      hitungRingkas();
    }

    function cekTombol() {
      const semua = (data.items || []).every((it) => T.validasiIsian([it], { [it.id]: { [w - 1]: it.fisikLalu } }, w, [{ id: it.id, nilai: nilai[it.id] }]).length === 0 && !isNaN(nilai[it.id]));
      btnKirim.disabled = terkunci || !semua;
      btnDraf.disabled = terkunci || !semua;
    }

    async function kirim(kirimKePM) {
      const entries = (data.items || []).map((it) => ({ id: it.id, nilai: nilai[it.id] }));
      if (entries.some((e) => isNaN(e.nilai))) { galatBox.replaceChildren(h('p', { class: 'pesan-galat', text: 'Ada kolom progres yang masih kosong. Isi dulu.' })); return; }
      const errs = T.validasiIsian(data.items || [], Object.fromEntries((data.items || []).map((it) => [it.id, { [w - 1]: it.fisikLalu }])), w, entries);
      if (errs.length) { galatBox.replaceChildren(h('p', { class: 'pesan-galat', text: 'Periksa dulu: ' + errs.slice(0, 3).join('; ') })); return; }
      btnDraf.disabled = btnKirim.disabled = true;
      galatBox.replaceChildren();
      try {
        await panggil('simpan', { pin: s.pin, pid, minggu: w, entries, catatan: catatanIsi.value.trim(), kirim: kirimKePM });
        localStorage.removeItem(kunciDraf(pid, w));
        lapanganSelesai(pid, w, kirimKePM);
      } catch (err) {
        // Jika jaringan putus, simpan lokal agar tidak hilang.
        simpanDrafLokal(pid, w, Object.fromEntries(entries.map((e) => [e.id, e.nilai])), catatanIsi.value.trim());
        galatBox.replaceChildren(h('p', { class: 'pesan-galat', role: 'alert', text: API.pesanGalat(err) + ' Isian disimpan sementara di HP ini.' }));
        btnDraf.disabled = btnKirim.disabled = false;
      }
    }

    function simpanLokalDulu() {
      simpanDrafLokal(pid, w, Object.fromEntries((data.items || []).map((it) => [it.id, nilai[it.id]])), catatanIsi.value.trim());
      pesan('ok', 'Isian disimpan di HP ini. Anda bisa melanjutkannya nanti.');
      setTimeout(() => pesan(null), 4000);
    }

    const btnDraf = h('button', { class: 'btn btn-sekunder', type: 'button', onclick: () => kirim(false), text: 'Simpan draf' });
    const btnKirim = h('button', { class: 'btn btn-oranye', type: 'button', onclick: () => {
      if (confirm('Kirim progres minggu ini ke PM? Setelah dikirim, Anda tidak bisa mengubahnya kecuali PM membukanya kembali.')) kirim(true);
    }, text: 'Kirim ke PM' });

    tampil(
      h('h1', { text: p.nama }),
      langkahIndikator(3),
      h('div', { class: 'card', style: 'margin-bottom:12px' },
        h('p', { class: 'kecil muted', text: 'Minggu ke-' + w + ' · ' + (data.periode || T.periodeMinggu(new Date(p.mulai), w).label) }),
        h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, badgeStatus(data.status || ''),
          terkunci ? h('span', { class: 'kecil', text: 'Minggu ini sudah dikunci PM.' }) : null),
        data.catatanPm ? h('p', { class: 'kecil', text: 'Catatan PM: ' + data.catatanPm }) : null,
        ringkas),
      terkunci ? h('div', { class: 'banner warn', text: 'Minggu ini sudah dikunci. Hubungi PM untuk membuka kembali.' }) : null,
      filterBar,
      daftarItem,
      h('h2', { text: 'Dokumentasi foto' }),
      formFoto(p, w),
      h('label', { for: 'catatan', text: 'Catatan untuk PM (opsional)' }),
      catatanIsi,
      galatBox,
      h('div', { class: 'bilah-bawah' }, kembali('#/lapangan/' + encodeURIComponent(pid), '← Minggu'), btnDraf, btnKirim),
    );
    gambarItem();
    cekTombol();
  }

  function lapanganSelesai(pid, w, dikirim) {
    tampil(
      h('h1', { text: dikirim ? 'Terkirim ke PM' : 'Draf tersimpan' }),
      h('div', { class: 'card' },
        h('p', { text: dikirim ? 'Progres minggu ke-' + w + ' sudah dikirim. PM akan meninjaunya.' : 'Draf minggu ke-' + w + ' tersimpan. Anda bisa melanjutkannya nanti.' }),
        h('div', { style: 'margin-top:16px;display:grid;gap:10px' },
          h('a', { class: 'btn btn-besar', href: '#/lapangan', text: 'Kembali ke daftar proyek' }))));
  }

  // ---------- DIREKSI ----------
  let proyekAktifDireksi = null; // proyek yang terakhir dipilih di Ringkasan
  async function direksi() {
    const s = sesi.get();
    if (!s || s.peran !== 'direksi') { location.hash = '#/masuk/direksi'; return; }
    btnKeluar.hidden = false;
    muat('Memuat ringkasan…');
    let data;
    try { data = await panggil('dashboard', { pin: s.pin }); } catch (err) { galat(err, direksi); return; }
    const list = data.proyek || [];
    if (!list.length) {
      tampil(h('h1', { text: 'Ringkasan proyek' }), kosong('Belum ada proyek', 'Data proyek belum tersedia di sistem.'));
      return;
    }
    let aktif = (list.find((x) => x.id === proyekAktifDireksi) || list[0]).id;
    const pilih = h('select', { id: 'pilih-proyek', 'aria-label': 'Pilih proyek',
      onchange: (e) => { aktif = e.target.value; proyekAktifDireksi = aktif; gambar(); } },
      list.map((p) => h('option', { value: p.id, text: p.nama, selected: p.id === aktif })));
    const isi = h('div', { id: 'isi-direksi' });
    tampil(
      h('h1', { text: 'Ringkasan proyek' }),
      h('p', { class: 'muted kecil', text: 'Halo, ' + (s.nama || '') + '. Data diperbarui: ' + (data.diperbarui || '-') }),
      s.bolehBuat === false ? null : h('button', { class: 'btn btn-sekunder', type: 'button', style: 'max-width:260px;margin-bottom:14px', onclick: () => formTambahProyekRab(), text: '+ Tambah proyek' }),
      h('div', { class: 'filter' },
        h('div', { class: 'field' }, h('label', { for: 'pilih-proyek', text: 'Proyek' }), pilih),
      ),
      isi,
    );

    function gambar() {
      const p = list.find((x) => x.id === aktif);
      isi.replaceChildren(p ? kartuProyek(p) : kosong('Proyek tidak ditemukan', 'Pilih proyek lain.'));
    }
    gambar();
  }

  /** Formulir tambah proyek baru (hanya direksi). Menyimpan satu baris ke sheet PROYEK. */
  function formTambahProyek() {
    pesan(null);
    const f = {
      id: h('input', { type: 'text', id: 'tp-id', maxlength: '6', placeholder: 'Contoh: MNB', autocomplete: 'off' }),
      nama: h('input', { type: 'text', id: 'tp-nama', placeholder: 'Nama pekerjaan' }),
      lokasi: h('input', { type: 'text', id: 'tp-lokasi', placeholder: 'Lokasi proyek' }),
      kota: h('input', { type: 'text', id: 'tp-kota', placeholder: 'Kota tanda tangan' }),
      mulai: h('input', { type: 'date', id: 'tp-mulai' }),
      minggu: h('input', { type: 'number', id: 'tp-minggu', min: '1', placeholder: 'Jumlah minggu' }),
      nilai: h('input', { type: 'number', id: 'tp-nilai', min: '0', placeholder: 'Nilai kontrak (Rp)' }),
    };
    const galat = h('p', { class: 'pesan-galat', role: 'alert' });
    const tombol = h('button', { class: 'btn btn-besar', type: 'submit', text: 'Simpan proyek' });
    const form = h('form', { class: 'card', novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        galat.textContent = '';
        tombol.disabled = true;
        tombol.textContent = 'Menyimpan…';
        try {
          const hasil = await panggil('tambahProyek', { pin: sesi.get().pin, proyek: {
            id: f.id.value, nama: f.nama.value, lokasi: f.lokasi.value, kota: f.kota.value,
            mulai: f.mulai.value, minggu: f.minggu.value, nilai: f.nilai.value } });
          pesan('ok', 'Proyek ' + hasil.id + ' sudah ditambahkan.');
          direksi();
        } catch (err) {
          galat.textContent = API.pesanGalat(err);
          tombol.disabled = false;
          tombol.textContent = 'Simpan proyek';
        }
      } },
      h('div', { class: 'field' }, h('label', { for: 'tp-id', text: 'ID proyek (2–6 huruf/angka)' }), f.id),
      h('div', { class: 'field' }, h('label', { for: 'tp-nama', text: 'Nama pekerjaan' }), f.nama),
      h('div', { class: 'field' }, h('label', { for: 'tp-lokasi', text: 'Lokasi' }), f.lokasi),
      h('div', { class: 'field' }, h('label', { for: 'tp-kota', text: 'Kota tanda tangan' }), f.kota),
      h('div', { class: 'field' }, h('label', { for: 'tp-mulai', text: 'Tanggal mulai minggu 1' }), f.mulai),
      h('div', { class: 'field' }, h('label', { for: 'tp-minggu', text: 'Jumlah minggu' }), f.minggu),
      h('div', { class: 'field' }, h('label', { for: 'tp-nilai', text: 'Nilai kontrak (Rp)' }), f.nilai),
      galat, tombol);
    tampil(h('h1', { text: 'Tambah proyek' }), kembali('#/direksi', '← Ringkasan'), form);
  }

  /** Memuat pembaca Excel (SheetJS) dari cdnjs sekali saja. */
  let xlsxSiap = null;
  function muatXlsx() {
    if (xlsxSiap) return xlsxSiap;
    xlsxSiap = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => { xlsxSiap = null; reject(new Error('Pembaca Excel belum bisa dimuat. Coba lagi.')); };
      document.head.appendChild(s);
    });
    return xlsxSiap;
  }

  /** Membaca sheet RAB: bagian (I, II…), sub bagian (A, B…), dan item (NO, URAIAN, VOL, HARGA SATUAN, JUMLAH). */
  function bacaRab(buffer, XLSX) {
    const wb = XLSX.read(buffer, { type: 'array' });
    const nama = wb.SheetNames.find((n) => n.trim().toUpperCase() === 'RAB') || wb.SheetNames[0];
    const baris = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, defval: '' });
    let noBagian = '', bagian = '', kodeSub = '', subBagian = '';
    const items = [];
    baris.forEach((r) => {
      const a = String(r[0]).trim();
      const b = String(r[1]).trim();
      const e = r[4];
      const hargaFaktor = r[7];
      const jumlah = r[8];
      if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X)$/.test(a) && b && (e === '' || e === undefined)) {
        noBagian = a; bagian = b; kodeSub = ''; subBagian = ''; return;
      }
      if (/^[A-Z]$/.test(a) && b && (e === '' || e === undefined)) {
        kodeSub = a; subBagian = b; return;
      }
      if (/^\d+$/.test(a) && b && typeof hargaFaktor === 'number' && typeof jumlah === 'number' && jumlah > 0) {
        items.push({ noBagian, bagian, kodeSub, subBagian, no: a, uraian: b, jumlah });
      }
    });
    const total = items.reduce((s, it) => s + it.jumlah, 0);
    return { items, total };
  }

  function tampilPratinjauRab(wadah, rab) {
    const per = {};
    rab.items.forEach((it) => {
      const k = it.noBagian + ' · ' + it.bagian;
      per[k] = (per[k] || 0) + it.jumlah;
    });
    wadah.style.display = '';
    wadah.replaceChildren(
      h('h3', { text: 'Pratinjau RAB' }),
      h('p', { class: 'kecil', text: rab.items.length + ' item · Total RAB Rp ' + Math.round(rab.total).toLocaleString('id-ID') }),
      h('ul', { class: 'kecil' }, Object.entries(per).map(([k, v]) =>
        h('li', { text: k + ' — ' + (v / rab.total * 100).toFixed(2) + '%' }))));
  }

  /** Formulir tambah proyek dengan unggah RAB Excel (bobot dihitung dari RAB). */
  function formTambahProyekRab() {
    pesan(null);
    let rab = null;
    const f = {
      id: h('input', { type: 'text', id: 'tp-id', maxlength: '6', placeholder: 'Contoh: MNB', autocomplete: 'off' }),
      nama: h('input', { type: 'text', id: 'tp-nama', placeholder: 'Nama pekerjaan' }),
      lokasi: h('input', { type: 'text', id: 'tp-lokasi', placeholder: 'Lokasi proyek' }),
      kota: h('input', { type: 'text', id: 'tp-kota', placeholder: 'Kota tanda tangan' }),
      mulai: h('input', { type: 'date', id: 'tp-mulai' }),
      minggu: h('input', { type: 'number', id: 'tp-minggu', min: '1', placeholder: 'Jumlah minggu' }),
      nilai: h('input', { type: 'number', id: 'tp-nilai', min: '0', placeholder: 'Kosongkan: pakai total RAB' }),
      uangMuka: h('input', { type: 'number', id: 'tp-um', min: '0', placeholder: 'Kosongkan bila tanpa uang muka' }),
      retensi: h('input', { type: 'number', id: 'tp-ret', min: '0', max: '100', value: '5' }),
      pemberi: h('input', { type: 'text', id: 'tp-pemberi', placeholder: 'Nama pemberi kerja (untuk invoice)' }),
    };
    const berkas = h('input', { type: 'file', id: 'tp-rab', accept: '.xlsx,.xls', 'aria-label': 'Unggah RAB Excel' });
    const status = h('p', { class: 'kecil muted', 'aria-live': 'polite' });
    const pratinjau = h('div', { class: 'card', style: 'display:none;margin-top:12px' });
    const galat = h('p', { class: 'pesan-galat', role: 'alert' });
    const tombol = h('button', { class: 'btn btn-besar', type: 'submit', text: 'Simpan proyek' });
    berkas.addEventListener('change', async () => {
      const file = berkas.files && berkas.files[0];
      if (!file) return;
      galat.textContent = '';
      status.textContent = 'Membaca RAB…';
      try {
        const XLSX = await muatXlsx();
        const buffer = await file.arrayBuffer();
        rab = bacaRab(buffer, XLSX);
        if (!rab.items.length) throw new Error('Tidak menemukan item di sheet RAB. Periksa format berkas.');
        status.textContent = 'RAB terbaca: ' + rab.items.length + ' item.';
        tampilPratinjauRab(pratinjau, rab);
      } catch (err) {
        rab = null;
        status.textContent = '';
        pratinjau.style.display = 'none';
        galat.textContent = err.message;
      }
    });
    const form = h('form', { class: 'card', novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        galat.textContent = '';
        if (!rab) { galat.textContent = 'Unggah RAB Excel dulu.'; return; }
        tombol.disabled = true;
        tombol.textContent = 'Menyimpan…';
        try {
          const hasil = await panggil('tambahProyekRab', {
            pin: sesi.get().pin,
            proyek: {
              id: f.id.value, nama: f.nama.value, lokasi: f.lokasi.value, kota: f.kota.value,
              mulai: f.mulai.value, minggu: f.minggu.value, nilai: f.nilai.value || String(Math.round(rab.total)),
              uangMuka: f.uangMuka.value, retensi: f.retensi.value, pemberi: f.pemberi.value,
            },
            items: rab.items.map((it) => ({
              noBagian: it.noBagian, bagian: it.bagian, kodeSub: it.kodeSub, subBagian: it.subBagian,
              no: it.no, uraian: it.uraian, bobot: it.jumlah / rab.total * 100,
            })),
          });
          pesan('ok', 'Proyek ' + hasil.id + ' ditambahkan dengan ' + hasil.items + ' item RAB dan jadwal otomatis dari bobot.' +
            (hasil.kurang && hasil.kurang.length ? ' Tagihan dan cetak baru bisa dipakai setelah data kontrak dilengkapi (menu Data kontrak).' : ''));
          if (hasil.kurang && hasil.kurang.length) { location.hash = '#/kontrak/' + encodeURIComponent(hasil.id); return; }
          direksi();
        } catch (err) {
          galat.textContent = API.pesanGalat(err);
          tombol.disabled = false;
          tombol.textContent = 'Simpan proyek';
        }
      } },
      h('div', { class: 'field' }, h('label', { for: 'tp-id', text: 'ID proyek (2–6 huruf/angka)' }), f.id),
      h('div', { class: 'field' }, h('label', { for: 'tp-nama', text: 'Nama pekerjaan' }), f.nama),
      h('div', { class: 'field' }, h('label', { for: 'tp-lokasi', text: 'Lokasi' }), f.lokasi),
      h('div', { class: 'field' }, h('label', { for: 'tp-kota', text: 'Kota tanda tangan' }), f.kota),
      h('div', { class: 'field' }, h('label', { for: 'tp-mulai', text: 'Tanggal mulai minggu 1' }), f.mulai),
      h('div', { class: 'field' }, h('label', { for: 'tp-minggu', text: 'Jumlah minggu' }), f.minggu),
      h('div', { class: 'field' }, h('label', { for: 'tp-nilai', text: 'Nilai kontrak (Rp)' }), f.nilai),
      h('div', { class: 'field' }, h('label', { for: 'tp-um', text: 'Uang muka (Rp)' }), f.uangMuka),
      h('div', { class: 'field' }, h('label', { for: 'tp-ret', text: 'Retensi (%)' }), f.retensi),
      h('div', { class: 'field' }, h('label', { for: 'tp-pemberi', text: 'Pemberi kerja' }), f.pemberi),
      h('div', { class: 'field' }, h('label', { for: 'tp-rab', text: 'RAB (Excel)' }), berkas, status),
      pratinjau, galat, tombol);
    tampil(h('h1', { text: 'Tambah proyek' }), kembali('#/direksi', '← Ringkasan'), form);
  }

  function kpi(lbl, nilai, ket, nada) {
    return h('div', { class: 'kpi ' + (nada || '') },
      h('div', { class: 'lbl', text: lbl }), h('div', { class: 'nilai', text: nilai }), h('div', { class: 'ket', text: ket || '' }));
  }

  /** Memuat pdf.js dari cdnjs sekali saja (dipakai untuk menggambar PDF ke canvas). */
  let pdfjsSiap = null;
  function muatPdfJs() {
    if (pdfjsSiap) return pdfjsSiap;
    const basis = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    pdfjsSiap = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = basis + 'pdf.min.js';
      s.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = basis + 'pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      s.onerror = () => { pdfjsSiap = null; reject(new Error('Pemutar PDF belum bisa dimuat. Coba lagi.')); };
      document.head.appendChild(s);
    });
    return pdfjsSiap;
  }

  /** Menampilkan PDF dari data base64 sebagai halaman gambar. */
  async function tampilkanPdf(hasil, lebarMaks) {
    const lib = await muatPdfJs();
    const biner = Uint8Array.from(atob(hasil.base64), (c) => c.charCodeAt(0));
    const doc = await lib.getDocument({ data: biner }).promise;
    const lebar = Math.min(Math.max(lebarMaks || 600, 280), 900);
    const halaman = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const vp0 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: lebar / vp0.width });
      const canvas = h('canvas', { class: 'pdf-halaman', width: Math.floor(vp.width), height: Math.floor(vp.height),
        'aria-label': 'Halaman ' + i + ' dari ' + doc.numPages });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      halaman.push(canvas);
    }
    return [h('p', { class: 'kecil', text: hasil.nama + ' · ' + doc.numPages + ' halaman' }), h('div', { class: 'pdf-wadah' }, halaman)];
  }

  /** Membaca berkas yang dipilih sebagai teks base64 (tanpa awalan data:). */
  function bacaBase64(berkas) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(new Error('Berkas tidak bisa dibaca.'));
      r.readAsDataURL(berkas);
    });
  }

  /** Kartu dokumen: kontrak dan RAB, masing-masing bisa dilihat atau diunggah ulang (PDF). */
  function kartuDokumenLengkap(p) {
    function bagian(judul, aksiLihat, jenis) {
      const area = h('div', { class: 'kecil muted', 'aria-live': 'polite' });
      const idInput = 'unggah-' + jenis + '-' + p.id;
      const tombolLihat = h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Lihat ' + judul + ' (PDF)' });
      tombolLihat.addEventListener('click', async () => {
        tombolLihat.disabled = true;
        area.textContent = 'Memuat dokumen…';
        try {
          const hasil = await panggil(aksiLihat, { pin: sesi.get().pin, pid: p.id });
          area.replaceChildren(...(await tampilkanPdf(hasil, layar.clientWidth - 64)));
        } catch (err) {
          area.textContent = API.pesanGalat(err);
        }
        tombolLihat.disabled = false;
      });
      const input = h('input', { type: 'file', accept: 'application/pdf', id: idInput, class: 'sr-only', 'aria-label': 'Pilih PDF ' + judul });
      input.addEventListener('change', async () => {
        const berkas = input.files && input.files[0];
        if (!berkas) return;
        if (berkas.type !== 'application/pdf' && !/\.pdf$/i.test(berkas.name)) { area.textContent = 'Hanya berkas PDF yang bisa diunggah.'; input.value = ''; return; }
        if (berkas.size > 15 * 1024 * 1024) { area.textContent = 'Berkas terlalu besar (maks 15 MB).'; input.value = ''; return; }
        area.textContent = 'Mengunggah ' + berkas.name + '…';
        try {
          const base64 = await bacaBase64(berkas);
          await panggil('unggah', { pin: sesi.get().pin, pid: p.id, jenis: jenis, nama: berkas.name, base64: base64 });
          area.textContent = judul + ' tersimpan. Tekan "Lihat" untuk membukanya.';
        } catch (err) {
          area.textContent = API.pesanGalat(err);
        }
        input.value = '';
      });
      const tombolUnggah = h('label', { class: 'btn btn-sekunder', for: idInput, text: 'Unggah ' + judul + ' (PDF)' });
      return h('div', { class: 'dok-bagian' },
        h('h3', { text: judul }),
        h('div', { class: 'dok-tombol' }, tombolLihat, tombolUnggah, input),
        area);
    }
    return h('div', { class: 'card' },
      h('p', { class: 'kecil muted', text: 'Dokumen dibaca dari server dan tidak diunduh ke HP.' }),
      bagian('Kontrak', 'pdf', 'kontrak'),
      bagian('RAB', 'pdfRab', 'rab'));
  }

  /** Tombol untuk membuka PDF kontrak/SPK langsung di halaman (diambil dari server). */
  function kartuDokumen(p) {
    const area = h('div', { class: 'kecil muted', 'aria-live': 'polite' });
    const tombol = h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Lihat kontrak (PDF)' });
    tombol.addEventListener('click', async () => {
      tombol.disabled = true;
      area.textContent = 'Memuat dokumen…';
      try {
        const hasil = await panggil('pdf', { pin: sesi.get().pin, pid: p.id });
        const biner = Uint8Array.from(atob(hasil.base64), (c) => c.charCodeAt(0));
        const lib = await muatPdfJs();
        const doc = await lib.getDocument({ data: biner }).promise;
        const halaman = [];
        const lebar = Math.min(Math.max(area.clientWidth || 600, 280), 900);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const vp0 = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: lebar / vp0.width });
          const canvas = h('canvas', { class: 'pdf-halaman', width: Math.floor(vp.width), height: Math.floor(vp.height), 'aria-label': 'Halaman ' + i + ' dari ' + doc.numPages });
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          halaman.push(canvas);
        }
        area.replaceChildren(
          h('p', { class: 'kecil', text: hasil.nama + ' · ' + doc.numPages + ' halaman' }),
          h('div', { class: 'pdf-wadah' }, halaman));
      } catch (err) {
        area.textContent = API.pesanGalat(err);
      }
      tombol.disabled = false;
    });
    return h('div', { class: 'card' },
      h('h3', { text: 'Dokumen kontrak' }),
      h('p', { class: 'kecil muted', text: 'Tampilan PDF dibaca dari server. Dokumen tidak diunduh ke HP.' }),
      tombol, area);
  }

  /** Angka utama dan daftar perhatian satu proyek (bisa digambar ulang tanpa memuat ulang halaman). */
  function blokAngka(p) {
    const t = p.tagihan || {};
    const dev = p.deviasi;
    const perhatian = [];
    if (dev != null && dev < 0) perhatian.push(['bad', 'Progres di bawah rencana sebesar ' + T.persen(-dev, 2) + '.']);
    if (p.statusInput === 'Belum diisi') perhatian.push(['', 'Progres minggu ini belum diisi pengawas.']);
    if (p.menunggu > 0) perhatian.push(['', p.menunggu + ' dokumen tagihan menunggu persetujuan.']);
    if (t.siapDitagih > 0) perhatian.push(['', 'Ada termin yang sudah memenuhi syarat progres: ' + T.rupiah(t.siapDitagih) + '.']);

    return h('div', { id: 'ringkas-angka' },
      h('h2', { text: 'Angka utama' }),
      h('div', { class: 'kpi-grid' },
        kpi('Nilai kontrak', t.kontrak ? T.rupiah(t.kontrak) : '—', 'Kontrak termasuk adendum yang disetujui'),
        kpi('Progres fisik (aktual)', p.realisasi != null ? T.persen(p.realisasi, 2) : '—', 'Dari isian pengawas'),
        kpi('Progres rencana', p.rencana != null ? T.persen(p.rencana, 2) : '—', 'Dari jadwal rencana'),
        kpi('Deviasi', dev != null ? (dev >= 0 ? '+' : '') + T.persen(dev, 2) : '—', dev == null ? '' : (dev >= 0 ? 'Sesuai atau di atas rencana' : 'Di bawah rencana'),
          dev == null ? '' : (dev >= 0 ? 'baik' : 'buruk')),
        kpi('Nilai progres (aktual)', t.nilaiProgres != null ? T.rupiah(t.nilaiProgres) : '—', 'Kontrak × progres fisik. Bukan nilai tagihan.'),
        kpi('Sudah ditagih', T.rupiah(t.ditagih || 0), 'Total dokumen tagihan yang diajukan'),
        kpi('Sudah dibayar', T.rupiah(t.dibayar || 0), 'Total pembayaran tercatat'),
        kpi('Piutang', T.rupiah(t.piutang || 0), 'Ditagih dikurangi dibayar'),
      ),
      h('h2', { text: 'Perlu perhatian' }),
      perhatian.length
        ? h('ul', { class: 'perhatian-list' }, perhatian.map(([j, teks]) => h('li', { class: j, text: teks })))
        : h('p', { class: 'muted', text: 'Tidak ada hal yang perlu perhatian saat ini.' }));
  }

  /** Ambil ulang ringkasan dan gambar ulang bagian angka setelah ada perubahan tagihan. */
  async function segarkanAngka(pid) {
    try {
      const data = await panggil('dashboard', { pin: sesi.get().pin });
      const baru = (data.proyek || []).find((x) => x.id === pid);
      const lama = document.getElementById('ringkas-angka');
      if (baru && !baru.error && lama) lama.replaceWith(blokAngka(baru));
    } catch (e) { /* angka akan diperbarui saat halaman dibuka lagi */ }
  }

  function kartuProyek(p) {
    if (p.error) return kosong(p.nama || p.id, 'Data proyek ini belum lengkap: ' + p.error);
    const t = p.tagihan || {};
    const kurva = kurvaSvg(p.kurva || []);
    return h('div', null,
      h('div', { class: 'card' },
        h('h2', { style: 'margin-top:0', text: p.nama }),
        h('p', { class: 'muted kecil', text: (p.lokasi || '') + (p.periode ? ' · Minggu ke-' + p.minggu + ' (' + p.periode + ')' : '') })),
      blokAngka(p),
      h('h2', { text: 'Kurva progres' }),
      h('div', { class: 'card' }, kurva,
        h('div', { class: 'legenda' },
          h('span', null, h('i', { style: 'background:#0b6b86' }), 'Aktual (isian lapangan)'),
          h('span', null, h('i', { style: 'background:#e8820c' }), 'Rencana'))),
      h('h2', { text: 'Dokumen' }),
      kartuDokumenLengkap(p),
      h('h2', { text: 'Tagihan' }),
      panelTagihan(p),
      tombolKontrak(p),
      formSampul(p),
      tombolLaporan(p),
      formFoto(p),
      h('h2', { text: 'Kontrak' }),
      h('div', { class: 'card' },
        h('div', { class: 'kv' },
          h('span', null, 'Nilai kontrak awal'), h('strong', { text: t.kontrakAwal ? T.rupiah(t.kontrakAwal) : '—' }),
          h('span', null, 'Adendum disetujui'), h('strong', { text: T.rupiah(t.adendum || 0) }),
          h('span', null, 'Nilai kontrak akhir'), h('strong', { text: t.kontrak ? T.rupiah(t.kontrak) : '—' })),
        h('p', { class: 'kecil muted', text: 'Nilai ini sudah termasuk adendum yang telah disetujui.' })),
      h('h2', { text: 'Termin dan tagihan' }),
      (t.termin || []).length
        ? h('div', { class: 'tabel-wrap card', style: 'padding:6px' }, h('table', null,
          h('thead', null, h('tr', null, h('th', { text: 'Termin' }), h('th', { text: 'Uraian' }), h('th', { class: 'angka', text: 'Syarat' }), h('th', { class: 'angka', text: 'Nilai' }), h('th', { text: 'Status' }))),
          h('tbody', null, t.termin.map((x) => h('tr', null,
            h('td', { text: x.termin }), h('td', { text: x.uraian }),
            h('td', { class: 'angka', text: x.syarat != null ? T.persen(x.syarat, 0) : '—' }),
            h('td', { class: 'angka', text: T.rupiah(x.nilai) }),
            h('td', { text: x.tglTagih ? 'Ditagih ' + x.tglTagih : 'Belum ditagih' }))))))
        : kosong('Belum ada termin', 'Termin tagihan untuk proyek ini belum diisi di sistem.'),
      h('p', { class: 'kecil muted', style: 'margin-top:12px',
        text: 'Angka tagihan mengikuti aturan kontrak. Progres fisik tidak otomatis menjadi tagihan.' }),
    );
  }

  /** Tombol untuk membuka laporan mingguan siap cetak (simpan sebagai PDF lewat browser). */
  function tombolLaporan(p) {
    const status = h('div', { class: 'kecil', style: 'margin:8px 0' }, 'Memeriksa persetujuan laporan…');
    const aksi = h('div', { class: 'aksi-baris' });
    const s = sesi.get();
    async function segar() {
      try {
        const st = await panggil('laporanStatus', { pin: s.pin, pid: p.id });
        taruh(status, st.disetujui
          ? 'Laporan minggu ' + st.minggu + ' sudah disetujui Project Manager (' + st.oleh + ', ' + st.waktu + '). Tanda tangan PM tampil di laporan.'
          : 'Laporan minggu ' + st.minggu + ' belum disetujui Project Manager. Tanda tangan PM belum tampil di cetakan.');
        taruh(aksi, st.bolehSetuju ? (st.disetujui
          ? h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Cabut persetujuan', onclick: () => ubahSetuju('laporanCabut') })
          : h('button', { class: 'btn', type: 'button', text: 'Setujui laporan minggu ' + st.minggu, onclick: () => ubahSetuju('laporanSetujui') })) : null);
      } catch (err) { taruh(status, API.pesanGalat(err)); }
    }
    async function ubahSetuju(aksiNama) {
      const ya = await dialog({ judul: aksiNama === 'laporanSetujui' ? 'Setujui laporan mingguan?' : 'Cabut persetujuan laporan?', pesan: 'Tanda tangan Project Manager ' + (aksiNama === 'laporanSetujui' ? 'akan tampil' : 'tidak lagi tampil') + ' di cetakan laporan.', ya: aksiNama === 'laporanSetujui' ? 'Setujui' : 'Cabut' });
      if (!ya) return;
      try { await panggil(aksiNama, { pin: s.pin, pid: p.id }); } catch (err) { taruh(status, API.pesanGalat(err)); return; }
      segar();
    }
    segar();
    return h('div', { class: 'card', style: 'margin-top:12px' },
      h('p', { class: 'kecil muted', text: 'Paket laporan mingguan: sampul, rekapitulasi bobot, jadwal, dokumentasi, dan uraian bobot per bab. Pilih Cetak lalu Simpan sebagai PDF.' }),
      status, aksi,
      h('button', { class: 'btn', type: 'button', text: 'Buka laporan mingguan', onclick: () => bukaLaporan(p.id) }));
  }

  /** Mengecilkan foto di browser (maks. 1024 px, JPEG) sebelum dikirim ke server. */
  function resizeFoto(berkas, batas) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(berkas);
      const img = new Image();
      img.onload = () => {
        const skala = Math.min(1, (batas || 1024) / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * skala);
        c.height = Math.round(img.height * skala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(berkas.name + ' bukan gambar yang bisa dibaca.')); };
      img.src = url;
    });
  }

  /** Formulir unggah foto dokumentasi untuk satu minggu, dengan keterangan per foto. */
  function formFoto(p, mingguTetap) {
    const status = h('p', { class: 'kecil', 'aria-live': 'polite' });
    const minggu = h('input', { type: 'number', min: '1', value: String(mingguTetap || p.minggu || 1), style: 'width:100px' });
    if (mingguTetap) minggu.readOnly = true;
    const berkas = h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Pilih foto dokumentasi' });
    const daftarKet = h('div', { class: 'daftar-ket' });
    const tombol = h('button', { class: 'btn', type: 'button', text: 'Unggah foto' });
    let kolomKet = [];
    berkas.addEventListener('change', () => {
      kolomKet = Array.from(berkas.files || []).map((f, i) => h('input', { type: 'text', maxlength: '120', placeholder: 'Keterangan foto ' + (i + 1) + ' (wajib), mis. Pek. Cat Eksterior', required: 'required', 'aria-label': 'Keterangan ' + f.name }));
      daftarKet.replaceChildren(...kolomKet.map((k, i) => h('div', { class: 'field', style: 'margin:6px 0' }, h('label', { class: 'kecil muted', text: berkas.files[i].name }), k)));
    });
    tombol.addEventListener('click', async () => {
      const daftar = Array.from(berkas.files || []);
      if (!daftar.length) { status.textContent = 'Pilih foto dulu.'; return; }
      const kosong = daftar.findIndex((f, i) => !(kolomKet[i] && kolomKet[i].value.trim()));
      if (kosong >= 0) {
        status.textContent = 'Keterangan foto wajib diisi untuk setiap foto (foto ' + (kosong + 1) + ' belum).';
        if (kolomKet[kosong]) kolomKet[kosong].focus();
        return;
      }
      tombol.disabled = true;
      let sukses = 0;
      try {
        for (let i = 0; i < daftar.length; i++) {
          status.textContent = 'Mengunggah ' + (i + 1) + ' dari ' + daftar.length + '…';
          const foto = await resizeFoto(daftar[i]);
          await panggil('unggahFoto', { pin: sesi.get().pin, pid: p.id, minggu: Number(minggu.value), foto: foto, keterangan: kolomKet[i] ? kolomKet[i].value.trim() : '' });
          sukses++;
        }
        status.textContent = sukses + ' foto diunggah untuk minggu ' + minggu.value + '.';
        berkas.value = '';
        daftarKet.replaceChildren();
        kolomKet = [];
      } catch (err) {
        status.textContent = sukses + ' foto diunggah. Galat: ' + API.pesanGalat(err);
      } finally {
        tombol.disabled = false;
      }
    });
    return h('div', { class: 'card', style: 'margin-top:12px' },
      h('p', { class: 'kecil muted', text: 'Dokumentasi foto mingguan. Foto dikecilkan otomatis. Keterangan wajib diisi dan tampil di bawah foto pada laporan.' }),
      h('div', { class: 'field' }, h('label', { text: 'Minggu' }), minggu),
      berkas, daftarKet, h('div', { style: 'margin-top:8px' }, tombol), status,
      panelKetFoto(p, minggu));
  }

  /** Melengkapi atau mengubah keterangan foto yang sudah diunggah untuk satu minggu. */
  function panelKetFoto(p, minggu) {
    const isi = h('div');
    const status = h('p', { class: 'kecil', 'aria-live': 'polite' });
    const buka = h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Lengkapi keterangan foto yang sudah ada' });
    let kolom = [];
    buka.addEventListener('click', async () => {
      buka.disabled = true;
      status.textContent = 'Memuat foto…';
      try {
        const daftar = await panggil('fotoKetDaftar', { pin: sesi.get().pin, pid: p.id, minggu: Number(minggu.value) });
        kolom = daftar.map((f) => ({ id: f.id, awal: f.ket || '', input: h('input', { type: 'text', maxlength: '200', value: f.ket || '', placeholder: 'Keterangan (wajib)', 'aria-label': 'Keterangan ' + f.nama }) }));
        const kurang = daftar.filter((f) => !String(f.ket || '').trim()).length;
        status.textContent = daftar.length ? (daftar.length + ' foto minggu ' + minggu.value + (kurang ? ', ' + kurang + ' belum ada keterangan.' : ', semua sudah ada keterangan.')) : 'Belum ada foto untuk minggu ini.';
        const simpan = h('button', { class: 'btn', type: 'button', text: 'Simpan keterangan' });
        simpan.addEventListener('click', async () => {
          const ubah = kolom.filter((k) => k.input.value.trim() && k.input.value.trim() !== k.awal).map((k) => ({ id: k.id, ket: k.input.value.trim() }));
          if (!ubah.length) { status.textContent = 'Tidak ada keterangan yang berubah.'; return; }
          simpan.disabled = true;
          try {
            const r = await panggil('fotoKetSimpan', { pin: sesi.get().pin, pid: p.id, minggu: Number(minggu.value), item: ubah });
            kolom.forEach((k) => { if (k.input.value.trim()) k.awal = k.input.value.trim(); });
            const sisa = kolom.filter((k) => !k.input.value.trim()).length;
            status.textContent = r.disimpan + ' keterangan disimpan.' + (sisa ? ' ' + sisa + ' foto masih kosong.' : '');
          } catch (err) { status.textContent = API.pesanGalat(err); } finally { simpan.disabled = false; }
        });
        isi.replaceChildren(...daftar.map((f, i) => h('div', { style: 'display:flex;gap:10px;align-items:center;margin:8px 0' },
          h('img', { src: f.src, alt: '', style: 'width:96px;height:72px;object-fit:cover;border-radius:6px;flex:none' }),
          h('div', { style: 'flex:1' }, h('div', { class: 'kecil muted', text: f.nama }), kolom[i].input))), daftar.length ? simpan : '');
      } catch (err) { status.textContent = API.pesanGalat(err); } finally { buka.disabled = false; }
    });
    return h('div', { style: 'margin-top:14px;border-top:1px solid #ddd;padding-top:10px' }, buka, status, isi);
  }

  /** Foto sampul proyek (render atau foto bangunan) untuk sampul laporan dan penagihan. */
  function formSampul(p) {
    const status = h('p', { class: 'kecil', 'aria-live': 'polite' });
    const berkas = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Pilih foto sampul' });
    const tombol = h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Unggah foto sampul' });
    tombol.addEventListener('click', async () => {
      const f = berkas.files && berkas.files[0];
      if (!f) { status.textContent = 'Pilih foto dulu.'; return; }
      tombol.disabled = true;
      status.textContent = 'Mengunggah…';
      try {
        const foto = await resizeFoto(f, 1800);
        await panggil('sampulUnggah', { pin: sesi.get().pin, pid: p.id, foto: foto });
        status.textContent = 'Foto sampul tersimpan.';
        berkas.value = '';
      } catch (err) { status.textContent = API.pesanGalat(err); } finally { tombol.disabled = false; }
    });
    return h('div', { class: 'card', style: 'margin-top:12px' },
      h('p', { class: 'kecil muted', text: 'Foto sampul proyek: tampil di sampul laporan mingguan dan permohonan pembayaran. Disimpan di folder laporan proyek.' }),
      berkas, h('div', { style: 'margin-top:8px' }, tombol), status);
  }

  function angkaLaporan(v) {
    return (Number(v) || 0).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /** Menampilkan laporan mingguan dari server sebagai halaman yang siap dicetak. */
  let asetCetak = null;
  /** Font dan tanda tangan untuk halaman cetak; dimuat sekali per sesi. */
  async function muatAsetCetak() {
    if (!asetCetak) {
      asetCetak = await panggil('asetCetak', { pin: sesi.get().pin });
      window.TWK_CETAK.pasangFont(asetCetak);
    }
    return asetCetak;
  }
  /** Mengecilkan pratinjau halaman cetak agar muat di layar sempit (tidak mempengaruhi cetakan). */
  function skalakanCetak(wadah) {
    const dok = wadah.querySelector('.dk-dok');
    if (!dok) return;
    const lebar = Math.max(wadah.clientWidth, 320) - 24;
    dok.style.zoom = String(Math.min(1, lebar / 1125));
  }
  function halamanCetak(judulBalik, hashBalik, isi, peringatan) {
    const wadah = h('div', { id: 'laporan-cetak', class: 'dk-root' }, isi);
    tampil(
      h('div', { class: 'no-print' }, kembali(hashBalik, judulBalik),
        peringatan && peringatan.length ? h('div', { class: 'banner warn', text: 'Masih bisa dicetak, tetapi: ' + peringatan.join('; ') + '.' }) : null,
        h('button', { class: 'btn', type: 'button', text: 'Cetak / simpan PDF', onclick: () => window.print() }),
        h('p', { class: 'kecil muted', text: 'Pilih Cetak, atur kertas A4 tanpa margin dan aktifkan "Grafik latar belakang", lalu Simpan sebagai PDF.' })),
      wadah);
    skalakanCetak(wadah);
  }

  /** Paket laporan mingguan siap cetak (sampul, rekapitulasi, jadwal, dokumentasi, uraian bobot). */
  async function bukaLaporan(pid, minggu) {
    const s = sesi.get();
    muat('Menyiapkan laporan… (memuat font dan foto, bisa beberapa detik)');
    try {
      const aset = await muatAsetCetak();
      const pk = await panggil('paketLaporan', { pin: s.pin, pid: pid, minggu: minggu });
      const peringatan = [];
      if (!pk.proyek.foto) peringatan.push('foto sampul proyek belum diunggah (sampul akan kosong)');
      if (pk.persetujuan && pk.persetujuan.disetujui && !aset.ttdPm) peringatan.push('berkas TTD-PM.png belum ada di Drive Template Laporan (tanda tangan PM kosong)');
      halamanCetak('← Ringkasan', '#/direksi', window.TWK_CETAK.paketLaporan(pk, aset), peringatan);
    } catch (err) {
      galat(err, () => bukaLaporan(pid, minggu));
    }
  }

  /** Kurva S sederhana (SVG). rows: [[minggu, aktual|null, rencana|null]] */
  function kurvaSvg(rows) {
    const W = 640, H = 240, P = 36;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'grafik');
    svg.setAttribute('role', 'img');
    const titik = rows.filter((r) => r[0]);
    if (!titik.length) {
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', W / 2); t.setAttribute('y', H / 2); t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', '#55607a'); t.textContent = 'Belum ada data progres untuk ditampilkan.';
      svg.appendChild(t);
      svg.setAttribute('aria-label', 'Kurva progres kosong');
      return svg;
    }
    const maxW = Math.max(...titik.map((r) => r[0]), 1);
    const x = (w) => P + (w - 1) / Math.max(1, maxW - 1) * (W - 2 * P);
    const y = (v) => H - P - (Math.min(100, Math.max(0, v)) / 100) * (H - 2 * P);
    [0, 50, 100].forEach((v) => {
      const l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', P); l.setAttribute('x2', W - P); l.setAttribute('y1', y(v)); l.setAttribute('y2', y(v));
      l.setAttribute('stroke', '#d9dfea');
      svg.appendChild(l);
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', 4); t.setAttribute('y', y(v) + 4); t.setAttribute('font-size', '12'); t.setAttribute('fill', '#55607a');
      t.textContent = v + '%';
      svg.appendChild(t);
    });
    function garis(idx, warna) {
      const pts = titik.filter((r) => r[idx] != null);
      if (!pts.length) return;
      const pl = document.createElementNS(ns, 'polyline');
      pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', warna); pl.setAttribute('stroke-width', '3');
      pl.setAttribute('points', pts.map((r) => x(r[0]) + ',' + y(r[idx])).join(' '));
      svg.appendChild(pl);
    }
    garis(2, '#e8820c');
    garis(1, '#0b6b86');
    svg.setAttribute('aria-label', 'Kurva progres: aktual dan rencana per minggu');
    return svg;
  }

  // ---------- Data contoh (hanya pratinjau tampilan, diberi label CONTOH) ----------
  function contoh(aksi, data) {
    const proyek = [{ id: 'CTH', nama: 'Proyek CONTOH (bukan data nyata)', lokasi: 'Lokasi contoh', mulai: '2026-09-07', totalMinggu: 10 }];
    if (aksi === 'login') {
      return Promise.resolve(data.peran === 'direksi' ? { nama: 'Pengguna Contoh', peran: 'direksi' }
        : { nama: 'Pengawas Contoh', peran: 'pengawas', proyek });
    }
    if (aksi === 'minggu') {
      const items = [
        { id: 'a', uraian: 'Pekerjaan persiapan (contoh)', bagian: 'Bagian A', bobot: 30, fisikLalu: 40, fisikSd: 50 },
        { id: 'b', uraian: 'Pekerjaan struktur (contoh)', bagian: 'Bagian B', bobot: 70, fisikLalu: 10, fisikSd: 10 },
      ];
      return Promise.resolve({ periode: 'Contoh periode', status: 'Draft', catatan: '', items, rencanaSd: 40 });
    }
    if (aksi === 'dashboard') {
      const kurva = [[1, 10, 8], [2, 22, 20], [3, 35, 33], [4, 45, null]];
      return Promise.resolve({ diperbarui: 'contoh', proyek: [{
        id: 'CTH', nama: 'Proyek CONTOH (bukan data nyata)', lokasi: 'Lokasi contoh', minggu: 4, periode: 'contoh',
        realisasi: 45, rencana: 40, deviasi: 5, statusInput: 'Draft', menunggu: 1, kurva,
        tagihan: { kontrak: 0, nilaiProgres: 0, ditagih: 0, dibayar: 0, piutang: 0, siapDitagih: 0,
          termin: [{ termin: 'Termin I', uraian: 'Contoh', syarat: 30, nilai: 0, tglTagih: '' }] } }] });
    }
    return Promise.resolve({ status: 'Draft' });
  }

  // ================= FITUR LANJUTAN (direksi): tagihan, cetak, kelola, kontrak, Gantt =================
  const BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  /** Isi ulang elemen; daftar bersarang dan nilai kosong diratakan atau dibuang. */
  function taruh(el, ...anak) { el.replaceChildren(...anak.flat(Infinity).filter((n) => n != null && n !== false)); }

  function hariIni() {
    const d = new Date();
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }
  function tglTeks(s) {
    const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m ? Number(m[1]) + ' ' + BULAN_ID[Number(m[2]) - 1] + ' ' + m[3] : String(s || '');
  }
  function pctTeks(v, d) { return Number(v || 0).toFixed(d == null ? 3 : d).replace('.', ',') + '%'; }
  function wajibDireksi() {
    const s = sesi.get();
    if (!s || s.peran !== 'direksi') { location.hash = '#/masuk/direksi'; return null; }
    btnKeluar.hidden = false;
    return s;
  }

  /** Dialog di halaman (tidak memakai prompt/confirm bawaan browser yang bisa diblokir). Hasil: teks, true, atau null bila batal. */
  function dialog(opsi) {
    return new Promise((selesai) => {
      const latar = h('div', { class: 'modal-latar', role: 'dialog', 'aria-modal': 'true', 'aria-label': opsi.judul });
      let input = null;
      if (opsi.input === 'area') input = h('textarea', { rows: '3', text: opsi.nilai || '' });
      else if (opsi.input) input = h('input', { type: 'text', value: opsi.nilai || '' });
      const tutup = (hasil) => { latar.remove(); selesai(hasil); };
      const ya = h('button', { class: 'btn', type: 'button', text: opsi.ya || 'OK', onclick: () => tutup(input ? input.value.trim() : true) });
      const tidak = h('button', { class: 'btn btn-sekunder', type: 'button', text: opsi.batal || 'Batal', onclick: () => tutup(null) });
      latar.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(null); });
      latar.appendChild(h('div', { class: 'modal' },
        h('h2', { text: opsi.judul }), opsi.pesan ? h('p', { text: opsi.pesan }) : null,
        input ? h('div', { class: 'field' }, input) : null,
        h('div', { class: 'aksi-baris' }, ya, tidak)));
      document.body.appendChild(latar);
      (input || ya).focus();
    });
  }

  async function salin(teks) {
    try { await navigator.clipboard.writeText(teks); return true; } catch (e) {
      await dialog({ judul: 'Salin teks ini', input: 'area', nilai: teks, ya: 'Tutup', batal: 'Batal' });
      return false;
    }
  }

  function badgeDok(s) {
    const map = { Dibuat: ['draf', 'Dibuat · menunggu persetujuan'], Disetujui: ['kirim', 'Disetujui'], Ditolak: ['kosong', 'Ditolak'],
      Diajukan: ['kirim', 'Diajukan ke klien'], Lunas: ['final', 'Lunas'], Batal: ['kosong', 'Batal'] };
    const m = map[s] || ['draf', s || '—'];
    return h('span', { class: 'badge ' + m[0], text: m[1] });
  }

  /** Panel tagihan: pratinjau angka, buat dokumen, lalu setujui, ajukan, dan tandai lunas. */
  function panelTagihan(p) {
    const info = h('p', { class: 'kecil', role: 'status', 'aria-live': 'polite' });
    const isi = h('div');
    const wadah = h('div', { class: 'card', style: 'margin-top:12px' }, info, isi);
    let minggu = null;
    let kunciDipilih = null;

    async function jalankan(aksi, data, sukses, tombol) {
      info.textContent = '';
      info.className = 'kecil';
      if (tombol) tombol.disabled = true;
      try {
        await panggil(aksi, Object.assign({ pin: sesi.get().pin, pid: p.id }, data));
        await muatPanel();
        info.textContent = sukses || '';
        segarkanAngka(p.id);
      } catch (err) {
        info.className = 'kecil pesan-galat';
        info.textContent = API.pesanGalat(err);
        if (tombol) tombol.disabled = false;
      }
    }

    async function muatPanel() {
      taruh(isi, h('p', { class: 'muat', text: 'Memuat tagihan…' }));
      let o, dok;
      try {
        o = await panggil('tagihanOpsi', { pin: sesi.get().pin, pid: p.id, minggu: minggu });
        dok = await panggil('dokumenDaftar', { pin: sesi.get().pin, pid: p.id });
      } catch (err) {
        taruh(isi, h('p', { class: 'pesan-galat', text: API.pesanGalat(err) }),
          h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Coba lagi', onclick: muatPanel }));
        return;
      }
      minggu = o.minggu;
      gambar(o, dok);
    }

    function gambar(o, dok) {
      const layak = o.opsi.filter((x) => x.layak);
      if (!kunciDipilih || !layak.some((x) => x.key === kunciDipilih)) kunciDipilih = layak.length ? layak[0].key : null;
      const rincian = h('div');
      const tertunda = (dok.dokumen || []).find((d) => d.status === 'Dibuat' || d.status === 'Disetujui');
      const tombolBuat = h('button', { class: 'btn', type: 'button', text: 'Buat dokumen tagihan', disabled: !o.bolehBuat || !layak.length || !!tertunda });
      const gambarRincian = () => {
        const x = o.opsi.find((q) => q.key === kunciDipilih);
        if (!x || !x.calc) { taruh(rincian, ); return; }
        const c = x.calc;
        const baris = [['Nilai kemajuan' + (x.dp ? ' (uang muka)' : ' (' + pctTeks(c.bobot, 3) + ' dari kontrak)'), T.rupiah(c.nilai)]];
        if (!x.dp) {
          baris.push(['Telah ditagih sebelumnya', '− ' + T.rupiah(o.telah)]);
          baris.push(['Pengembalian uang muka', '− ' + T.rupiah(c.dpKembali)]);
          baris.push(['Retensi ' + o.ret + '%', '− ' + T.rupiah(c.retensi)]);
        }
        baris.push(['Jumlah tagihan', T.rupiah(c.jumlah)]);
        baris.push(['Dibulatkan', T.rupiah(c.dibulatkan)]);
        taruh(rincian, 
          h('div', { class: 'kv' }, baris.map(([a, b]) => [h('span', { text: a }), h('strong', { text: b })])),
          h('p', { class: 'kecil muted', text: '# ' + x.terbilang + ' #' }));
        tombolBuat.onclick = async () => {
          const ya = await dialog({ judul: 'Buat dokumen tagihan?', pesan: x.termin + ' sebesar ' + T.rupiah(c.dibulatkan) + '. Dokumen baru berstatus Dibuat dan perlu disetujui direksi.', ya: 'Buat dokumen' });
          if (!ya) return;
          await jalankan('buatTagihan', { key: x.key, minggu: o.minggu, expect: c.dibulatkan }, 'Dokumen tagihan dibuat.', tombolBuat);
        };
      };
      const opsiBox = h('div', { class: 'daftar-opsi' }, o.opsi.map((x) => {
        const radio = h('input', { type: 'radio', name: 'opsi-' + p.id, value: x.key, disabled: !x.layak, checked: x.key === kunciDipilih,
          onchange: () => { kunciDipilih = x.key; gambarRincian(); } });
        return h('label', { class: 'opsi' + (x.layak ? '' : ' mati') }, radio,
          h('span', null, h('strong', { text: x.termin }), ' ', h('span', { class: 'kecil muted', text: x.status })));
      }));
      const pilihMinggu = h('select', { 'aria-label': 'Minggu progres', onchange: (e) => { minggu = Number(e.target.value); muatPanel(); } },
        o.mingguList.map((m) => h('option', { value: String(m), text: 'Minggu ke-' + m, selected: m === o.minggu })));

      const tabelDok = (dok.dokumen || []).length
        ? h('div', { class: 'tabel-wrap' }, h('table', null,
          h('thead', null, h('tr', null, ['No.', 'Termin', 'Nilai', 'Status', 'Aksi'].map((t, i) => h('th', { class: i === 2 ? 'angka' : '', text: t })))),
          h('tbody', null, dok.dokumen.map((d) => h('tr', null,
            h('td', { text: d.no }), h('td', { text: d.termin }),
            h('td', { class: 'angka', text: T.rupiah(d.nilai) }),
            h('td', null, badgeDok(d.status), d.catatan ? h('div', { class: 'kecil muted', text: d.catatan }) : null,
              d.setujuOleh ? h('div', { class: 'kecil muted', text: 'Disetujui ' + d.setujuOleh + ' ' + d.setujuWaktu }) : null),
            h('td', null, aksiDokumen(d, dok)))))))
        : h('p', { class: 'kecil muted', text: 'Belum ada dokumen tagihan untuk proyek ini.' });

      const lain = (dok.lain || []).length
        ? h('div', null, h('h3', { text: 'Tagihan sebelumnya (tanpa dokumen di sistem)' }),
          h('div', { class: 'tabel-wrap' }, h('table', null,
            h('thead', null, h('tr', null, ['Termin', 'No. invoice', 'Ditagih', 'Status bayar', 'Aksi'].map((t, i) => h('th', { class: i === 2 ? 'angka' : '', text: t })))),
            h('tbody', null, dok.lain.map((x) => h('tr', null,
              h('td', { text: x.termin }), h('td', { text: x.invoice || '—' }), h('td', { class: 'angka', text: T.rupiah(x.nilai) }),
              h('td', { text: x.dibayar > 0 ? 'Lunas ' + (x.tanggalBayar || '') : 'Belum dibayar' }),
              h('td', null, dok.bolehBuat && !(x.dibayar > 0) ? h('button', { class: 'btn btn-sekunder btn-kecil', type: 'button', text: 'Tandai lunas',
                onclick: async (e) => {
                  const t = await dialog({ judul: 'Tandai lunas', pesan: x.termin + ' · ' + T.rupiah(x.nilai), input: true, nilai: hariIni(), ya: 'Tandai lunas' });
                  if (t) jalankan('dokumenLunas', { tagihanRow: x.row, tanggal: t }, 'Ditandai lunas.', e.target);
                } }) : null)))))))
        : null;

      taruh(isi, 
        o.kurang.length ? h('div', { class: 'banner warn' }, 'Tagihan dan cetak belum bisa dipakai. Data belum lengkap: ' + o.kurang.join(', ') + '. ',
            h('a', { href: '#/kontrak/' + encodeURIComponent(p.id), text: 'Lengkapi data kontrak' }))
          : null,
        h('div', { class: 'kv' },
          h('span', { text: 'Nilai kontrak akhir' }), h('strong', { text: T.rupiah(o.kontrakAkhir) }),
          h('span', { text: 'Uang muka' }), h('strong', { text: o.dp ? T.rupiah(o.dp) : 'Tidak ada' }),
          h('span', { text: 'Retensi' }), h('strong', { text: o.ret + '%' }),
          h('span', { text: 'Cara pembayaran' }), h('strong', { text: o.cara }),
          h('span', { text: 'Sudah ditagih (tanpa uang muka)' }), h('strong', { text: T.rupiah(o.telah) })),
        h('div', { class: 'field', style: 'margin-top:12px' }, h('label', { text: 'Progres dihitung sampai' }), pilihMinggu,
          h('p', { class: 'kecil muted', text: 'Progres fisik pada minggu itu: ' + pctTeks(o.progres, 3) })),
        h('h3', { text: 'Pilih tagihan' }), opsiBox, rincian,
        o.bolehBuat ? tombolBuat : h('p', { class: 'kecil muted', text: 'Akun Anda hanya boleh melihat. Hak membuat dokumen belum diberikan.' }),
        tertunda ? h('p', { class: 'kecil muted', text: 'Dokumen ' + tertunda.no + ' masih ' + tertunda.status.toLowerCase() + '. Ajukan atau batalkan dulu sebelum membuat dokumen baru.' }) : null,
        h('h3', { text: 'Dokumen tagihan' }), tabelDok, lain);
      gambarRincian();
    }

    function aksiDokumen(d, dok) {
      const a = [];
      const tombol = (label, fn, kelas) => h('button', { class: 'btn btn-kecil ' + (kelas || 'btn-sekunder'), type: 'button', text: label,
        onclick: (e) => fn(e.target) });
      a.push(h('a', { class: 'btn btn-kecil btn-sekunder', href: '#/tagihan/' + encodeURIComponent(p.id) + '/' + d.row, text: 'Cetak' }));
      if (d.status === 'Dibuat' && dok.bolehSetuju) {
        a.push(tombol('Setujui', async (t) => {
          const ya = await dialog({ judul: 'Setujui dokumen ' + d.no + '?', pesan: d.termin + ' sebesar ' + T.rupiah(d.nilai) + '. Tanda tangan direktur akan muncul di cetakan.', ya: 'Setujui' });
          if (ya) jalankan('dokumenSetujui', { row: d.row }, 'Dokumen disetujui.' + (dok.adaTtd ? '' : ' Gambar tanda tangan belum ada di folder Template Laporan.'), t);
        }, 'btn-oranye'));
        a.push(tombol('Tolak', async (t) => {
          const alasan = await dialog({ judul: 'Tolak dokumen ' + d.no, pesan: 'Tulis alasan penolakan.', input: 'area', ya: 'Tolak' });
          if (alasan) jalankan('dokumenTolak', { row: d.row, alasan: alasan }, 'Dokumen ditolak.', t);
          else if (alasan === '') { info.className = 'kecil pesan-galat'; info.textContent = 'Alasan penolakan wajib diisi.'; }
        }));
      }
      if (d.status === 'Disetujui' && dok.bolehBuat) {
        a.push(tombol('Ajukan ke klien', async (t) => {
          const ya = await dialog({ judul: 'Ajukan dokumen ' + d.no + '?', pesan: 'Nilai ' + T.rupiah(d.nilai) + ' akan dicatat sebagai sudah ditagih.', ya: 'Ajukan' });
          if (ya) jalankan('dokumenStatus', { row: d.row, status: 'Diajukan' }, 'Dokumen diajukan dan dicatat di tagihan.', t);
        }, 'btn-oranye'));
      }
      if (d.status === 'Diajukan' && dok.bolehBuat) {
        a.push(tombol('Tandai lunas', async (t) => {
          const tgl = await dialog({ judul: 'Tandai lunas ' + d.no, pesan: T.rupiah(d.nilai) + '. Isi tanggal pembayaran.', input: true, nilai: hariIni(), ya: 'Tandai lunas' });
          if (tgl) jalankan('dokumenLunas', { row: d.row, tanggal: tgl }, 'Ditandai lunas.', t);
        }, 'btn-oranye'));
      }
      if (d.status === 'Lunas' && dok.bolehBuat) {
        a.push(tombol('Batalkan lunas', async (t) => {
          const ya = await dialog({ judul: 'Batalkan status lunas?', pesan: d.no + ' kembali menjadi Diajukan.', ya: 'Batalkan lunas' });
          if (ya) jalankan('dokumenLunas', { row: d.row, batal: true }, 'Status lunas dibatalkan.', t);
        }));
      }
      if (['Dibuat', 'Disetujui', 'Ditolak', 'Diajukan', 'Lunas'].indexOf(d.status) >= 0 && dok.bolehBuat) {
        a.push(tombol('Batalkan', async (t) => {
          const sudahMasuk = d.status === 'Diajukan' || d.status === 'Lunas';
          const alasan = await dialog({ judul: 'Batalkan dokumen ' + d.no + '?', pesan: 'Dokumen berstatus Batal tidak dihitung dan nomornya tidak dipakai lagi.' + (sudahMasuk ? ' Tagihan ini juga ditarik dari catatan sudah ditagih' + (d.status === 'Lunas' ? ' dan pembayarannya dihapus' : '') + '.' : '') + ' Tulis alasan pembatalan.', input: 'area', ya: 'Batalkan dokumen' });
          if (alasan) jalankan('dokumenStatus', { row: d.row, status: 'Batal', alasan: alasan }, 'Dokumen dibatalkan.', t);
          else if (alasan === '') { info.className = 'kecil pesan-galat'; info.textContent = 'Alasan pembatalan wajib diisi.'; }
        }));
      }
      return h('div', { class: 'aksi-baris' }, a);
    }

    muatPanel();
    return wadah;
  }

  /** Paket penagihan siap cetak: sampul, invoice, sertifikasi, berita acara, lalu laporan mingguan. */
  async function halamanTagihan(pid, row) {
    const s = wajibDireksi();
    if (!s) return;
    muat('Menyiapkan dokumen… (memuat font dan foto, bisa beberapa detik)');
    try {
      const aset = await muatAsetCetak();
      const dk = await panggil('dokumenCetak', { pin: s.pin, pid: pid, row: Number(row) });
      const peringatan = [];
      if (!(dk.proyek && dk.proyek.foto) && dk.paket && dk.paket.proyek && !dk.paket.proyek.foto) peringatan.push('foto sampul proyek belum diunggah (sampul akan kosong)');
      if (['Disetujui', 'Diajukan', 'Lunas'].indexOf(dk.dok.status) >= 0 && !aset.ttdDirektur) peringatan.push('berkas TTD-Direktur.png belum ada di Drive Template Laporan (tanda tangan Direktur kosong)');
      halamanCetak('← Ringkasan', '#/direksi', window.TWK_CETAK.paketTagihan(dk, aset), peringatan);
    } catch (err) {
      galat(err, () => halamanTagihan(pid, row));
    }
  }

  /** Jadwal per bagian: kotak biru muda = rencana, biru tua = minggu yang benar-benar ada kemajuan. */
  function ganttBagian(j) {
    const n = j.totalMinggu || 1;
    const kepala = h('tr', null, h('th', { text: 'Bagian' }),
      Array.from({ length: n }, (_, i) => h('th', { class: 'g-mgg' + (i + 1 === j.minggu ? ' g-kini' : ''), text: String(i + 1) })));
    const isiBaris = j.bagian.map((b) => h('tr', null, h('td', { class: 'g-nama', text: b.no + '. ' + b.nama }),
      Array.from({ length: n }, (_, i) => {
        const m = i + 1;
        const r = b.rencana.indexOf(m) >= 0, ak = b.aktual.indexOf(m) >= 0;
        return h('td', { class: 'g-sel' + (r ? ' g-r' : '') + (ak ? ' g-a' : '') + (m === j.minggu ? ' g-kini' : ''),
          title: 'Minggu ' + m + (r ? ' · rencana' : '') + (ak ? ' · ada kemajuan' : '') });
      })));
    return h('div', null,
      h('div', { class: 'tabel-wrap' }, h('table', { class: 'gantt' }, h('thead', null, kepala), h('tbody', null, isiBaris))),
      h('div', { class: 'legenda' },
        h('span', null, h('i', { style: 'background:#bfdbe6' }), 'Rencana'),
        h('span', null, h('i', { style: 'background:#025f7c' }), 'Ada kemajuan'),
        h('span', null, h('i', { style: 'background:#f57f20' }), 'Minggu laporan')));
  }

  // ---------- Kelola (pengguna, kunci minggu, pengingat, pengaturan) ----------
  function noWa(tel) {
    let d = String(tel || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('0')) d = '62' + d.slice(1);
    return d;
  }

  async function kelola() {
    const s = wajibDireksi();
    if (!s) return;
    muat('Memuat pengaturan…');
    let pg, pr;
    try {
      pg = await panggil('penggunaDaftar', { pin: s.pin });
      pr = await panggil('pengisian', { pin: s.pin });
    } catch (err) { galat(err, kelola); return; }
    const bagianPengguna = h('div');
    const bagianKunci = h('div');
    const bagianIngat = h('div');
    const bagianAtur = h('div');
    tampil(
      h('h1', { text: 'Kelola' }),
      h('p', { class: 'muted kecil', text: 'Pengguna dan PIN, kunci minggu, pengingat pengawas, dan pengaturan.' }),
      h('h2', { text: 'Pengguna dan PIN' }), bagianPengguna,
      h('h2', { text: 'Kunci minggu' }), bagianKunci,
      h('h2', { text: 'Pengingat pengawas' }), bagianIngat,
      h('h2', { text: 'Pengaturan' }), bagianAtur);
    gambarPengguna(bagianPengguna, pg, s);
    gambarKunci(bagianKunci, pg.proyek);
    gambarPengingat(bagianIngat, pr);
    gambarPengaturan(bagianAtur, pg);
  }

  function gambarPengguna(wadah, pg, s) {
    const info = h('p', { class: 'kecil', role: 'status', 'aria-live': 'polite' });
    const formWadah = h('div');
    const labelProyek = (u) => (u.semua ? 'Semua proyek' : u.proyek.join(', ') || '—');
    const pesanWa = (u) => 'Halo ' + u.nama + ', ini akses aplikasi laporan proyek Tri Wahana Karsa.\nBuka: ' + pg.linkForm + '\nPIN Anda: ' + u.pin + '\nPIN bersifat pribadi, jangan dibagikan.';

    async function ulang() {
      try { pg = await panggil('penggunaDaftar', { pin: s.pin }); } catch (err) { info.className = 'kecil pesan-galat'; info.textContent = API.pesanGalat(err); return; }
      gambar();
    }

    function form(u) {
      const f = {
        nama: h('input', { type: 'text', value: u ? u.nama : '' }),
        email: h('input', { type: 'text', value: u ? u.email : '', inputmode: 'email' }),
        telepon: h('input', { type: 'text', value: u ? u.telepon : '', inputmode: 'tel', placeholder: 'Untuk WhatsApp, mis. 0812…' }),
        peran: h('select', null, ['pengawas', 'direksi'].map((x) => h('option', { value: x, text: x === 'direksi' ? 'Direksi' : 'Pengawas', selected: u && u.peran === x }))),
        semua: h('input', { type: 'checkbox', checked: !!(u && u.semua) }),
        aktif: h('input', { type: 'checkbox', checked: u ? u.aktif : true }),
        hak: h('select', null, [['Buat', 'Boleh membuat dokumen tagihan'], ['Lihat', 'Hanya melihat']].map(([v, t]) => h('option', { value: v, text: t, selected: u && u.hak === v }))),
        penyetuju: h('select', null, [['', 'Bukan penyetuju'], ['Direktur Utama', 'Direktur Utama · menyetujui tagihan (tanda tangan di dokumen tagihan)'], ['Project Manager', 'Project Manager · menyetujui laporan mingguan (tanda tangan di laporan)']].map(([v, t]) => h('option', { value: v, text: t, selected: !!u && (u.penyetuju || '') === v }))),
      };
      const kotak = pg.proyek.map((p) => ({ id: p.id, el: h('input', { type: 'checkbox', checked: !!(u && u.proyek.indexOf(p.id) >= 0) }) }));
      const khususDireksi = h('div');
      const galatEl = h('p', { class: 'pesan-galat', role: 'alert' });
      const tombol = h('button', { class: 'btn', type: 'submit', text: u ? 'Simpan perubahan' : 'Tambah pengguna' });
      const atur = () => { khususDireksi.style.display = f.peran.value === 'direksi' ? '' : 'none'; };
      f.peran.addEventListener('change', atur);
      khususDireksi.append(
        h('div', { class: 'field' }, h('label', { text: 'Hak dokumen tagihan' }), f.hak),
        h('div', { class: 'field' }, h('label', { text: 'Peran persetujuan' }), f.penyetuju));
      const el = h('form', { class: 'card', novalidate: true, style: 'margin-top:12px',
        onsubmit: async (e) => {
          e.preventDefault();
          galatEl.textContent = '';
          tombol.disabled = true;
          try {
            const hasil = await panggil('penggunaSimpan', { pin: s.pin, row: u ? u.row : 0, nama: f.nama.value, email: f.email.value, telepon: f.telepon.value,
              peran: f.peran.value, semua: f.semua.checked, proyek: kotak.filter((x) => x.el.checked).map((x) => x.id), aktif: f.aktif.checked,
              hak: f.hak.value, penyetuju: f.penyetuju.value });
            taruh(formWadah, );
            info.className = 'kecil';
            info.textContent = (u ? 'Perubahan disimpan. ' : 'Pengguna ditambahkan. ') + 'PIN ' + f.nama.value.trim() + ': ' + hasil.pin + ' (catat dan berikan ke yang bersangkutan).';
            await ulang();
          } catch (err) { galatEl.textContent = API.pesanGalat(err); tombol.disabled = false; }
        } },
        h('h3', { text: u ? 'Ubah pengguna' : 'Tambah pengguna' }),
        h('div', { class: 'field' }, h('label', { text: 'Nama' }), f.nama),
        h('div', { class: 'field' }, h('label', { text: 'Email (opsional)' }), f.email),
        h('div', { class: 'field' }, h('label', { text: 'Telepon (opsional)' }), f.telepon),
        h('div', { class: 'field' }, h('label', { text: 'Peran' }), f.peran),
        h('label', { class: 'cb' }, f.semua, ' Semua proyek'),
        h('div', { class: 'daftar-opsi' }, pg.proyek.map((p, i) => h('label', { class: 'cb' }, kotak[i].el, ' ' + p.id + ' · ' + p.nama))),
        khususDireksi,
        h('label', { class: 'cb' }, f.aktif, ' Aktif'),
        galatEl,
        h('div', { class: 'aksi-baris' }, tombol, h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Tutup', onclick: () => taruh(formWadah, ) })));
      atur();
      taruh(formWadah, el);
      f.nama.focus();
    }

    function gambar() {
      const tabel = h('div', { class: 'tabel-wrap' }, h('table', null,
        h('thead', null, h('tr', null, ['Nama', 'Peran', 'Proyek', 'PIN', 'Aksi'].map((t) => h('th', { text: t })))),
        h('tbody', null, pg.rows.map((u) => {
          const tel = noWa(u.telepon);
          return h('tr', { class: u.aktif ? '' : 'nonaktif' },
            h('td', null, h('strong', { text: u.nama }), u.aktif ? null : h('span', { class: 'kecil muted', text: ' (nonaktif)' }),
              u.email ? h('div', { class: 'kecil muted', text: u.email }) : null),
            h('td', { text: u.peran === 'direksi' ? 'Direksi' + (u.penyetuju ? ' · ' + u.penyetuju : '') + (u.hak === 'Lihat' ? ' · hanya lihat' : '') : 'Pengawas · hanya lihat proyeknya' }),
            h('td', { text: labelProyek(u) }),
            h('td', null, h('code', { text: u.pin || '—' })),
            h('td', null, h('div', { class: 'aksi-baris' },
              h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Ubah', onclick: () => form(u) }),
              h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Reset PIN', onclick: async () => {
                const ya = await dialog({ judul: 'Reset PIN ' + u.nama + '?', pesan: 'PIN lama tidak berlaku lagi.', ya: 'Reset PIN' });
                if (!ya) return;
                try {
                  const r = await panggil('penggunaResetPin', { pin: s.pin, row: u.row });
                  info.className = 'kecil';
                  info.textContent = 'PIN baru ' + u.nama + ': ' + r.pin;
                  await ulang();
                } catch (err) { info.className = 'kecil pesan-galat'; info.textContent = API.pesanGalat(err); }
              } }),
              tel ? h('a', { class: 'btn btn-kecil btn-sekunder', target: '_blank', rel: 'noopener',
                href: 'https://wa.me/' + tel + '?text=' + encodeURIComponent(pesanWa(u)), text: 'Kirim akses (WhatsApp)' }) : null)));
        }))));
      taruh(wadah, info, tabel,
        h('div', { style: 'margin-top:12px' }, h('button', { class: 'btn', type: 'button', text: '+ Tambah pengguna', onclick: () => form(null) })),
        formWadah,
        h('p', { class: 'kecil muted', text: 'WhatsApp hanya membuka pesan siap kirim. Aplikasi tidak mengirim pesan sendiri.' }));
    }
    gambar();
  }

  function gambarKunci(wadah, proyek) {
    const aktif = proyek.filter((p) => p.status === 'Aktif');
    const pilih = h('select', { 'aria-label': 'Proyek' }, aktif.map((p) => h('option', { value: p.id, text: p.id + ' · ' + p.nama })));
    const minggu = h('input', { type: 'number', min: '1', style: 'width:110px', 'aria-label': 'Minggu' });
    const hasil = h('div');
    const info = h('p', { class: 'kecil', role: 'status', 'aria-live': 'polite' });
    async function lihat() {
      info.className = 'kecil'; info.textContent = '';
      if (!pilih.value) { return; }
      if (!(Number(minggu.value) >= 1)) { info.className = 'kecil pesan-galat'; info.textContent = 'Isi nomor minggu dulu.'; return; }
      taruh(hasil, h('p', { class: 'muat', text: 'Memeriksa…' }));
      try {
        const r = await panggil('statusMinggu', { pin: sesi.get().pin, pid: pilih.value, minggu: Number(minggu.value) });
        const kunci = r.status === 'Final';
        taruh(hasil, 
          h('p', null, 'Status minggu ke-' + minggu.value + ': ', badgeStatus(r.status || ''), r.oleh ? h('span', { class: 'kecil muted', text: ' · ' + r.oleh + ' ' + r.waktu }) : null),
          r.catatanPm ? h('p', { class: 'kecil', text: 'Catatan PM: ' + r.catatanPm }) : null,
          !r.bolehKunci ? h('p', { class: 'kecil muted', text: 'Hanya Project Manager yang bisa mengunci atau membuka kembali minggu. Minggu terkunci otomatis saat PM menyetujui laporan.' })
          : kunci
            ? h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Buka kembali', onclick: async () => {
              const c = await dialog({ judul: 'Buka kembali minggu ' + minggu.value, pesan: 'Pengawas bisa mengubah lagi. Tulis catatan untuk pengawas (opsional).', input: 'area', ya: 'Buka kembali' });
              if (c === null) return;
              try { await panggil('kunciMinggu', { pin: sesi.get().pin, pid: pilih.value, minggu: Number(minggu.value), aksi: 'buka', catatan: c }); info.textContent = 'Minggu dibuka kembali.'; lihat(); }
              catch (err) { info.className = 'kecil pesan-galat'; info.textContent = API.pesanGalat(err); }
            } })
            : h('button', { class: 'btn btn-oranye', type: 'button', text: 'Kunci minggu ini', onclick: async () => {
              const ya = await dialog({ judul: 'Kunci minggu ' + minggu.value + '?', pesan: 'Pengawas tidak bisa mengubah isian minggu ini sampai Anda membukanya kembali.', ya: 'Kunci' });
              if (!ya) return;
              try { await panggil('kunciMinggu', { pin: sesi.get().pin, pid: pilih.value, minggu: Number(minggu.value), aksi: 'kunci' }); info.textContent = 'Minggu dikunci.'; lihat(); }
              catch (err) { info.className = 'kecil pesan-galat'; info.textContent = API.pesanGalat(err); }
            } }));
      } catch (err) { taruh(hasil, ); info.className = 'kecil pesan-galat'; info.textContent = API.pesanGalat(err); }
    }
    taruh(wadah, h('div', { class: 'card' },
      h('div', { class: 'field' }, h('label', { text: 'Proyek' }), pilih),
      h('div', { class: 'field' }, h('label', { text: 'Minggu ke' }), minggu),
      h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Lihat status', onclick: lihat }),
      info, hasil));
  }

  function gambarPengingat(wadah, pr) {
    const info = h('p', { class: 'kecil', role: 'status', 'aria-live': 'polite' });
    const daftar = pr.proyek.map((x) => {
      const pesanTeks = (nama) => 'Halo ' + nama + ', mohon isi progres minggu ke-' + x.minggu + ' proyek ' + x.nama + '.' + (x.tertinggal && x.tertinggal.length ? '\nMinggu yang belum terisi: ' + x.tertinggal.join(', ') + '.' : '') + '\nBuka: ' + pr.linkForm + '\nTerima kasih.';
      return h('div', { class: 'card', style: 'margin-bottom:10px' },
        h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('strong', { text: x.id + ' · ' + x.nama }),
          badgeStatus(x.status === 'Belum diisi' ? '' : x.status),
          h('span', { class: 'kecil muted', text: 'Minggu ke-' + x.minggu + (x.status === 'Belum diisi' ? ' · belum diisi' : '') }),
          x.tertinggal && x.tertinggal.length ? h('span', { class: 'badge kosong', text: 'Terlambat: minggu ' + x.tertinggal.join(', ') + ' belum diisi' }) : null),
        x.perlu
          ? h('div', { class: 'aksi-baris', style: 'margin-top:8px' }, x.pengawas.length ? x.pengawas.map((g) => {
            const tel = noWa(g.telepon);
            return h('span', null,
              tel ? h('a', { class: 'btn btn-kecil btn-sekunder', target: '_blank', rel: 'noopener', href: 'https://wa.me/' + tel + '?text=' + encodeURIComponent(pesanTeks(g.nama)), text: 'WhatsApp ' + g.nama })
                : h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Salin pesan untuk ' + g.nama,
                  onclick: async () => { if (await salin(pesanTeks(g.nama))) info.textContent = 'Pesan untuk ' + g.nama + ' tersalin.'; } }));
          }) : h('span', { class: 'kecil muted', text: 'Belum ada pengawas yang ditugaskan ke proyek ini.' }))
          : null);
    });
    const hari = h('select', { 'aria-label': 'Hari pengingat otomatis' }, ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((x) => h('option', { value: x, text: x, selected: x === 'Jumat' })));
    const statusEmail = h('p', { class: 'kecil', role: 'status', 'aria-live': 'polite', text: 'Memeriksa status email otomatis…' });
    const riwayatEmail = h('ul', { class: 'kecil', style: 'margin:6px 0 0;padding-left:18px', 'aria-live': 'polite' });
    const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const catat = (teks, galat) => {
      const li = h('li', { class: galat ? 'pesan-galat' : '', text: jam() + ' · ' + teks });
      riwayatEmail.insertBefore(li, riwayatEmail.firstChild);
      while (riwayatEmail.children.length > 5) riwayatEmail.removeChild(riwayatEmail.lastChild);
    };
    const tampilStatus = (r) => { statusEmail.textContent = r.aktif ? 'Status: pengingat otomatis AKTIF.' : 'Status: pengingat otomatis MATI.'; };
    const aksiEmail = async (aksi, pesanOk, tombol) => {
      if (tombol) tombol.disabled = true;
      catat(({ kirim: 'Mengirim email…', pasang: 'Menjadwalkan…', lepas: 'Mematikan…', status: 'Memeriksa…' })[aksi]);
      try {
        const r = await panggil('pengingatEmail', { pin: sesi.get().pin, aksi, hari: hari.value });
        tampilStatus(r);
        if (aksi !== 'status') catat(pesanOk(r));
        else riwayatEmail.removeChild(riwayatEmail.firstChild);
      } catch (err) { catat('Gagal: ' + API.pesanGalat(err), true); } finally { if (tombol) tombol.disabled = false; }
    };
    aksiEmail('status', () => '');
    taruh(wadah, info, daftar.length ? daftar : kosong('Tidak ada proyek aktif', 'Belum ada proyek aktif untuk diingatkan.'),
      h('div', { class: 'card' }, h('h3', { text: 'Email pengingat' }),
        h('p', { class: 'kecil muted', text: 'Email dikirim ke pengawas yang proyeknya belum diisi minggu ini (alamat email di data pengguna).' }),
        h('div', { class: 'aksi-baris' },
          h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Kirim email sekarang', onclick: (e) => aksiEmail('kirim', (r) => r.terkirim ? r.terkirim + ' email terkirim ke pengawas yang belum mengisi.' : 'Tidak ada email terkirim: semua proyek sudah diisi, atau pengawas belum punya alamat email.', e.target) }),
          hari, h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Aktifkan tiap minggu (08.00)', onclick: (e) => aksiEmail('pasang', (r) => 'Dijadwalkan tiap ' + r.hari + ' pukul 08.00.', e.target) }),
          h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Matikan', onclick: (e) => aksiEmail('lepas', () => 'Pengingat otomatis dimatikan.', e.target) })),
        statusEmail, riwayatEmail),
      h('p', { class: 'kecil muted', text: 'Selain email, pengingat bisa lewat WhatsApp atau disalin manual. Isi nomor telepon di data pengguna agar tombol WhatsApp muncul.' }));
  }

  function gambarPengaturan(wadah, pg) {
    const info = h('p', { class: 'kecil', role: 'status', 'aria-live': 'polite' });
    const hasil = h('div');
    taruh(wadah, h('div', { class: 'card' },
      h('div', { class: 'field' }, h('label', { text: 'Link aplikasi untuk pengawas' }),
        h('input', { type: 'text', value: pg.linkForm, readonly: true, onfocus: (e) => e.target.select() }),
        h('div', { class: 'aksi-baris', style: 'margin-top:8px' },
          h('button', { class: 'btn btn-kecil btn-sekunder', type: 'button', text: 'Salin link', onclick: async () => { if (await salin(pg.linkForm)) info.textContent = 'Link tersalin.'; } }))),
      info,
      h('h3', { text: 'Periksa dan siapkan sheet' }),
      h('p', { class: 'kecil muted', text: 'Membuat sheet atau kolom yang dibutuhkan fitur lanjutan bila belum ada. Aman dijalankan berulang kali.' }),
      h('button', { class: 'btn btn-sekunder', type: 'button', text: 'Periksa dan siapkan sheet', onclick: async (e) => {
        e.target.disabled = true;
        try {
          const r = await panggil('siapkanSheet', { pin: sesi.get().pin });
          taruh(hasil, h('ul', { class: 'perhatian-list' }, r.catatan.map((c) => h('li', { text: c }))));
        } catch (err) { taruh(hasil, h('p', { class: 'pesan-galat', text: API.pesanGalat(err) })); }
        e.target.disabled = false;
      } }),
      hasil,
      h('h3', { text: 'Data kontrak per proyek' }),
      h('div', { class: 'aksi-baris' }, pg.proyek.map((p) => h('a', { class: 'btn btn-kecil btn-sekunder', href: '#/kontrak/' + encodeURIComponent(p.id), text: p.id })))));
  }

  /** Data kontrak (sheet KONTRAK): nomor SPK, pemberi kerja, rekening, uang muka, retensi, dan lainnya. */
  async function halamanKontrak(pid) {
    const s = wajibDireksi();
    if (!s) return;
    muat('Memuat data kontrak…');
    let r;
    try { r = await panggil('kontrakBaca', { pin: s.pin, pid: pid }); } catch (err) { galat(err, () => halamanKontrak(pid)); return; }
    const kolom = r.kolom.map((k) => ({ k: k, el: h('input', { type: 'text', value: k.nilai, id: 'kt-' + k.kunci.replace(/\W+/g, '-') }) }));
    const galatEl = h('p', { class: 'pesan-galat', role: 'alert' });
    const tombol = h('button', { class: 'btn btn-besar', type: 'submit', text: 'Simpan data kontrak' });
    const form = h('form', { class: 'card', novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        galatEl.textContent = '';
        tombol.disabled = true;
        const nilai = {};
        kolom.forEach((x) => { nilai[x.k.kunci] = x.el.value; });
        try {
          await panggil('kontrakSimpan', { pin: s.pin, pid: pid, nilai: nilai });
          pesan('ok', 'Data kontrak ' + pid + ' disimpan.');
          location.hash = '#/direksi';
        } catch (err) { galatEl.textContent = API.pesanGalat(err); tombol.disabled = false; }
      } },
      kolom.map((x) => h('div', { class: 'field' },
        h('label', { for: x.el.id, text: x.k.kunci + (x.k.wajib ? ' *' : '') }), x.el,
        x.k.ket ? h('p', { class: 'kecil muted', text: x.k.ket }) : null)),
      galatEl, tombol);
    tampil(h('h1', { text: 'Data kontrak ' + pid }), kembali('#/direksi', '← Ringkasan'),
      h('p', { class: 'kecil muted', text: 'Tanda * wajib untuk dokumen tagihan. Uang muka dan retensi dipakai untuk menghitung tagihan.' }), form);
  }

  function tombolKontrak(p) {
    return h('div', { class: 'card', style: 'margin-top:12px' },
      h('p', { class: 'kecil muted', text: 'Nomor SPK, pemberi kerja, rekening, uang muka, retensi, dan cara pembayaran dipakai untuk menghitung dan mencetak tagihan.' }),
      h('a', { class: 'btn btn-sekunder', href: '#/kontrak/' + encodeURIComponent(p.id), text: 'Data kontrak' }));
  }

  // ---------- Router ----------
  function rute() {
    footer();
    const hash = location.hash || '#/';
    const bagian = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    pesan(null);
    if (MODE_CONTOH && !sesi.get() && (bagian[0] === 'lapangan' || bagian[0] === 'direksi')) {
      // pratinjau saja: sesi contoh tanpa PIN nyata
      sesi.set({ peran: bagian[0] === 'direksi' ? 'direksi' : 'pengawas', pin: 'contoh', nama: 'Contoh',
        proyek: [{ id: 'CTH', nama: 'Proyek CONTOH (bukan data nyata)', lokasi: 'Lokasi contoh', mulai: new Date(Date.now() - 21 * 86400000).toISOString().slice(0, 10) }] });
    }
    // tandai menu yang aktif (sidebar dan tab bawah)
    const menuAktif = bagian[0] === 'lapangan' || bagian[0] === 'masuk' && bagian[1] !== 'direksi' ? 'lapangan'
      : bagian[0] === 'kelola' ? 'kelola'
      : bagian[0] === 'direksi' || bagian[0] === 'kontrak' || bagian[0] === 'tagihan' || bagian[0] === 'masuk' ? 'direksi' : null;
    // Menu Kelola hanya untuk direksi (server juga menolak PIN non-direksi).
    const jadiDireksi = !!(sesi.get() && sesi.get().peran === 'direksi');
    document.querySelectorAll('[data-menu="kelola"]').forEach((a) => { a.style.display = jadiDireksi ? '' : 'none'; });
    document.querySelectorAll('[data-menu]').forEach((a) => {
      if (a.dataset.menu === menuAktif) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (bagian[0] === '' ) return beranda();
    if (bagian[0] === 'masuk') return masuk(bagian[1] === 'direksi' ? 'direksi' : 'pengawas');
    if (bagian[0] === 'lapangan') {
      if (bagian.length === 1) return lapanganProyek();
      if (bagian[2] === 'minggu') return lapanganIsi(bagian[1], Number(bagian[3]));
      return lapanganMinggu(bagian[1]);
    }
    if (bagian[0] === 'direksi') return direksi();
    if (bagian[0] === 'kelola') return kelola();
    if (bagian[0] === 'kontrak') return halamanKontrak(bagian[1]);
    if (bagian[0] === 'tagihan') return halamanTagihan(bagian[1], bagian[2]);
    return beranda();
  }

  btnKeluar.addEventListener('click', () => { sesi.clear(); location.hash = '#/'; pesan('info', 'Anda sudah keluar.'); });
  window.addEventListener('hashchange', rute);
  if (MODE_CONTOH) pesan('warn', 'Mode pratinjau: data CONTOH, bukan data proyek.');
  try {
    rute();
  } catch (err) {
    tampil(kosong('Aplikasi gagal dibuka', 'Muat ulang halaman. Jika tetap gagal, hubungi admin. (' + (err && err.message) + ')'));
  }
  // Jika skrip tidak berjalan (mis. pratinjau berkas di penampil Drive), beri tahu pengguna.
  setTimeout(() => {
    if (layar.querySelector('.awal')) {
      tampil(kosong('Aplikasi belum bisa tampil di sini',
        'Buka berkas index.html dengan Chrome, Edge, atau Safari (klik dua kali pada berkas, atau buka dari alamat hosting). Pratinjau di penampil file biasanya tidak menjalankan aplikasi.'));
    }
  }, 4000);
})();
