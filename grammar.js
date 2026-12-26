// Soal: [pertanyaan, jawaban, alasan, pilihan (opsional)]
const GRAMMAR = {
  A1: ['To be: I am; he/she/it is; you/we/they are.', [['She ___ a nurse.','is','She memakai is.',['am','is','are']],['Lengkapi: They ___ students.','are','Jamak memakai are.'],['Susun: am / here / I','i am here','Urutan: subjek, to be, keterangan.']]],
  A2: ['Simple past untuk kejadian selesai: kata kerja bentuk kedua.', [['I ___ to campus yesterday.','went','Bentuk lampau go adalah went.',['go','went','going']],['Lengkapi: She ___ (watch) TV last night.','watched','Kata kerja beraturan ditambah -ed.'],['Susun: did / you / what / do','what did you do','Kata tanya, did, subjek, kata kerja.']]],
  B1: ['Present perfect: have/has + kata kerja bentuk ketiga, untuk pengalaman.', [['He ___ finished the report.','has','He memakai has.',['have','has','had been']],['Lengkapi: I have never ___ (see) snow.','seen','Bentuk ketiga see adalah seen.'],['Susun: you / have / been / to Bali','have you been to bali','Pertanyaan diawali have.']]],
  B2: ['Conditional tipe 2 untuk pengandaian: if + past, would + verb.', [['If I ___ more time, I would read more.','had','Klausa if memakai past.',['have','had','will have']],['Lengkapi: If she were here, she ___ help us.','would','Hasil pengandaian memakai would.'],['Susun: I / were / you / if / would wait','if i were you i would wait','Urutan: klausa if, lalu hasil.']]]
};
// Bacaan: [judul, teks, terjemahan, kosakata, soal]
const READING = {
  A1: ['My morning','My name is Dina. I am a student. I get up at six and drink tea.','Nama saya Dina. Saya mahasiswa. Saya bangun pukul enam dan minum teh.','get up = bangun; drink = minum',[['What time does Dina get up?','six|at six|6','Teks: at six.']]],
  A2: ['A trip','Last week I visited my uncle. We went by bus and the trip took three hours.','Minggu lalu saya mengunjungi paman. Kami naik bus dan perjalanannya tiga jam.','visit = mengunjungi; take = memakan waktu',[['How did they go?','by bus|bus','Teks: went by bus.']]],
  B1: ['Study habits','Rafi has tried many study methods. He now studies for short periods because he remembers more that way.','Rafi sudah mencoba banyak cara belajar. Kini ia belajar sebentar-sebentar karena lebih banyak yang diingat.','method = cara; period = rentang waktu',[['Why does Rafi study in short periods?','because he remembers more|he remembers more|to remember more','Alasannya setelah because.']]],
  B2: ['Remote work','Remote work saves commuting time. However, some employees find it harder to separate work from personal life.','Kerja jarak jauh menghemat waktu perjalanan. Namun sebagian karyawan lebih sulit memisahkan kerja dan kehidupan pribadi.','commute = pergi-pulang kerja; separate = memisahkan',[['What is the drawback of remote work?','separating work and life','Kalimat setelah However.',['saving commuting time','separating work and life']]]]
};
const WRITING = [
  ['Susun kalimat tentang dirimu (3 kalimat).','I am a student. I live in Indonesia. I like music.'],
  ['Tulis paragraf tentang kegiatan kemarin.','Yesterday I woke up early. I went to class and met my friends. In the evening, I studied English.'],
  ['Tulis percakapan perkenalan dua orang.','A: Hi, I am Dina. B: Hello, Dina. I am Rafi. A: Nice to meet you. B: Nice to meet you too.']
];
const levelLinks = cat => `<p>${Object.keys(GRAMMAR).map(l => `<a class="btn" href="#latihan/${cat}-${l}">${l}</a>`).join(' ')}</p>`;
const back = title => `<p><a href="#latihan">Kembali</a></p><h1>${title}</h1>`;

// Form bersoal; nilai dicatat sekali per kunjungan, setelah semua terisi.
function quizForm(qs, field) {
  let logged = false;
  $('quiz').onsubmit = async e => {
    e.preventDefault();
    const right = grade($('quiz'), qs);
    $('result').textContent = `Nilai: ${Math.round(100 * right / qs.length)}% (${right}/${qs.length}).`;
    if (logged || qs.some((q, i) => !$('quiz').elements['q' + i].value.trim())) return;
    logged = true;
    try {
      await DB.edit(dayKey(), r => {
        r.quizCorrect = (r.quizCorrect || 0) + right; r.quizTotal = (r.quizTotal || 0) + qs.length;
        if (field) r[field] = (r[field] || 0) + 1;
      });
      $('result').textContent += ' Tersimpan.';
    } catch { $('result').textContent += ' Gagal menyimpan.'; }
  };
}
const quizHtml = qs => `<form id="quiz">${fields(qs)}<button>Periksa jawaban</button><p id="result" role="status"></p></form>`;

function grammarPage(level) {
  const [rule, qs] = GRAMMAR[level] || GRAMMAR.A1;
  view.innerHTML = card(back('Grammar ' + (GRAMMAR[level] ? level : 'A1')) + levelLinks('grammar') + `<p>${rule}</p>` + quizHtml(qs), 'wide');
  quizForm(qs, 'grammar');
}
function readingPage(level) {
  const [title, text, idn, vocab, qs] = READING[level] || READING.A1;
  view.innerHTML = card(back('Reading') + levelLinks('reading') + `<h2>${title}</h2><p lang="en">${text}</p><details><summary>Terjemahan</summary><p>${idn}</p></details><p>Kosakata: ${vocab}</p>` + quizHtml(qs), 'wide');
  quizForm(qs);
}
function writingPage(n) {
  const i = WRITING[n] ? Number(n) : 0, [task, sample] = WRITING[i], s = Progress.settings();
  view.innerHTML = card(back('Writing') + `<p>${WRITING.map((w, k) => `<a class="btn" href="#latihan/writing-${k}">${['Kalimat', 'Paragraf', 'Percakapan'][k]}</a>`).join(' ')}</p><p>${task}</p><textarea id="text" rows="6" lang="en">${esc(s.drafts?.[i] || '')}</textarea>
    ${['Huruf awal kalimat kapital', 'Ada tanda baca di akhir', 'Setiap kalimat punya subjek dan kata kerja', 'Tense sudah konsisten'].map(c => `<label class="check"><input type="checkbox"> ${c}</label>`).join('')}
    <button id="save">Simpan dan lihat contoh</button><p id="result" role="status"></p><p id="sample" hidden lang="en">Contoh: ${sample}</p><p>Tulisan dinilai sendiri lewat checklist, tidak otomatis.</p>`, 'wide');
  let logged = false;
  $('save').onclick = async () => {
    const value = $('text').value.trim();
    if (value.split(/\s+/).length < 5) return $('result').textContent = 'Tulis minimal 5 kata dulu.';
    (s.drafts ||= {})[i] = value;
    $('result').textContent = Progress.save(s) ? 'Tersimpan.' : 'Gagal menyimpan.';
    $('sample').hidden = false;
    if (!logged) { logged = true; try { await DB.edit(dayKey(), r => r.writing = (r.writing || 0) + 1); } catch {} }
  };
}
