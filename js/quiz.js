const QUIZZES = { daily: 'Kuis harian', weekly: 'Tes mingguan', vocabulary: 'Kosakata', grammar: 'Grammar', listening: 'Listening', reading: 'Reading', assessment: 'Asesmen level' };
const mix = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

function buildQuiz(type, level, rows) {
  const done = doneIds(rows);
  const learned = LESSONS.filter(l => done.has(l.id)), pool = learned.length ? learned : LESSONS.slice(0, 3);
  if (type === 'daily') return mix(pool.flatMap(l => [...l.quiz, ...l.review])).slice(0, 5);
  if (type === 'weekly') {
    const week = Math.max(1, ...learned.map(weekOf));
    return LESSONS.filter(l => weekOf(l) === week).flatMap(l => [...l.quiz, ...l.review]);
  }
  if (type === 'vocabulary') {
    const words = allWords();
    return mix(words).slice(0, 8).map(w => [`Arti "${w.en}"?`, w.idn, `${w.en} = ${w.idn}.`, mix([w.idn, ...mix(words.filter(x => x.idn !== w.idn)).slice(0, 3).map(x => x.idn)])]);
  }
  const g = GRAMMAR[level][1], l = TALKS[level][1], r = READING[level][4].map(q => [`${READING[level][1]} — ${q[0]}`, ...q.slice(1)]);
  return { grammar: g, listening: l, reading: r, assessment: [...g, ...l, ...r] }[type];
}

function quizPage(arg, rows, cefr) {
  const [type, pick] = (arg || '').split('-');
  if (!QUIZZES[type]) {
    const history = rows.find(r => r.date === '_quiz')?.history || [];
    view.innerHTML = card('<h1>Kuis</h1>' + Object.entries(QUIZZES).map(([k, n]) => `<a class="lesson" href="#kuis/${k}">${n}</a>`).join(''), 'wide')
      + card('<h2>Riwayat hasil</h2>' + (history.slice(-15).reverse().map(h => `<p>${h.date}: ${QUIZZES[h.type]} ${h.level || ''}, ${h.score}% (${h.right}/${h.total})</p>`).join('') || '<p>Belum ada kuis yang dikerjakan.</p>'), 'wide');
    return;
  }
  const level = GRAMMAR[pick] ? pick : cefr;
  const byLevel = ['grammar', 'listening', 'reading', 'assessment'].includes(type);
  const qs = mix(buildQuiz(type, level, rows));
  const audio = ['listening', 'assessment'].includes(type);
  view.innerHTML = card(`<p><a href="#kuis">Kembali</a></p><h1>${QUIZZES[type]}${byLevel ? ' ' + level : ''}</h1>`
    + (byLevel ? `<p>${Object.keys(GRAMMAR).map(x => `<a class="btn" href="#kuis/${type}-${x}">${x}</a>`).join(' ')}</p>` : '')
    + (type === 'assessment' ? '<p>Latihan singkat, bukan penentuan level CEFR resmi.</p>' : '')
    + (audio ? '<p><button id="play" type="button">Putar audio listening</button></p>' : '')
    + quizHtml(qs), 'wide');
  if (audio) $('play').onclick = () => speak(linesOf(level).map(x => x[0]).join(' '));
  const form = $('quiz');
  form.onsubmit = async e => {
    e.preventDefault();
    if (qs.some((q, i) => !form.elements['q' + i].value.trim())) return $('result').textContent = 'Jawab semua soal dulu.';
    form.querySelector('button').disabled = true;
    const right = grade(form, qs), score = Math.round(100 * right / qs.length);
    qs.forEach((q, i) => $('f' + i).textContent = (norm(form.elements['q' + i].value) && q[1].split('|').map(norm).includes(norm(form.elements['q' + i].value)) ? 'Benar. ' : `Salah. Kunci: ${q[1].split('|')[0]}. `) + q[2]);
    $('result').textContent = `Skor ${score}% (${right}/${qs.length}).`;
    try {
      await DB.edit('_quiz', r => (r.history ||= []).push({ date: dayKey(), type, level: byLevel ? level : '', score, right, total: qs.length }));
      await DB.edit(dayKey(), r => { r.quizCorrect = (r.quizCorrect || 0) + right; r.quizTotal = (r.quizTotal || 0) + qs.length; });
      $('result').textContent += ' Tersimpan.';
    } catch { $('result').textContent += ' Gagal menyimpan.'; }
  };
}
