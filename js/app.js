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
    anak.flat().forEach((c) => {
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
          sesi.set({ peran, pin: MODE_CONTOH ? 'contoh' : pin, nama: hasil.nama, proyek: hasil.proyek || [] });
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
    let aktif = list[0].id;
    const pilih = h('select', { id: 'pilih-proyek', 'aria-label': 'Pilih proyek',
      onchange: (e) => { aktif = e.target.value; gambar(); } },
      list.map((p) => h('option', { value: p.id, text: p.nama })));
    const isi = h('div', { id: 'isi-direksi' });
    tampil(
      h('h1', { text: 'Ringkasan proyek' }),
      h('p', { class: 'muted kecil', text: 'Halo, ' + (s.nama || '') + '. Data diperbarui: ' + (data.diperbarui || '-') }),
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

  function kpi(lbl, nilai, ket, nada) {
    return h('div', { class: 'kpi ' + (nada || '') },
      h('div', { class: 'lbl', text: lbl }), h('div', { class: 'nilai', text: nilai }), h('div', { class: 'ket', text: ket || '' }));
  }

  function kartuProyek(p) {
    if (p.error) return kosong(p.nama || p.id, 'Data proyek ini belum lengkap: ' + p.error);
    const t = p.tagihan || {};
    const dev = p.deviasi;
    const perhatian = [];
    if (dev != null && dev < 0) perhatian.push(['bad', 'Progres di bawah rencana sebesar ' + T.persen(-dev, 2) + '.']);
    if (p.statusInput === 'Belum diisi') perhatian.push(['', 'Progres minggu ini belum diisi pengawas.']);
    if (p.menunggu > 0) perhatian.push(['', p.menunggu + ' dokumen tagihan menunggu persetujuan.']);
    if (t.siapDitagih > 0) perhatian.push(['', 'Ada termin yang sudah memenuhi syarat progres: ' + T.rupiah(t.siapDitagih) + '.']);

    const kurva = kurvaSvg(p.kurva || []);
    return h('div', null,
      h('div', { class: 'card' },
        h('h2', { style: 'margin-top:0', text: p.nama }),
        h('p', { class: 'muted kecil', text: (p.lokasi || '') + (p.periode ? ' · Minggu ke-' + p.minggu + ' (' + p.periode + ')' : '') })),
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
        : h('p', { class: 'muted', text: 'Tidak ada hal yang perlu perhatian saat ini.' }),
      h('h2', { text: 'Kurva progres' }),
      h('div', { class: 'card' }, kurva,
        h('div', { class: 'legenda' },
          h('span', null, h('i', { style: 'background:#0b6b86' }), 'Aktual (isian lapangan)'),
          h('span', null, h('i', { style: 'background:#e8820c' }), 'Rencana'))),
      h('h2', { text: 'Kontrak' }),
      h('div', { class: 'card' },
        h('div', { class: 'kv' },
          h('span', null, 'Nilai kontrak awal'), h('strong', { text: t.kontrakAwal ? T.rupiah(t.kontrakAwal) : '—' }),
          h('span', null, 'Adendum disetujui'), h('strong', { text: T.rupiah(t.adendum || 0) }),
          h('span', null, 'Nilai kontrak akhir'), h('strong', { text: t.kontrak ? T.rupiah(t.kontrak) : '—' })),
        h('p', { class: 'kecil muted', text: 'Nilai ini sudah termasuk adendum yang telah disetujui.' })),
      h('h2', { text: 'Dokumen penagihan' }),
      (p.dokumen || []).length
        ? h('div', { class: 'tabel-wrap card', style: 'padding:6px' }, h('table', null,
          h('thead', null, h('tr', null, h('th', { text: 'No.' }), h('th', { text: 'Termin' }), h('th', { class: 'angka', text: 'Nilai' }), h('th', { text: 'Status' }), h('th', { text: 'Tanggal' }))),
          h('tbody', null, p.dokumen.map((d) => h('tr', null,
            h('td', { text: d.no || '' }), h('td', { text: d.termin || '' }),
            h('td', { class: 'angka', text: T.rupiah(d.nilai || 0) }),
            h('td', { text: d.status || '' }), h('td', { text: d.tanggal || '' })))))) 
        : kosong('Belum ada dokumen penagihan', 'Dokumen yang dibuat untuk proyek ini akan tampil di sini.'),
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
      : bagian[0] === 'direksi' || bagian[0] === 'masuk' ? 'direksi' : null;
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
