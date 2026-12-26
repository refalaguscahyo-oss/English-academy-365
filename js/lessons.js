const doneIds = (rows, field = 'done') => new Set(rows.flatMap(r => r[field] || []));
const norm = s => s.toLowerCase().replace(/[.,!?"'’]/g, '').replace(/\s+/g, ' ').trim();
const weekOf = l => Math.ceil(l.id / 7);
const pairs = list => list.map(([en, idn]) => `<p><strong lang="en">${en}</strong><br>${idn}</p>`).join('');
const fields = qs => qs.map((q, i) => `<label>${q[0]}${q[3] ? `<select name="q${i}"><option value="">Pilih jawaban</option>${q[3].map(o => `<option>${o}</option>`).join('')}</select>` : `<input name="q${i}" autocomplete="off" autocapitalize="off">`}</label><p id="f${i}" role="status"></p>`).join('');

// Periksa jawaban; mengembalikan jumlah benar.
function grade(form, qs) {
  return qs.filter(([, answer, why], i) => {
    const value = norm(form.elements['q' + i].value);
    const ok = answer.split('|').map(norm).includes(value);
    document.getElementById('f' + i).textContent = !value ? 'Isi dulu jawabannya.' : ok ? 'Benar. ' + why : 'Belum tepat, coba lagi.';
    return ok;
  }).length;
}

function curriculumPage(rows) {
  const done = doneIds(rows), passed = doneIds(rows, 'evals'), opened = Progress.settings().opened || [];
  const status = id => done.has(id) ? '✓ Selesai' : opened.includes(id) ? 'Sedang dipelajari' : 'Belum dimulai';
  return card(`<h1>Kurikulum</h1><p>${LESSONS.length} pelajaran tersedia, ${done.size} selesai.</p>`, 'wide')
    + MONTHS.map(([title, level, weeks], m) => `<details class="card wide"${m ? '' : ' open'}><summary>Bulan ${m + 1}: ${title} <small>${level}</small></summary><p>Target ${level}: ${LEVELS[level]}</p>${weeks.split('|').map((w, i) => {
      const n = m * 4 + i + 1, list = LESSONS.filter(l => weekOf(l) === n);
      return `<h3>Minggu ${n}: ${w}</h3>` + (list.length && list.length < 7 ? `<small>${list.length} dari 7 hari tersedia</small>` : '') + (list.map(l => `<a class="lesson" href="#pelajaran/${l.id}"><span>Hari ${l.id}: ${l.title}</span><small>${status(l.id)}</small></a>`).join('')
        || '<small>Belum ditulis</small>')
        + (list.length === 7 ? `<a class="lesson" href="#evaluasi/${n}"><span>Evaluasi minggu ${n}</span><small>${passed.has(n) ? '✓ Lulus' : 'Belum lulus'}</small></a>` : '');
    }).join('')}</details>`).join('');
}

function lessonPage(id, rows, s) {
  const l = LESSONS.find(x => x.id === id);
  if (!l) return view.innerHTML = soon('Pelajaran tidak ditemukan', 'Pelajaran ini belum ditulis.');
  s.last = id; s.opened = [...new Set([...(s.opened || []), id])]; Progress.save(s);
  const [def, vocab, apply] = EXTRA[id], qs = [...l.quiz, ...l.review];
  const block = (h, body) => card(`<h2>${h}</h2>${body}`);
  const at = LESSONS.indexOf(l);
  const link = (x, label) => x ? `<a class="btn" href="#pelajaran/${x.id}">${label}</a>` : '';
  view.innerHTML = card(`<p><a href="#belajar">Kembali ke kurikulum</a></p><h1>Hari ${id}: ${l.title}</h1><p>Tujuan: ${l.goal}</p>`, 'wide')
    + block('Definisi', `<p>${def}</p>`) + block('Cara kerjanya', `<p>${l.explain}</p>`)
    + block('Di kehidupan sehari-hari', `<p>${l.use}</p>`)
    + block('Kosakata baru', pairs(vocab.split(';').map(x => x.split('='))))
    + block('Contoh kalimat', pairs(l.ex) + '<p><a href="#latihan/vocabulary">Latih kosakata</a></p>') + block('Kesalahan umum', `<p>${l.mistake}</p>`)
    + card(`<form id="quiz"><h2>Latihan dan evaluasi</h2>${fields(qs)}<h2>Ingat dan terapkan</h2><p>Tutup materi, lalu: ${apply}</p><button>Periksa jawaban</button><p id="result" role="status">${doneIds(rows).has(id) ? 'Pelajaran ini sudah selesai.' : ''}</p></form>`, 'wide')
    + `<p class="wide">${link(LESSONS[at - 1], 'Sebelumnya')} ${link(LESSONS[at + 1], 'Berikutnya')}</p>`;
  submit('quiz', qs, qs.length, () => DB.complete(id, dayKey()), 'Pelajaran selesai dan tersimpan.');
}

function evalPage(n, rows) {
  const list = LESSONS.filter(l => weekOf(l) === n);
  if (list.length < 7) return view.innerHTML = soon('Evaluasi belum tersedia', 'Materi minggu ini belum lengkap.');
  const qs = list.map(l => l.quiz[0]), need = Math.ceil(qs.length * .8);
  view.innerHTML = card(`<p><a href="#belajar">Kembali ke kurikulum</a></p><form id="quiz"><h1>Evaluasi minggu ${n}</h1><p>Lulus jika benar minimal ${need} dari ${qs.length}.</p>${fields(qs)}<button>Periksa jawaban</button><p id="result" role="status">${doneIds(rows, 'evals').has(n) ? 'Sudah lulus.' : ''}</p></form>`, 'wide');
  submit('quiz', qs, need, () => DB.complete(n, dayKey(), 'evals'), 'Lulus, hasil tersimpan.');
}

function submit(formId, qs, need, save, message) {
  const form = document.getElementById(formId);
  form.onsubmit = async e => {
    e.preventDefault();
    const right = grade(form, qs), out = document.getElementById('result');
    out.textContent = `${right} dari ${qs.length} benar.`;
    if (right < need) return;
    try { out.textContent += await save() ? ' ' + message : ' Sudah tersimpan sebelumnya.'; }
    catch { out.textContent += ' Progres gagal disimpan.'; }
  };
}
