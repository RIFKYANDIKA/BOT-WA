# 🤖 BOT KYYSTORE

**Bot WhatsApp** untuk jual-beli akun game (FreeFire, Mobile Legends, PUBG, dll.) dengan sistem transaksi otomatis, admin approval, dan dashboard via WhatsApp.

---

## ✨ Fitur

| Fitur | Deskripsi |
|-------|-----------|
| 🛒 **Jual Akun** | Pasang akun game dengan format mudah |
| 📋 **Lihat Akun** | Tampilkan semua akun yang tersedia |
| 💰 **Beli Akun** | Beli akun langsung dari WhatsApp |
| 📊 **Transaksi** | Riwayat transaksi lengkap |
| 👑 **Admin Panel** | Approve/tolak transaksi, hapus akun |
| 💵 **Saldo** | Saldo otomatis masuk setelah transaksi disetujui |
| 🔐 **Keamanan** | Session tersimpan, login via QR |

---

## 📱 Cara Pakai

### Untuk Pembeli
| Perintah | Fungsi |
|----------|--------|
| `menu` | Lihat menu utama |
| `!beli` | Lihat daftar akun tersedia |
| `!detail [id]` | Lihat detail akun |
| `!beli [id]` | Beli akun |
| `!transaksi` | Lihat riwayat transaksi |
| `!saldo` | Cek saldo |

### Untuk Penjual
| Perintah | Fungsi |
|----------|--------|
| `!jual Game\|Nama\|Level\|Karakter\|Harga` | Pasang akun |
| `!transaksi` | Lihat pesanan masuk |
| `!batal [id]` | Batalkan pesanan |

### Untuk Admin
| Perintah | Fungsi |
|----------|--------|
| `!admin-list` | Lihat semua akun |
| `!admin-transaksi` | Lihat transaksi pending |
| `!admin-setuju [id]` | Setujui transaksi |
| `!admin-tolak [id]` | Tolak transaksi |
| `!admin-hapus [id]` | Hapus akun |

---

## 🛠️ Teknologi

- **[whatsapp-web.js](https://wwebjs.dev/)** — Library WhatsApp Web
- **Node.js** — Runtime JavaScript
- **SQLite** — Database ringan
- **Puppeteer** — Headless browser

---

## 🚀 Deploy ke Hosting

### 1. Clone Repo
```bash
git clone https://github.com/RIFKYANDIKA/kyystore-bot.git
cd kyystore-bot
















































