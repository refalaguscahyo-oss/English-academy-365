const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
const count = v => Number.isFinite(v) && v >= 0 ? v : 0;
const ids = v => Array.isArray(v) ? v.filter(n => Number.isInteger(n) && n > 0 && n <= 365) : [];

// Validasi cadangan: hanya field dan tipe yang dikenal yang dipakai.
function cleanBackup(data) {
  if (data?.app !== 'ea365' || !Array.isArray(data.activity) || !isDate(data.settings?.startDate)) throw new Error('format');
  const activity = data.activity.map(r => {
    if (r?.date === '_vocab') return { date: '_vocab', cards: Object.fromEntries(Object.entries(r.cards || {}).filter(([, c]) => c && isDate(c.due)).map(([k, c]) => [k, { box: Math.min(4, count(c.box)), due: c.due, seen: count(c.seen) }])) };
    if (r?.date === '_quiz') return { date: '_quiz', history: (r.history || []).filter(h => isDate(h?.date) && /^(daily|weekly|vocabulary|grammar|listening|reading|assessment)$/.test(h.type) && /^([AB][12])?$/.test(h.level)).map(h => ({ date: h.date, type: h.type, level: h.level, score: count(h.score), right: count(h.right), total: count(h.total) })) };
    if (!isDate(r?.date)) throw new Error('tanggal');
    const row = { date: r.date };
    ['minutes', 'lessons', 'vocab', 'grammar', 'listening', 'speaking', 'writing', 'quizCorrect', 'quizTotal'].forEach(k => { if (k in r) row[k] = count(r[k]); });
    ['done', 'evals'].forEach(k => { if (k in r) row[k] = ids(r[k]); });
    return row;
  });
  const s = data.settings, settings = { startDate: s.startDate, name: String(s.name || '').slice(0, 30), opened: ids(s.opened), last: ids([s.last])[0], drafts: {} };
  [0, 1, 2].forEach(i => { if (typeof s.drafts?.[i] === 'string') settings.drafts[i] = s.drafts[i]; });
  return { settings, activity };
}

let installEvent;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });

function backupPanel() {
  view.insertAdjacentHTML('beforeend', card(`<h2>Aplikasi dan data</h2><p>Progres tersimpan hanya di browser ini. Ekspor cadangan secara berkala.</p>
    <p><button id="install">Pasang aplikasi</button> <button id="export">Ekspor cadangan</button> <button id="reset">Reset progres</button></p>
    <label>Impor cadangan (.json)<input id="import" type="file" accept=".json,application/json"></label><p id="info" role="status"></p>`, 'wide'));
  const info = text => $('info').textContent = text;
  $('install').onclick = async () => {
    if (!installEvent) return info('Buka menu ⋮ di Chrome, lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama". Abaikan jika sudah terpasang.');
    await installEvent.prompt(); installEvent = null;
  };
  $('export').onclick = async () => {
    try {
      const data = { app: 'ea365', version: 1, settings: Progress.settings(), activity: await DB.all() };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      a.download = `ea365-cadangan-${dayKey()}.json`;
      a.click();
      info('Cadangan dibuat. Cek folder Download.');
    } catch { info('Gagal mengekspor.'); }
  };
  $('import').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = cleanBackup(JSON.parse(await file.text()));
      if (!confirm('Ganti semua progres dengan isi cadangan ini?')) return;
      await DB.replace(data.activity);
      info(Progress.save(data.settings) ? 'Cadangan dipulihkan.' : 'Progres dipulihkan, pengaturan gagal disimpan.');
    } catch { info('File tidak valid atau gagal dibaca. Data lama tidak diubah.'); }
    finally { e.target.value = ''; }
  };
  $('reset').onclick = async () => {
    if (!confirm('Hapus SEMUA progres? Tindakan ini tidak bisa dibatalkan.')) return;
    try { await DB.replace([]); localStorage.removeItem(CONFIG.settingsKey); await render(); }
    catch { info('Gagal mereset.'); }
  };
}

// Menit belajar: dihitung saat halaman belajar terlihat.
setInterval(() => {
  if (document.visibilityState === 'visible' && /^#(pelajaran|latihan\/|kuis\/|evaluasi)/.test(location.hash))
    DB.edit(dayKey(), r => r.minutes = (r.minutes || 0) + 1).catch(() => {});
}, 60000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('service-worker.js').catch(e => console.warn(e));
navigator.storage?.persist?.();
