# Pulau Hari 2 — proyek render (1080x1920 HD)

Isi: karakter baru (sama dengan video referensi, jalan melompat-lompat), pulau bertekstur
(tanah retak, batu, kaktus, pohon mati, laut, awan, bintang), sungai yang mengalir, tanah lembap,
parit, lubang tanam, bibit → semak/pohon/rumput/bunga yang tumbuh saat "senja", papan & hati & portal,
domba/gubuk/pohon buah sesuai kata di naskah. Suara: voiceover.wav (dari MP3 kamu, tidak dipercepat,
jeda panjang dipendekkan ke ~0,45 detik). Durasi 130,2 detik.

## Render sendiri
1. Pasang Node.js LTS (nodejs.org).
2. Windows: klik dua kali `render.bat`.  Mac/Linux: `bash render.sh`.
3. Hasil: `final.mp4` (1080x1920, 30 fps, ada suara). 3.900 frame, perkirakan 30–90 menit.

## Tes cepat sebelum render penuh
- `test_render.bat` → 3 detik pertama.
- `test_render.bat 1250 1340` → adegan mencangkul. `test_render.bat 2150 2250` → senja (tumbuhan).
  `test_render.bat 3300 3400` → penutup (papan, portal, domba, gubuk).
- Kalau error: klik `check.bat`, lalu kirim `out/check_log.txt`.

## Yang bisa diubah
- `src/hero.js` warna/ekspresi karakter. `src/track.js` rute & aksi. `src/camera.js` kamera & waktu (siang/senja).
- Kalau terlalu berat: turunkan `--concurrency=3` jadi 2 di render.bat. Tepi kurang halus: `MSAA = 4` di src/Full.jsx.
- Teks naskah tanpa tag [emosi]/<break> ada di SHOTS.txt (harus sama dengan suara kalau diubah).
