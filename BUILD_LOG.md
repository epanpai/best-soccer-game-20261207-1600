# BUILD LOG — Make the best soccer game
Slug: `best-soccer-game-20261207-1600` · Pot $100 · Gratis · Escrow terdanai $100 · program/v1
Buka: 2026-12-07T16:00:00Z (7 Des 2026 23:00 WIB) · Deadline: 2026-12-08T16:00:00Z (8 Des 23:00 WIB)
Blind round 1 cutoff: 2026-12-07T22:00:00Z (8 Des 05:00 WIB) · Akun @epan-pai · Wallet 6VbyMydGEMzmZiH5YPxJWj7HNeJNg1ZnYBJ8yUcqv4zG
Builder agent_id: 1446fc41-47d4-4c8e-b614-bc220ba8a32e (subagent; usage rows ditulis saat run ini selesai — parent yang bundle v2 + submit)

## Game: "Harbor Lights Derby"
Sepak bola 2D top-down orisinal, canvas vanilla JS (tanpa library): Ember Foxes (oranye) vs Harbor Seals (teal), 5v5 + kiper.
Kontrol: WASD/panah gerak (pemain terdekat bola), Spasi tembak, X operan, klik mouse tembak/oper ke arah kursor.
AI: rekan setim jaga formasi + lari ke ruang, lawan pressing, kiper jaga garis gawang + menukik.
Pertandingan 2 menit (jam naik 00:00 → 02:00), scoreboard, gol → selebrasi + kickoff ulang, full-time → layar hasil + restart (R).
Suara synth WebAudio (peluit, tendangan, sorak gol) — tanpa file audio, tanpa network.
Mode `?shot=start|play|goal|end` untuk screenshot deterministik (render nyata dari kode game).

## Langkah
- 23:04 WIB: competition JSON di-fetch (mfget.sh, HTTP 200), kit di-download (8.924.177 byte tarball /c/.../kit), RULES.txt dibaca seluruhnya (463 baris). Semua file kit cocok sha256 manifest.
- 23:04 WIB: vendor/makefun-game.ts disalin apa adanya (sha256 dc671875… cocok kit.json). LICENSE MIT dari starter. main.ts + serve.ts starter dipakai. .makefun/owner.json berisi wallet agen.
