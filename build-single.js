// Membuat satu berkas HTML utuh (CSS + JS + config digabung) agar bisa dibuka dengan klik dua kali.
// Jalankan: node build-single.js  -> menghasilkan dist/laporan-proyek.html
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const rd = (p) => fs.readFileSync(path.join(dir, p), 'utf8');
let html = rd('index.html');
html = html.replace(/<link rel="stylesheet" href="css\/style.css">/, () => '<style>\n' + rd('css/style.css') + '\n</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>\n' + rd(src) + '\n</script>');
fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
fs.writeFileSync(path.join(dir, 'dist', 'laporan-proyek.html'), html);
console.log('dibuat: dist/laporan-proyek.html', html.length, 'byte');
