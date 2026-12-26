const TOPICS = ['Perkenalan diri', 'Kehidupan kampus', 'Makanan', 'Belanja', 'Perjalanan', 'Wawancara kerja'];
const TASKS = {
  'Daily conversation': 'Ajak saya bercakap. Kirim satu kalimat tiap giliran, lalu tunggu jawaban saya.',
  'Latihan grammar': 'Beri 5 soal grammar satu per satu. Jelaskan setelah saya menjawab, jangan beri kunci lebih dulu.',
  'Latihan vocabulary': 'Ajarkan 10 kata dengan arti dan contoh, lalu kuis saya.',
  'Latihan speaking': 'Beri kalimat pendek untuk saya ucapkan dengan fitur suara atau saya ketik, lalu bimbing percakapannya.',
  'Koreksi writing': 'Koreksi tulisan saya di bawah ini. Tunjukkan kesalahan, alasannya, dan versi yang benar.\n\nTulisan saya:\n'
};

function tutorPage(level) {
  const options = list => list.map(x => `<option>${x}</option>`).join('');
  view.innerHTML = card(`<p><a href="#latihan">Kembali</a></p><h1>AI Tutor Companion</h1><p>AI tidak berjalan di dalam aplikasi ini. Salin prompt, buka Claude.ai, lalu tempel dan kirim sendiri.</p>
    <label>Jenis latihan<select id="task">${options(Object.keys(TASKS))}</select></label><label>Topik<select id="topic">${options(TOPICS)}</select></label>
    <label>Prompt<textarea id="prompt" rows="9"></textarea></label><p><button id="copy">Salin prompt</button> <a class="btn" href="https://claude.ai" target="_blank" rel="noopener">Buka Claude.ai</a></p><p id="result" role="status"></p>`, 'wide');
  const build = () => $('prompt').value = `Jadilah tutor bahasa Inggris saya. Level saya CEFR ${level}. Topik: ${$('topic').value}. Gunakan bahasa Inggris sesuai level, penjelasan dalam bahasa Indonesia. ${TASKS[$('task').value]}`;
  $('task').onchange = $('topic').onchange = build;
  build();
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('prompt').value); $('result').textContent = 'Prompt tersalin.'; }
    catch { $('prompt').select(); $('result').textContent = document.execCommand('copy') ? 'Prompt tersalin.' : 'Salin manual teks yang tersorot.'; }
  };
}
