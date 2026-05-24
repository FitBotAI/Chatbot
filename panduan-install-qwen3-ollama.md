# Panduan Install LLM Lokal (Qwen3) via Ollama
### Gratis, Offline, Tanpa Langganan

---

## Apa itu Ollama dan Qwen3?

- **Ollama** = "mesinnya" — aplikasi untuk menjalankan LLM di komputer sendiri
- **Qwen3** = "modelnya" — AI buatan Alibaba yang dijalankan di atas Ollama
- Analoginya: Ollama = pemutar musik, Qwen3 = lagunya

Setelah install, kamu bisa chat dengan AI secara **gratis, offline, dan privat** — semua data tetap di komputer kamu sendiri.

---

## Kebutuhan Minimum

| Komponen | Minimum |
|----------|---------|
| RAM | 8 GB |
| Storage kosong | 6 GB |
| OS | Fedora / Windows 10 atau 11 |
| Internet | Hanya untuk download awal |

---

## PANDUAN A — Fedora Linux

### Langkah 0 — Cek spesifikasi dulu

Buka terminal, jalankan:

```bash
free -h && df -h ~
```

Pastikan RAM tersedia minimal 7 GB dan storage kosong minimal 6 GB.
Kalau storage mepet, bersihkan dulu:

```bash
sudo dnf clean all
go clean -cache
pip cache purge
rm -rf ~/.cache/gopls ~/.cache/tracker3
```

Cek lagi setelah bersih:

```bash
df -h ~
```

---

### Langkah 1 — Install Ollama

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

Script ini otomatis:
- Deteksi distro Fedora
- Install binary ke `/usr/local/bin`
- Buat systemd service agar Ollama jalan otomatis saat boot

---

### Langkah 2 — Verifikasi instalasi

```bash
ollama --version
systemctl status ollama
```

Harus muncul `Active: active (running)`. Kalau belum jalan:

```bash
sudo systemctl start ollama
sudo systemctl enable ollama
```

---

### Langkah 3 — Download model Qwen3

Pilih sesuai RAM:

| Model | Ukuran file | RAM yang dibutuhkan |
|-------|-------------|---------------------|
| `qwen3:4b` | ~2.6 GB | 6 GB |
| `qwen3:8b` | ~5 GB | 8 GB (rekomendasi) |
| `qwen3:14b` | ~9 GB | 16 GB |

Untuk RAM 8 GB:

```bash
ollama pull qwen3:8b
```

Tunggu sampai download selesai (tergantung kecepatan internet).

---

### Langkah 4 — Mulai chat!

```bash
ollama run qwen3:8b
```

Muncul prompt `>>>` — langsung ketik pertanyaan kamu. Contoh:

```
Halo, kamu bisa apa saja?
```

---

## PANDUAN B — Windows

### Langkah 0 — Cek spesifikasi dulu

Buka **Task Manager** (Ctrl + Shift + Esc):
- Tab **Performance** → **Memory**: pastikan RAM tersedia minimal 7 GB
- Tab **Performance** → **Disk**: pastikan storage kosong minimal 6 GB

---

### Langkah 1 — Download dan install Ollama

1. Buka browser, pergi ke: **https://ollama.com/download**
2. Klik tombol **Download for Windows**
3. Jalankan file `.exe` yang terdownload
4. Ikuti proses instalasi seperti aplikasi Windows biasa (Next → Next → Install)

Ollama akan otomatis jalan di background (lihat icon di system tray pojok kanan bawah).

---

### Langkah 2 — Buka Command Prompt

Tekan `Windows + R`, ketik `cmd`, tekan Enter.

Verifikasi Ollama sudah terinstall:

```
ollama --version
```

---

### Langkah 3 — Download model Qwen3

Di Command Prompt, jalankan:

```
ollama pull qwen3:8b
```

Tunggu sampai download selesai.

---

### Langkah 4 — Mulai chat!

```
ollama run qwen3:8b
```

Muncul prompt `>>>` — langsung ketik pertanyaan kamu!

---

## Perintah Penting (Berlaku di Semua OS)

### Di dalam sesi chat:

| Perintah | Fungsi |
|----------|--------|
| `/set nothink` | Matikan thinking mode → lebih cepat, untuk chat biasa |
| `/set think` | Aktifkan thinking mode → lebih akurat, untuk coding/logika |
| `/clear` | Hapus riwayat percakapan (hemat RAM) |
| `/bye` | Keluar dari sesi chat |
| `/?` | Lihat semua perintah yang tersedia |

### Di terminal / Command Prompt:

```bash
ollama list              # lihat model yang sudah terinstall
ollama pull qwen3:8b     # download model baru
ollama run qwen3:8b      # mulai chat
ollama rm qwen3:8b       # hapus model
```

---

## Start & Stop Ollama

### Linux (Fedora):

```bash
sudo systemctl start ollama    # jalankan
sudo systemctl stop ollama     # stop
systemctl status ollama        # cek status
```

### Windows:

Ollama otomatis jalan saat Windows nyala. Untuk stop, klik kanan icon Ollama di system tray → **Quit Ollama**.

---

## Tips Pemakaian

- **Untuk chat santai**: gunakan `/set nothink` biar lebih cepat
- **Untuk coding atau soal logika**: gunakan `/set think` biar lebih akurat
- **RAM terasa berat**: ketik `/clear` di sesi chat untuk reset context, atau tutup aplikasi berat lainnya
- **Mau ganti topik**: selalu `/clear` dulu biar model tidak kebawa konteks lama
- **Setelah download, bisa dipakai offline**: tidak perlu internet lagi

---

## Pertanyaan Umum

**Q: Kenapa jawabannya lambat?**
A: Kemungkinan jalan di CPU-only mode (tidak ada GPU). Ketik `/set nothink` untuk mempercepat. Kalau punya GPU NVIDIA/AMD, bisa setup driver agar Ollama pakai GPU.

**Q: Apakah data saya aman?**
A: Ya, 100%. Semua proses terjadi di komputer kamu sendiri, tidak ada data yang dikirim ke server manapun.

**Q: Apakah perlu internet terus?**
A: Hanya saat pertama download model. Setelah itu bisa dipakai sepenuhnya offline.

**Q: Bedanya `qwen3:4b` dan `qwen3:8b` apa?**
A: Angkanya menunjukkan jumlah parameter (ukuran model). Makin besar = makin pintar tapi makin butuh RAM. Untuk RAM 8 GB, `qwen3:8b` sudah optimal.

---

*Dibuat berdasarkan instalasi langsung di Fedora — Mei 2026*
