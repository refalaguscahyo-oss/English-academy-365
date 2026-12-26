// Percakapan: [baris "Pembicara: kalimat=terjemahan", soal]
const TALKS = {
  A1: ['Hello, what is your name?=Halo, siapa namamu?;My name is Sari.=Nama saya Sari.', [['What is her name?','sari','Ia berkata: My name is Sari.']]],
  A2: ['Where did you go yesterday?=Kemarin kamu ke mana?;I went to the market with my mother.=Saya ke pasar bersama ibu.', [['Where did the second speaker go?','market|to the market|the market','Terdengar: went to the market.']]],
  B1: ['Have you ever worked part time?=Pernah kerja paruh waktu?;Yes, I have worked in a cafe for a year.=Ya, saya sudah setahun bekerja di kafe.', [['How long has the speaker worked there?','a year|one year|for a year','Terdengar: for a year.']]],
  B2: ['Could we move the meeting to Friday?=Bisakah rapatnya dipindah ke Jumat?;That works, as long as we finish before noon.=Bisa, asalkan selesai sebelum tengah hari.', [['What is the condition?','finish before noon|finishing before noon|to finish before noon|before noon','Frasa as long as menyatakan syarat.']]]
};
function speak(text) {
  if (!window.speechSynthesis) return alert('Browser ini tidak mendukung suara. Gunakan Chrome.');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; u.rate = .9;
  speechSynthesis.speak(u);
}
const linesOf = level => (TALKS[level] || TALKS.A1)[0].split(';').map(x => x.split('='));

function listeningPage(level) {
  const lines = linesOf(level), qs = (TALKS[level] || TALKS.A1)[1];
  view.innerHTML = card(back('Listening') + levelLinks('listening') + `<p>Suara dibuat oleh perangkatmu (text-to-speech).</p><p><button id="play">Putar percakapan</button></p>` + quizHtml(qs) + `<details><summary>Transkrip dan terjemahan</summary>${pairs(lines)}</details>`, 'wide');
  $('play').onclick = () => speak(lines.map(l => l[0]).join(' '));
  quizForm(qs, 'listening');
}
function speakingPage(level) {
  const lines = linesOf(level), target = lines[1][0];
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  view.innerHTML = card(back('Speaking') + levelLinks('speaking') + `<h2 lang="en">${target}</h2><p>${lines[1][1]}</p><p><button id="play">Dengarkan</button> <button id="talk">${Rec ? 'Mulai bicara' : 'Saya sudah membaca keras'}</button></p><p id="result" role="status"></p><p>Pengenalan suara hanya mencocokkan kata, bukan menilai pelafalan. Di Chrome biasanya perlu internet dan izin mikrofon.</p>`, 'wide');
  const count = () => DB.edit(dayKey(), r => r.speaking = (r.speaking || 0) + 1).catch(() => $('result') && ($('result').textContent += ' Gagal menyimpan.'));
  $('play').onclick = () => speak(target);
  $('talk').onclick = () => {
    if (!Rec) { $('talk').disabled = true; $('result').textContent = 'Latihan dicatat.'; return count(); }
    const rec = new Rec(), out = $('result');
    rec.lang = 'en-US';
    out.textContent = 'Mendengarkan...';
    rec.onresult = e => {
      const heard = e.results[0][0].transcript, said = norm(heard).split(' ');
      const missed = norm(target).split(' ').filter(w => !said.includes(w));
      out.textContent = `Terdengar: "${heard}". ${missed.length ? 'Kata yang tidak terbaca: ' + missed.join(', ') : 'Semua kata terbaca.'}`;
      count();
    };
    rec.onerror = e => out.textContent = e.error === 'not-allowed' ? 'Izin mikrofon ditolak.' : 'Suara tidak terbaca, coba lagi.';
    rec.onnomatch = () => out.textContent = 'Suara tidak dikenali, coba lagi.';
    try { rec.start(); } catch { out.textContent = 'Mikrofon tidak bisa dimulai.'; }
  };
}
