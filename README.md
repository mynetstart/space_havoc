# Space Havoc

**[Main Space Havoc](https://space-havoc.mynetstart.workers.dev/)**

Permainan arena cakera plasma untuk pelayar desktop dan telefon dalam mod landskap. Empat watak bersaing dalam tiga pusingan kalah mati.

## Format perlawanan

- Setiap pemain ada satu nyawa setiap pusingan. Cakera yang mengenai sasaran tanpa perlindungan menyingkirkannya sehingga pusingan seterusnya. Pemain yang tersingkir boleh menonton dan menggunakan Next atau Space untuk menukar kamera.
- Pemain terakhir yang bertahan mendapat satu mata. KO direkodkan berasingan. Jika semua pemain terakhir tersingkir serentak, tiada mata diberikan.
- Tiga pusingan dimainkan sepenuhnya. Jika mata tertinggi seri, hanya pemain yang berkongsi kedudukan pertama masuk ke pusingan tambahan. Pusingan tambahan diulang sehingga ada seorang pemenang.
- Setiap pusingan biasa berlangsung sehingga 42 saat. Pusingan tambahan berlangsung sehingga 30 saat. Dalam 18 saat terakhir, ikut bulatan pada radar dan kekal di dalam zon selamat yang semakin kecil. Keluar dari bulatan menyebabkan penyingkiran.
- Arena berukuran 1,552 × 930 unit permainan. Penghadang di kedua-dua sisi menghalang serangan terus dari titik mula.

## Cara bermain

- **Quick Play** — Terus cari pemain awam menggunakan alien yang dipilih. Tukar watak melalui Aliens sebelum bermain. Pelayan memilih arena secara rawak. Apabila empat orang masuk, perlawanan terus bermula. Jika selepas enam saat masih ada tempat kosong, bot mengisinya. Tekan Cancel untuk keluar semasa menunggu. Play Again mencari kumpulan baharu.
- **Kamera dan radar** — Kamera ikut watak anda selepas kiraan mula. Lingkaran putih pada radar menandakan kedudukan anda. Berlindung di belakang penghadang untuk memintas lontaran lawan. Cakera yang berpatah balik boleh menembusi penghadang.
- **Animasi** — Pilih Settings → Effects Low untuk mengurangkan zarah, gegaran dan gerakan kamera.
- **Hos** — Pilih Friends → Create Room, pilih alien dan arena, kemudian tekan Create Room. Kongsi kod enam aksara atau gunakan Copy link. Tunggu rakan masuk sebelum menekan START.
- **Rakan** — Buka pautan jemputan atau pilih Friends → Join Room. Pilih alien, tekan READY dan sahkan kod bilik.
- **Telefon** — Gunakan joystick maya, Throw untuk menyasarkan lawan terdekat, dan Dash untuk mengelak. Tekan ikon emote di sebelah kanan.
- **Desktop** — Gerak dengan WASD atau anak panah. Tekan Space untuk sasaran automatik atau klik arena untuk membidik. Tahan untuk melontar berulang kali. Shift mengaktifkan dash, E memaparkan emote dan Esc membuka menu.
- Cakera perlu kembali sebelum lontaran seterusnya. Bergerak ke arah cakera untuk menangkapnya lebih awal. Kapsul hijau memberi peningkatan kelajuan dan mengurangkan masa menunggu selama enam saat.

| Arena | Bahaya |
| --- | --- |
| Orbit Station | Laser berputar |
| Asteroid Belt | Hujan meteor dengan amaran kawasan impak |
| Black Hole Rim | Tarikan graviti ke tengah |
| UFO Hangar | Pancaran tarikan bergerak |

## Multiplayer

Cloudflare Worker menghidangkan fail statik dari `public/` dan menghalakan WebSocket `/room/:code` ke satu Durable Object bagi setiap kod bilik. Sambungan `/quick` menggunakan satu penyelaras yang merujuk pemain ke bilik awam terbuka. Setiap perlawanan berjalan dalam Durable Object berasingan. Jika bilik sudah bermula, penyelaras memilih bilik seterusnya. Tiada hos untuk mod awam. Pelayan menjalankan simulasi 30 kali sesaat dan menghantar keadaan permainan kira-kira 15 kali sesaat. Klien menghantar input. Kedudukan, perlanggaran, kiraan masa dan mata dikira oleh pelayan.

- Maksimum empat pemain. Bot mengisi tempat kosong. Alien sama akan ditukar kepada alien lain yang tersedia.
- Dalam bilik peribadi, jika hos keluar, pemain seterusnya mengambil alih. Bot menggantikan pemain yang terputus semasa perlawanan. Rakan baharu boleh masuk di lobi sebelum perlawanan bermula atau selepas perlawanan tamat.
- Perlawanan sentiasa dalam talian dan diteruskan ketika menu jeda dibuka.
- Bilik disimpan dalam memori. Bilik kosong dibersihkan dan lobi tanpa perlawanan ditutup selepas tiga minit. Deployment atau restart boleh menamatkan sesi aktif.
- Nama, tetapan bunyi dan animasi, syiling, permata dan barangan kosmetik disimpan di `localStorage` pelayar. Tiada akaun, transaksi wang sebenar atau penyegerakan inventori antara peranti. Kod bilik membolehkan sesiapa yang memilikinya menyertai lobi.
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
node test/quick.mjs
```

Ujian menghubungkan empat pemain melalui WebSocket dan menyemak had bilik, kuasa hos, pergerakan pada semua klien, penolakan pemain lewat serta pemindahan hos. Ujian Quick Play mengesahkan empat pemain dalam satu arena, bilik kedua serentak, pembatalan carian dan tiga bot untuk seorang pemain. Jalankan ujian ini dalam persekitaran tempatan yang kosong supaya sesi ujian tidak bertembung dengan pemain awam.

## Cloudflare Workers

`wrangler.toml` menetapkan Worker `space-havoc`, binding aset `ASSETS`, binding Durable Object `ROOMS` dan migrasi SQLite pertama untuk `ArenaRoom`.

```sh
npx wrangler login
npx wrangler deploy --dry-run
npm run deploy
```

Semak akaun yang dipilih sebelum deploy. Untuk menyemak sambungan selepas deploy, jalankan `npm run smoke -- https://space-havoc.mynetstart.workers.dev` dengan URL sebenar. Sambungan aktif boleh menggunakan kuota Cloudflare. Semak penggunaan sebelum membuka akses kepada khalayak besar.
