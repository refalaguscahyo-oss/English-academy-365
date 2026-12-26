const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA');
const shift = (key, n) => { const d = new Date(key + 'T12:00'); d.setDate(d.getDate() + n); return dayKey(d); };

const Progress = {
  settings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(CONFIG.settingsKey)) || {}; } catch {}
    if (!s.startDate) { s.startDate = dayKey(); this.save(s); }
    return s;
  },
  save(s) {
    try { localStorage.setItem(CONFIG.settingsKey, JSON.stringify(s)); return true; } catch { return false; }
  },
  summary(rows, start) {
    const sum = k => rows.reduce((t, r) => t + (r[k] || 0), 0);
    const dates = new Set(rows.filter(r => r.minutes || r.lessons || r.quizTotal || r.vocab || r.speaking || r.writing).map(r => r.date));
    let streak = 0, d = dates.has(dayKey()) ? dayKey() : shift(dayKey(), -1);
    while (dates.has(d)) { streak++; d = shift(d, -1); }
    let longest = 0, run = 0, prev;
    [...dates].sort().forEach(x => { run = prev && shift(prev, 1) === x ? run + 1 : 1; longest = Math.max(longest, run); prev = x; });
    const day = Math.min(CONFIG.totalDays, Math.max(1, Math.round((new Date(dayKey()) - new Date(start)) / 864e5) + 1));
    return {
      day, streak, longest, days: dates.size,
      level: day <= 60 ? 'A1' : day <= 120 ? 'A2' : day <= 240 ? 'B1' : 'B2',
      minutes: sum('minutes'), lessons: sum('lessons'), vocab: Object.values(rows.find(r => r.date === '_vocab')?.cards || {}).filter(c => c.box > 0).length, speaking: sum('speaking'),
      accuracy: sum('quizTotal') ? Math.round(100 * sum('quizCorrect') / sum('quizTotal')) + '%' : 'Belum ada',
      today: rows.find(r => r.date === dayKey()) || {},
      week: [-6, -5, -4, -3, -2, -1, 0].map(n => {
        const date = shift(dayKey(), n);
        return { date, minutes: rows.find(r => r.date === date)?.minutes || 0 };
      })
    };
  }
};

// XP dihitung dari data tersimpan, jadi mengulang aktivitas yang sama tidak menambah XP.
function gamify(rows, p) {
  const days = rows.filter(r => !r.date.startsWith('_'));
  const passed = new Set((rows.find(r => r.date === '_quiz')?.history || []).filter(h => h.score >= 70).map(h => h.date + h.type));
  const evals = days.flatMap(r => r.evals || []).length;
  const xp = p.lessons * 50 + evals * 100 + p.vocab * 5 + passed.size * 20
    + days.reduce((t, r) => t + 10 * ['grammar', 'listening', 'speaking', 'writing'].filter(k => r[k]).length, 0);
  const badges = [['Pelajaran pertama', p.lessons, 1], ['Streak 7 hari', p.longest, 7], ['100 kata', p.vocab, 100], ['Grammar pemula', days.filter(r => r.grammar).length, 1], ['Speaking pertama', p.speaking, 1], ['30 pelajaran', p.lessons, 30], ['365 pelajaran', p.lessons, 365]];
  return { xp, userLevel: Math.floor(xp / 200) + 1, badges };
}
