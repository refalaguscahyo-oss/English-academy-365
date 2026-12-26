// IndexedDB: satu catatan aktivitas per tanggal. Jangan hapus store saat upgrade.
const DB = {
  open() {
    return this.p ||= new Promise((ok, no) => {
      const r = indexedDB.open(CONFIG.dbName, CONFIG.dbVersion);
      r.onupgradeneeded = () => r.result.createObjectStore('activity', { keyPath: 'date' });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  },
  // Menandai pelajaran selesai sekali saja.
  async complete(id, date, field = 'done') {
    const db = await this.open();
    return new Promise((ok, no) => {
      const t = db.transaction('activity', 'readwrite'), store = t.objectStore('activity');
      let added = false;
      const r = store.getAll();
      r.onsuccess = () => {
        if (r.result.some(x => x[field]?.includes(id))) return;
        const row = r.result.find(x => x.date === date) || { date };
        row[field] = [...(row[field] || []), id];
        if (field === 'done') row.lessons = (row.lessons || 0) + 1;
        store.put(row); added = true;
      };
      t.oncomplete = () => ok(added);
      t.onerror = t.onabort = () => no(t.error);
    });
  },
  // Baca, ubah, simpan satu catatan dalam satu transaksi.
  async edit(date, change) {
    const db = await this.open();
    return new Promise((ok, no) => {
      const t = db.transaction('activity', 'readwrite'), store = t.objectStore('activity');
      const r = store.get(date);
      r.onsuccess = () => { const row = r.result || { date }; change(row); store.put(row); };
      t.oncomplete = () => ok();
      t.onerror = t.onabort = () => no(t.error);
    });
  },
  // Ganti seluruh isi dalam satu transaksi: gagal berarti data lama tetap utuh.
  async replace(rows) {
    const db = await this.open();
    return new Promise((ok, no) => {
      const t = db.transaction('activity', 'readwrite'), store = t.objectStore('activity');
      store.clear();
      rows.forEach(r => store.put(r));
      t.oncomplete = () => ok();
      t.onerror = t.onabort = () => no(t.error);
    });
  },
  async all() {
    const db = await this.open();
    return new Promise((ok, no) => {
      const r = db.transaction('activity').objectStore('activity').getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  }
};
