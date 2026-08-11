require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const db = require('./database');

const ADMIN = process.env.ADMIN_NUMBER || '6282185704325';
const BOT_NAME = process.env.BOT_NAME || 'BOT KYYSTORE';

// ========== INIT BOT ==========
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: true }
});

// ========== QR CODE ==========
client.on('qr', (qr) => {
  console.log('📱 Scan QR ini dengan WhatsApp:');
  qrcode.generate(qr, { small: true });
  console.log(`🔐 Untuk menghubungkan BOT ${BOT_NAME}`);
});

// ========== READY ==========
client.on('ready', () => {
  console.log(`✅ ${BOT_NAME} siap!`);
  console.log(`👑 Admin: ${ADMIN}`);
  console.log(`📱 Bot aktif sebagai: ${client.info.wid.user}`);
  
  // Kirim notifikasi ke admin bahwa bot siap
  client.sendMessage(`${ADMIN}@c.us`, 
    `🤖 *${BOT_NAME}* telah aktif!\n📱 Admin: ${ADMIN}\n🟢 Status: Online\n\nKetik *menu* untuk mulai.`
  );
});

// ========== PESAN MASUK ==========
client.on('message', async (message) => {
  const from = message.from;
  const body = message.body.trim();
  const isAdmin = from.includes(ADMIN) || from === `${ADMIN}@c.us`;

  console.log(`📩 Dari ${from}: ${body}`);

  // ========== MENU UTAMA ==========
  if (body.toLowerCase() === 'menu' || body.toLowerCase() === 'help' || body.toLowerCase() === 'start') {
    const menu = `
*🤖 ${BOT_NAME} - Menu Utama*

━━━━━━━━━━━━━━━━━━━━
*🛒 UNTUK PEMBELI:*
1. *!beli* - Lihat daftar akun tersedia
2. *!detail [id]* - Lihat detail akun
3. *!beli [id]* - Beli akun
4. *!transaksi* - Riwayat transaksi Anda
5. *!saldo* - Cek saldo Anda

*📤 UNTUK PENJUAL:*
6. *!jual Game|Nama|Level|Karakter|Harga*
   Contoh: !jual FreeFire|AlokPro|75|Alok|250000

*📋 LAINNYA:*
7. *!batal [id]* - Batalkan pesanan
8. *!bantuan* - Bantuan lengkap

━━━━━━━━━━━━━━━━━━━━
*📞 Admin:* ${ADMIN}
*💬 Bot:* ${BOT_NAME}
    `;
    await message.reply(menu);
    return;
  }

  // ========== BANTUAN LENGKAP ==========
  if (body.toLowerCase() === '!bantuan') {
    const help = `
*📖 PANDUAN LENGKAP ${BOT_NAME}*

━━━━━━━━━━━━━━━━━━━━
*CARA JUAL AKUN:*
!jual [Game]|[Nama]|[Level]|[Karakter]|[Harga]
Contoh: !jual FreeFire|AlokPro|75|Alok|250000

*CARA LIHAT AKUN:*
!beli → lihat semua akun
!detail 1 → lihat detail akun ID 1

*CARA BELI AKUN:*
!beli 1 → beli akun ID 1

*CARA CEK TRANSAKSI:*
!transaksi → lihat riwayat

*CARA BATALKAN:*
!batal 1 → batalkan transaksi ID 1

━━━━━━━━━━━━━━━━━━━━
*⚠️ KETENTUAN:*
- Hanya admin yang bisa setujui transaksi
- Saldo akan otomatis masuk ke penjual setelah admin approve
- Pastikan data akun benar sebelum menjual

*📞 Admin:* ${ADMIN}
    `;
    await message.reply(help);
    return;
  }

  // ========== JUAL AKUN ==========
  if (body.startsWith('!jual ')) {
    const parts = body.replace('!jual ', '').split('|');
    if (parts.length < 5) {
      await message.reply(`⚠️ Format salah!\nContoh: !jual FreeFire|AlokPro|75|Alok|250000\n\nAtau ketik *!bantuan* untuk panduan.`);
      return;
    }

    const [game, name, level, character, price] = parts.map(p => p.trim());
    const seller = from.replace('@c.us', '');

    db.run(
      'INSERT INTO accounts (seller_number, game, name, level, character, price, status) VALUES (?,?,?,?,?,?,?)',
      [seller, game, name, parseInt(level) || 0, character, parseInt(price) || 0, 'available'],
      function(err) {
        if (err) {
          console.error(err);
          message.reply('❌ Gagal menyimpan akun. Coba lagi.');
          return;
        }
        message.reply(`
✅ *AKUN BERHASIL DIPASANG!*
━━━━━━━━━━━━━━━━━━━━
🆔 ID: ${this.lastID}
🎮 Game: ${game}
👤 Nama: ${name}
⭐ Level: ${level}
⚔️ Karakter: ${character}
💰 Harga: Rp ${parseInt(price).toLocaleString()}
━━━━━━━━━━━━━━━━━━━━
📌 Tunggu pembeli menghubungi.
        `);
        
        // Notifikasi ke admin
        client.sendMessage(`${ADMIN}@c.us`, 
          `📢 *AKUN BARU DIPASANG*
━━━━━━━━━━━━━━━━━━━━
🆔 ID: ${this.lastID}
🎮 Game: ${game}
👤 Nama: ${name}
💰 Harga: Rp ${parseInt(price).toLocaleString()}
👤 Penjual: ${seller}
━━━━━━━━━━━━━━━━━━━━
Ketik *!admin-list* untuk lihat semua.
        `);
      }
    );
    return;
  }

  // ========== LIHAT DAFTAR AKUN ==========
  if (body.toLowerCase() === '!beli') {
    db.all('SELECT * FROM accounts WHERE status = "available" ORDER BY created_at DESC', (err, rows) => {
      if (err) {
        message.reply('❌ Gagal mengambil data.');
        return;
      }
      if (rows.length === 0) {
        message.reply('📭 *Belum ada akun yang dijual.*\nIngin jual? Ketik *!jual* dan ikuti formatnya.');
        return;
      }

      let list = `*📋 DAFTAR AKUN TERSEDIA*\n━━━━━━━━━━━━━━━━━━━━\n\n`;
      rows.forEach((row, i) => {
        list += `${i+1}. *${row.game}* - ${row.name}\n`;
        list += `   🆔 ID: ${row.id} | ⭐ Level: ${row.level} | ⚔️ ${row.character}\n`;
        list += `   💰 Rp ${row.price.toLocaleString()}\n`;
        list += `   Ketik *!detail ${row.id}* untuk detail\n\n`;
      });
      list += '━━━━━━━━━━━━━━━━━━━━\nKetik *!beli [id]* untuk membeli.';
      message.reply(list);
    });
    return;
  }

  // ========== DETAIL AKUN ==========
  if (body.startsWith('!detail ')) {
    const id = parseInt(body.replace('!detail ', ''));
    if (!id) {
      message.reply('⚠️ Masukkan ID akun. Contoh: !detail 1');
      return;
    }

    db.get('SELECT * FROM accounts WHERE id = ?', [id], (err, row) => {
      if (err || !row) {
        message.reply('❌ Akun tidak ditemukan.');
        return;
      }
      const detail = `
*📌 DETAIL AKUN ID ${row.id}*
━━━━━━━━━━━━━━━━━━━━
🎮 Game: ${row.game}
👤 Nama: ${row.name}
⭐ Level: ${row.level}
⚔️ Karakter: ${row.character}
🎨 Skin: ${row.skin || 'Tidak ada'}
💰 Harga: Rp ${row.price.toLocaleString()}
📝 Deskripsi: ${row.description || 'Tidak ada'}
📊 Status: ${row.status === 'available' ? '✅ Tersedia' : '❌ Terjual'}
👤 Penjual: ${row.seller_number}
━━━━━━━━━━━━━━━━━━━━
Ketik *!beli ${row.id}* untuk membeli.
      `;
      message.reply(detail);
    });
    return;
  }

  // ========== BELI AKUN ==========
  if (body.startsWith('!beli ')) {
    const id = parseInt(body.replace('!beli ', ''));
    if (!id) {
      message.reply('⚠️ Masukkan ID akun. Contoh: !beli 1');
      return;
    }

    const buyer = from.replace('@c.us', '');

    db.get('SELECT * FROM accounts WHERE id = ? AND status = "available"', [id], (err, account) => {
      if (err || !account) {
        message.reply('❌ Akun tidak tersedia atau sudah terjual.');
        return;
      }

      if (account.seller_number === buyer) {
        message.reply('⚠️ Anda tidak bisa membeli akun sendiri.');
        return;
      }

      db.run(
        'INSERT INTO transactions (account_id, buyer_number, seller_number, amount, status) VALUES (?,?,?,?,?)',
        [id, buyer, account.seller_number, account.price, 'pending'],
        function(err) {
          if (err) {
            message.reply('❌ Gagal memproses pembelian.');
            return;
          }

          db.run('UPDATE accounts SET status = "sold" WHERE id = ?', [id]);

          message.reply(`
✅ *BERHASIL MEMBELI!*
━━━━━━━━━━━━━━━━━━━━
🆔 ID: ${account.id}
🎮 Game: ${account.game}
👤 Nama: ${account.name}
💰 Harga: Rp ${account.price.toLocaleString()}
━━━━━━━━━━━━━━━━━━━━
📞 *Hubungi penjual:*
${account.seller_number}
Untuk info pembayaran & pengiriman akun.

📌 Tunggu admin menyetujui transaksi.
          `);

          // Notifikasi ke penjual
          client.sendMessage(`${account.seller_number}@c.us`, 
            `🎉 *AKUN TERJUAL!*
━━━━━━━━━━━━━━━━━━━━
🆔 ID: ${account.id}
🎮 Game: ${account.game}
👤 Nama: ${account.name}
💰 Harga: Rp ${account.price.toLocaleString()}
👤 Pembeli: ${buyer}
━━━━━━━━━━━━━━━━━━━━
📞 Hubungi pembeli untuk proses transaksi.
📌 Status: Menunggu approval admin.
          `);

          // Notifikasi ke admin
          client.sendMessage(`${ADMIN}@c.us`, 
            `🔄 *TRANSAKSI BARU!*
━━━━━━━━━━━━━━━━━━━━
🆔 Transaksi: ${this.lastID}
🆔 Akun: ${id}
🎮 ${account.game} - ${account.name}
💰 Rp ${account.price.toLocaleString()}
👤 Pembeli: ${buyer}
👤 Penjual: ${account.seller_number}
━━━━━━━━━━━━━━━━━━━━
Ketik *!admin-setuju ${this.lastID}* untuk setujui
Ketik *!admin-tolak ${this.lastID}* untuk tolak
          `);
        }
      );
    });
    return;
  }

  // ========== LIHAT TRANSAKSI ==========
  if (body.toLowerCase() === '!transaksi') {
    const user = from.replace('@c.us', '');
    db.all(
      `SELECT t.*, a.name as account_name, a.game 
       FROM transactions t 
       JOIN accounts a ON t.account_id = a.id 
       WHERE t.buyer_number = ? OR t.seller_number = ?
       ORDER BY t.created_at DESC LIMIT 10`,
      [user, user],
      (err, rows) => {
        if (err || rows.length === 0) {
          message.reply('📭 *Belum ada transaksi.*\nMulai jual atau beli akun sekarang!');
          return;
        }

        let list = `*📊 RIWAYAT TRANSAKSI*\n━━━━━━━━━━━━━━━━━━━━\n\n`;
        rows.forEach(row => {
          const statusIcon = row.status === 'pending' ? '⏳' : 
                            row.status === 'approved' ? '✅' : 
                            row.status === 'cancelled' ? '❌' : '❓';
          const statusText = row.status === 'pending' ? 'Menunggu' : 
                            row.status === 'approved' ? 'Disetujui' : 
                            row.status === 'cancelled' ? 'Dibatalkan' : row.status;
          list += `${statusIcon} ID: ${row.id} | ${row.game} - ${row.account_name}\n`;
          list += `   💰 Rp ${row.amount.toLocaleString()} | ${statusText}\n`;
          list += `   📅 ${new Date(row.created_at).toLocaleDateString('id-ID')}\n\n`;
        });
        list += '━━━━━━━━━━━━━━━━━━━━';
        message.reply(list);
      }
    );
    return;
  }

  // ========== SALDO ==========
  if (body.toLowerCase() === '!saldo') {
    const user = from.replace('@c.us', '');
    db.get('SELECT * FROM users WHERE number = ?', [user], (err, row) => {
      const balance = row ? row.balance : 0;
      const reputation = row ? row.reputation : 0;
      message.reply(`
*💰 SALDO ANDA*
━━━━━━━━━━━━━━━━━━━━
💵 Saldo: Rp ${balance.toLocaleString()}
⭐ Reputasi: ${reputation || 0}
👤 User: ${user}
━━━━━━━━━━━━━━━━━━━━
📌 Saldo bertambah setelah admin approve transaksi.
      `);
    });
    return;
  }

  // ========== BATALKAN PESANAN ==========
  if (body.startsWith('!batal ')) {
    const id = parseInt(body.replace('!batal ', ''));
    const user = from.replace('@c.us', '');

    db.get('SELECT * FROM transactions WHERE id = ? AND (buyer_number = ? OR seller_number = ?) AND status = "pending"', 
      [id, user, user], (err, trans) => {
        if (err || !trans) {
          message.reply('❌ Transaksi tidak ditemukan atau sudah diproses.');
          return;
        }

        db.run('UPDATE transactions SET status = "cancelled" WHERE id = ?', [id]);
        db.run('UPDATE accounts SET status = "available" WHERE id = ?', [trans.account_id]);

        message.reply(`✅ *Transaksi ID ${id} dibatalkan.*\nAkun kembali tersedia.`);
      }
    );
    return;
  }

  // ========== MENU ADMIN ==========
  if (isAdmin) {
    // ===== ADMIN: Lihat semua akun =====
    if (body.toLowerCase() === '!admin-list') {
      db.all('SELECT * FROM accounts ORDER BY created_at DESC LIMIT 20', (err, rows) => {
        if (err || rows.length === 0) {
          message.reply('📭 Belum ada akun.');
          return;
        }
        let list = `*📋 SEMUA AKUN (Admin)*\n━━━━━━━━━━━━━━━━━━━━\n\n`;
        rows.forEach(row => {
          const statusIcon = row.status === 'available' ? '✅' : '❌';
          list += `${statusIcon} ID: ${row.id} | ${row.game} - ${row.name}\n`;
          list += `   💰 Rp ${row.price.toLocaleString()} | Status: ${row.status}\n`;
          list += `   👤 Penjual: ${row.seller_number}\n\n`;
        });
        list += '━━━━━━━━━━━━━━━━━━━━\nKetik *!admin-hapus [id]* untuk hapus.';
        message.reply(list);
      });
      return;
    }

    // ===== ADMIN: Lihat semua transaksi pending =====
    if (body.toLowerCase() === '!admin-transaksi') {
      db.all(
        `SELECT t.*, a.name as account_name, a.game 
         FROM transactions t 
         JOIN accounts a ON t.account_id = a.id 
         WHERE t.status = "pending"
         ORDER BY t.created_at ASC`,
        (err, rows) => {
          if (err || rows.length === 0) {
            message.reply('📭 Tidak ada transaksi pending.');
            return;
          }
          let list = `*⏳ TRANSAKSI PENDING*\n━━━━━━━━━━━━━━━━━━━━\n\n`;
          rows.forEach(row => {
            list += `🆔 Transaksi: ${row.id} | Akun: ${row.account_id}\n`;
            list += `   ${row.game} - ${row.account_name}\n`;
            list += `   💰 Rp ${row.amount.toLocaleString()}\n`;
            list += `   👤 Pembeli: ${row.buyer_number}\n`;
            list += `   👤 Penjual: ${row.seller_number}\n\n`;
          });
          list += '━━━━━━━━━━━━━━━━━━━━\nKetik *!admin-setuju [id]* atau *!admin-tolak [id]*';
          message.reply(list);
        }
      );
      return;
    }

    // ===== ADMIN: Hapus akun =====
    if (body.startsWith('!admin-hapus ')) {
      const id = parseInt(body.replace('!admin-hapus ', ''));
      db.run('DELETE FROM accounts WHERE id = ?', [id], function(err) {
        if (err) {
          message.reply('❌ Gagal menghapus.');
          return;
        }
        message.reply(`✅ *Akun ID ${id} dihapus.*`);
      });
      return;
    }

    // ===== ADMIN: Setujui transaksi =====
    if (body.startsWith('!admin-setuju ')) {
      const id = parseInt(body.replace('!admin-setuju ', ''));
      db.get('SELECT * FROM transactions WHERE id = ? AND status = "pending"', [id], (err, trans) => {
        if (err || !trans) {
          message.reply('❌ Transaksi tidak ditemukan atau sudah diproses.');
          return;
        }
        db.run('UPDATE transactions SET status = "approved" WHERE id = ?', [id]);
        db.run('UPDATE users SET balance = balance + ? WHERE number = ?', [trans.amount, trans.seller_number]);
        
        // Notifikasi ke pembeli & penjual
        client.sendMessage(`${trans.buyer_number}@c.us`, 
          `✅ *TRANSAKSI DISETUJUI!*\n━━━━━━━━━━━━━━━━━━━━\n🆔 Transaksi: ${id}\n💰 Rp ${trans.amount.toLocaleString()}\n📌 Akun sudah bisa diambil dari penjual.\n📞 Hubungi penjual: ${trans.seller_number}`
        );
        client.sendMessage(`${trans.seller_number}@c.us`, 
          `✅ *TRANSAKSI DISETUJUI!*\n━━━━━━━━━━━━━━━━━━━━\n🆔 Transaksi: ${id}\n💰 Rp ${trans.amount.toLocaleString()}\n📌 Saldo sudah masuk ke akun Anda.\n📞 Hubungi pembeli: ${trans.buyer_number}`
        );

        message.reply(`✅ *Transaksi ID ${id} disetujui.*\nSaldo penjual bertambah Rp ${trans.amount.toLocaleString()}`);
      });
      return;
    }

    // ===== ADMIN: Tolak transaksi =====
    if (body.startsWith('!admin-tolak ')) {
      const id = parseInt(body.replace('!admin-tolak ', ''));
      db.get('SELECT * FROM transactions WHERE id = ? AND status = "pending"', [id], (err, trans) => {
        if (err || !trans) {
          message.reply('❌ Transaksi tidak ditemukan.');
          return;
        }
        db.run('UPDATE transactions SET status = "cancelled" WHERE id = ?', [id]);
        db.run('UPDATE accounts SET status = "available" WHERE id = ?', [trans.account_id]);
        
        client.sendMessage(`${trans.buyer_number}@c.us`, 
          `❌ *TRANSAKSI DITOLAK*\n🆔 Transaksi: ${id}\nSilakan coba lagi atau hubungi admin.`
        );

        message.reply(`❌ *Transaksi ID ${id} ditolak.*\nAkun kembali tersedia.`);
      });
      return;
    }
  }

  // ========== PESAN TIDAK DIKENAL ==========
  if (!body.startsWith('!')) {
    await message.reply(`
Halo! Saya *${BOT_NAME}* 🤖

Ketik *menu* untuk melihat daftar perintah.

📌 Contoh perintah:
- !beli → lihat akun
- !jual FreeFire|AlokPro|75|Alok|250000 → jual akun

📞 Admin: ${ADMIN}
    `);
  }
});

// ========== START BOT ==========
client.initialize();

console.log(`
🔥 *${BOT_NAME}* siap dijalankan!
━━━━━━━━━━━━━━━━━━━━
👑 Admin: ${ADMIN}
📱 Scan QR Code di terminal ini
💾 Session akan tersimpan otomatis
━━━━━━━━━━━━━━━━━━━━
`);
