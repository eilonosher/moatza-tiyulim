// Demo data shared by the screenshots, the guide video and the pitch page (offline, ntfy mocked)
const H = require('../tests/offline/helpers');
const GANS = ['גן רימון', 'גן תאנה', 'גן זית', 'גן שקד', 'גן אלון', 'גן ברוש'];
const min = 60000;
function seed(n, gans, now = Date.now()) {
  const ev = (g, o) => n.inject(g.t, { v: 1, k: 'out', staff: 3, eta: null, at: o.start, ...o });
  const by = n => gans.find(g => g.n === n);
  // late: should have been back 25 minutes ago
  ev(by('גן רימון'), { id: 'd1', by: 'רותי', dest: 'פארק הבנים', kids: 18, start: now - 150 * min, r: now - 25 * min });
  ev(by('גן תאנה'), { id: 'd2', by: 'שירה', dest: 'הספרייה', kids: 12, start: now - 40 * min, r: now + 50 * min });
  ev(by('גן תאנה'), { id: 'd3', by: 'מיכל', dest: 'גינת הירק', kids: 9, start: now - 20 * min, r: now + 40 * min });
  ev(by('גן אלון'), { id: 'd4', by: 'נועה', dest: 'חורשת האלונים', kids: 22, start: now - 60 * min, r: now + 30 * min });
  // back with one child fewer
  const z = { id: 'd5', by: 'דנה', dest: 'בית הכנסת', kids: 15, start: now - 200 * min, r: now - 90 * min };
  ev(by('גן זית'), z); n.inject(by('גן זית').t, { v: 1, ...z, k: 'back', back: 14, staff: 3, eta: null, at: now - 95 * min });
  const s = { id: 'd6', by: 'אורית', dest: 'הדואר', kids: 16, start: now - 300 * min, r: now - 220 * min };
  ev(by('גן שקד'), s); n.inject(by('גן שקד').t, { v: 1, ...s, k: 'back', back: 16, staff: 2, eta: null, at: now - 230 * min });
}
module.exports = { H, GANS, seed };
