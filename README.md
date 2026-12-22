# Space Havoc

**[Main Space Havoc](https://space-havoc.mynetstart.workers.dev/)**

Permainan arena cakera plasma untuk pelayar desktop dan telefon dalam mod landskap. Empat watak bertarung serentak. Pemain pertama yang mengumpul 5 mata menang. Jika masa 90 saat tamat, skor tertinggi menentukan pemenang. Skor sama di tempat pertama dikira seri.

## Cara bermain

- **Solo** — Pilih PLAY → Solo vs Bots → alien → READY → arena → START.
- **Hos** — Pilih PLAY → Create Room, pilih alien dan arena, kemudian tekan Create Room. Kongsi kod enam aksara atau gunakan Copy link. Tunggu rakan masuk sebelum menekan START.
- **Rakan** — Buka pautan jemputan atau pilih PLAY → Join Room. Pilih alien, tekan READY dan sahkan kod bilik.
- **Telefon** — Gunakan kayu ria maya, Throw untuk menyasarkan lawan terdekat, dan Dash untuk mengelak. Tekan ikon emote di sebelah kanan.
- **Desktop** — Gerak dengan WASD atau anak panah. Tekan Space untuk sasaran automatik atau klik arena untuk membidik. Tahan untuk melontar berulang kali. Shift mengaktifkan dash, E memaparkan emote dan Esc membuka menu.
- Cakera perlu kembali sebelum lontaran seterusnya. Bergerak ke arah cakera untuk menangkapnya lebih awal. Kapsul hijau memberi peningkatan kelajuan dan mengurangkan masa menunggu selama enam saat.

| Arena | Bahaya |
| --- | --- |
| Orbit Station | Laser berputar |
| Asteroid Belt | Hujan meteor dengan amaran kawasan impak |
| Black Hole Rim | Tarikan graviti ke tengah |
| UFO Hangar | Pancaran tarikan bergerak |

## Multiplayer

Cloudflare Worker menghidangkan fail statik dari `public/` dan menghalakan WebSocket `/room/:code` ke satu Durable Object bagi setiap kod bilik. Pelayan menjalankan simulasi 30 kali sesaat dan menghantar keadaan permainan kira-kira 15 kali sesaat. Klien menghantar input. Kedudukan, perlanggaran, kiraan masa dan mata dikira oleh pelayan.

- Maksimum empat pemain. Bot mengisi tempat kosong. Alien sama akan ditukar kepada alien lain yang tersedia.
- Jika hos keluar, pemain seterusnya mengambil alih. Bot menggantikan pemain yang terputus semasa perlawanan. Penyertaan baharu dibuka antara pusingan.
- Menu jeda hanya menghentikan perlawanan solo. Dalam talian, perlawanan diteruskan hingga tamat.
- Bilik disimpan dalam memori. Bilik kosong dibersihkan dan lobi tanpa perlawanan ditutup selepas tiga minit. Deployment atau restart boleh menamatkan sesi aktif.
- Nama, bunyi, syiling, permata dan barangan kosmetik disimpan di `localStorage` pelayar. Tiada akaun, transaksi wang sebenar atau penyegerakan inventori antara peranti. Kod bilik membolehkan sesiapa yang memilikinya menyertai lobi.
- Grafik Canvas 2D menggunakan bentuk bersegi, pencahayaan dan animasi untuk gaya low-poly. Tiada aset permainan pihak ketiga atau CDN diperlukan.

## Pembangunan dan ujian

Gunakan Node.js 24 dan npm. Dari direktori akar projek, jalankan

```sh
npm ci
npm test
npm run dev
```

Buka http://127.0.0.1:8787 dalam dua tab. Semasa pelayan berjalan, jalankan ujian integrasi dari terminal kedua.

```sh
npm run smoke
```

Ujian menghubungkan empat pemain melalui WebSocket dan menyemak had bilik, kuasa hos, pergerakan pada semua klien, penolakan pemain lewat serta pemindahan hos.

## Cloudflare Workers

`wrangler.toml` menetapkan Worker `space-havoc`, binding aset `ASSETS`, binding Durable Object `ROOMS` dan migrasi SQLite pertama untuk `ArenaRoom`.

```sh
npx wrangler login
npx wrangler deploy --dry-run
npm run deploy
```

Semak akaun yang dipilih sebelum deploy. Untuk menyemak sambungan selepas deploy, jalankan `npm run smoke -- https://space-havoc.mynetstart.workers.dev` dengan URL sebenar. Sambungan aktif boleh menggunakan kuota Cloudflare. Semak penggunaan sebelum membuka akses kepada khalayak besar.
