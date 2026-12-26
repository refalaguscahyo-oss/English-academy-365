const INTERVALS = [1, 3, 7, 14];
const allWords = () => Object.entries(EXTRA).flatMap(([id, x]) => x[1].split(';').map(p => {
  const [en, idn] = p.split('=');
  const lesson = LESSONS.find(l => l.id === Number(id));
  const example = lesson.ex.find(e => new RegExp('\\b' + en + '\\b', 'i').test(e[0]));
  return { en, idn, example };
}));

function vocabPage(rows) {
  const cards = rows.find(r => r.date === '_vocab')?.cards || {};
  const words = allWords(), mastered = words.filter(w => cards[w.en]?.box > 0).length;
  const due = words.filter(w => !cards[w.en] || cards[w.en].due <= dayKey()).sort((a, b) => (cards[a.en]?.seen || 0) - (cards[b.en]?.seen || 0));
  const head = `<p><a href="#latihan">Kembali</a></p><h1>Kosakata</h1><p>${mastered} dikuasai, ${words.length - mastered} belum. ${due.length} perlu diulang hari ini.</p>`;
  const w = due[0];
  if (!w) { view.innerHTML = card(head + '<p>Review hari ini selesai.</p>', 'wide'); return; }
  view.innerHTML = card(head + `<h2 lang="en">${w.en}</h2><p><button id="play">Dengarkan</button> <button id="flip">Lihat arti</button></p>
    <div id="back" hidden><p><strong>${w.idn}</strong></p>${w.example ? `<p lang="en">${w.example[0]}<br><span lang="id">${w.example[1]}</span></p>` : ''}<p><button id="yes">Sudah dikuasai</button> <button id="no">Belum</button></p></div><p id="msg" role="status"></p>`, 'wide');
  $('play').onclick = () => speak(w.en);
  $('flip').onclick = () => $('back').hidden = false;
  const rate = async known => {
    $('yes').disabled = $('no').disabled = true;
    const old = cards[w.en] || { box: 0 }, box = known ? Math.min(old.box + 1, 4) : 0;
    try {
      await DB.edit('_vocab', r => (r.cards ||= {})[w.en] = { box, due: known ? shift(dayKey(), INTERVALS[box - 1]) : dayKey(), seen: Date.now() });
      if (!old.seen || dayKey(new Date(old.seen)) !== dayKey()) await DB.edit(dayKey(), r => r.vocab = (r.vocab || 0) + 1);
      render();
    } catch { $('msg').textContent = 'Gagal menyimpan.'; }
  };
  $('yes').onclick = () => rate(true);
  $('no').onclick = () => rate(false);
}
