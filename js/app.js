const view = document.getElementById('view');
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const card = (html, cls = '') => `<section class="card ${cls}">${html}</section>`;
const soon = (title, text) => card(`<h1>${title}</h1><p>${text}</p><p><a class="btn" href="#beranda">Kembali ke beranda</a></p>`, 'wide');

function dashboard(s, p) {
  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  // 365 hari belum punya materi penuh: persentase dihitung dari pelajaran selesai.
  const pct = (100 * p.lessons / 365).toFixed(1);
  const year = Array.from({ length: 12 }, (_, i) =>
    `<i style="--f:${Math.max(0, Math.min(100, (p.lessons - i * 365 / 12) / (365 / 12) * 100))}%"></i>`).join('');
  const goals = [['Kosakata', 'vocab', 10, 'kata'], ['Grammar', 'grammar', 1, 'latihan'], ['Listening', 'listening', 1, 'sesi'], ['Speaking', 'speaking', 1, 'sesi']]
    .map(([n, k, max, unit]) => `<label class="goal"><span>${n}<small>${p.today[k] || 0}/${max} ${unit}</small></span><progress max="${max}" value="${p.today[k] || 0}"></progress></label>`).join('');
  const top = Math.max(...p.week.map(w => w.minutes), 30);
  const chart = p.week.map(w => `<div><small>${w.minutes}</small><i style="height:${w.minutes / top * 80}px"></i><small>${new Date(w.date + 'T12:00').toLocaleDateString('id', { weekday: 'short' })}</small></div>`).join('');
  const stats = [['Streak saat ini', p.streak + ' hari'], ['Streak terpanjang', p.longest + ' hari'], ['Hari belajar', p.days], ['Menit belajar', p.minutes], ['Kata dikuasai', p.vocab], ['Pelajaran selesai', p.lessons], ['Akurasi kuis', p.accuracy], ['Sesi speaking', p.speaking]]
    .map(([n, v]) => `<div class="card"><b>${v}</b><small>${n}</small></div>`).join('');
  const next = LESSONS.find(l => l.id === s.last && !p.done.has(l.id)) || LESSONS.find(l => !p.done.has(l.id));
  const links = card('<h2>Kuis dan tutor</h2><p><a class="btn" href="#kuis">Kerjakan kuis</a> <a class="btn" href="#tutor">AI Tutor Companion</a></p>');
  const game = card(`<h2>Level pengguna ${p.userLevel}</h2><p>${p.xp} XP, ${200 - p.xp % 200} XP lagi ke level berikutnya</p><progress max="200" value="${p.xp % 200}"></progress><h2>Lencana</h2>${p.badges.map(([n, v, max]) => `<p>${v >= max ? '🏅' : '🔒'} ${n} <small>${Math.min(v, max)}/${max}</small></p>`).join('')}`);
  return card(`<h1>${hello}${s.name ? ', ' + esc(s.name) : ''}</h1><p>Hari ke-${p.day} dari 365, target level ${p.level}</p><div class="year" aria-hidden="true">${year}</div><p>${pct}% kurikulum selesai</p>`, 'hero wide')
    + card(`<h2>Lanjutkan belajar</h2>` + (next ? `<p>Hari ${next.id}: ${next.title}</p><p><a class="btn" href="#pelajaran/${next.id}">Buka pelajaran</a></p>` : '<p>Semua pelajaran yang tersedia sudah selesai.</p>'))
    + card(`<h2>Target hari ini</h2>${goals}`)
    + game + links
    + `<div class="stats wide">${stats}</div>`
    + card(`<h2>Menit belajar 7 hari terakhir</h2><div class="chart">${chart}</div>`, 'wide');
}

function practicePage(arg, rows) {
  const [cat, level] = (arg || '').split('-');
  const pages = { vocabulary: () => vocabPage(rows), grammar: () => grammarPage(level), listening: () => listeningPage(level), speaking: () => speakingPage(level), reading: () => readingPage(level), writing: () => writingPage(level) };
  if (pages[cat]) return pages[cat]();
  view.innerHTML = card('<h1>Latihan</h1><a class="lesson" href="#kuis">Kuis</a><a class="lesson" href="#tutor">AI Tutor Companion</a>' + Object.keys(pages).map(k => `<a class="lesson" href="#latihan/${k}">${k[0].toUpperCase() + k.slice(1)}</a>`).join(''), 'wide');
}

async function render() {
  window.speechSynthesis?.cancel();
  const [route, arg] = (location.hash.slice(1) || 'beranda').split('/');
  const s = Progress.settings();
  let rows = [], warn = '';
  try { rows = await DB.all(); }
  catch { warn = card('<p>Penyimpanan progres tidak tersedia. Coba buka di Chrome tanpa mode samaran.</p>', 'wide'); }
  const p = Progress.summary(rows, s.startDate);
  p.done = doneIds(rows);
  Object.assign(p, gamify(rows, p));
  if (route === 'belajar') view.innerHTML = warn + curriculumPage(rows);
  else if (route === 'pelajaran') lessonPage(Number(arg), rows, s);
  else if (route === 'evaluasi') evalPage(Number(arg), rows);
  else if (route === 'latihan') practicePage(arg, rows);
  else if (route === 'kuis') quizPage(arg, rows, p.level);
  else if (route === 'tutor') tutorPage(p.level);
  else if (route === 'profil') {
    view.innerHTML = card(`<h1>Profil</h1><p>Mulai belajar: ${s.startDate}</p><form id="f"><label>Nama panggilan<input id="name" maxlength="30" value="${esc(s.name || '')}"></label><button>Simpan nama</button><p id="msg" role="status"></p></form>`, 'wide');
    document.getElementById('f').onsubmit = e => {
      e.preventDefault();
      s.name = document.getElementById('name').value.trim();
      document.getElementById('msg').textContent = Progress.save(s) ? 'Nama tersimpan.' : 'Gagal menyimpan.';
    };
    backupPanel();
  } else view.innerHTML = warn + dashboard(s, p);
  document.querySelectorAll('#nav a').forEach(a =>
    a.hash === '#' + (route === 'pelajaran' || route === 'evaluasi' ? 'belajar' : route === 'kuis' || route === 'tutor' ? 'latihan' : ['belajar', 'latihan', 'profil'].includes(route) ? route : 'beranda')
      ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
render();
