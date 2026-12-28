// 심플 — 계산 (맥 · 윈도우 · 폰이 같이 쓰는 부분)
// 원칙: 숫자는 지어내지 않는다. 못 읽으면 "언제 기준"을 보여 준다.
(function (root, factory) {
  const m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.Core = m;
})(this, function () {
  const DAY = 86400000;
  const ms = (v) => (v ? new Date(v).getTime() : null);
  const clamp = (x) => Math.min(Math.max(x, 0), 1);

  function remFrac(s) {
    if (s.total == null || s.remaining == null || !(s.total > 0)) return null;
    return clamp(s.remaining / s.total);
  }
  function timeLeftFrac(s, now) {
    const a = ms(s.periodStart), e = ms(s.resetAt);
    if (a == null || e == null || e <= a) return null;
    return clamp((e - now) / (e - a));
  }
  // 양수 = 밀림(시간에 비해 많이 남음), 음수 = 계획보다 빨리 씀
  function behind(s, now) {
    const r = remFrac(s), t = timeLeftFrac(s, now);
    return r == null || t == null ? null : r - t;
  }
  function daysLeft(s, now) {
    const e = ms(s.resetAt);
    if (e == null) return null;
    const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
    const d1 = new Date(e); d1.setHours(0, 0, 0, 0);
    return Math.round((d1 - d0) / DAY);
  }
  function dday(s, now) {
    const d = daysLeft(s, now);
    if (d == null) return null;
    return d > 0 ? 'D-' + d : d === 0 ? 'D-DAY' : '지남';
  }
  function perDay(s, now) {
    const e = ms(s.resetAt);
    if (s.remaining == null || e == null) return null;
    const days = (e - now) / DAY;
    return days > 0 ? s.remaining / Math.max(days, 1) : null;
  }
  // 지금까지 쓴 속도가 이어지면 마감 때 못 쓰고 남을 양(예상). 근거가 부족하면 null — 숫자를 지어내지 않는다.
  // 조건: 전체 · 남은 양 · 기간 시작 · 마감을 모두 알고, 기간의 10%가 지났고, 숫자가 6시간 안에 읽은 것일 때만.
  function leftover(s, now) {
    const a = ms(s.periodStart), e = ms(s.resetAt);
    if (!s.useItUp || s.total == null || s.remaining == null || a == null || e == null || e <= a || now >= e) return null;
    if ((now - a) / (e - a) < 0.1 || isStale(s, now)) return null;
    const used = s.total - s.remaining;
    if (used < 0) return null;
    const left = s.remaining - (used / (now - a)) * (e - now);
    return left > s.total * 0.03 ? left : null;
  }
  // ---------- 기록: 주기가 끝날 때마다 '얼마 남기고 초기화됐는지' 한 줄씩 쌓는다 ----------
  // 방금 읽은 숫자(30분 안)만 쓴다. 초기화 시각이 12시간 넘게 뒤로 옮겨졌으면 앞 주기가 끝난 것으로 본다.
  // rough = 마지막으로 읽은 때가 초기화 6시간보다 더 전(그 사이에 더 썼을 수 있어 '어림').
  function track(state, now) {
    if (!Array.isArray(state.history)) state.history = [];
    for (const s of state.services) {
      const a = ms(s.asOf), e = ms(s.resetAt);
      if (s.remaining == null || e == null || a == null || now - a > 30 * 60000) continue;
      const p0 = ms(s.periodStart);
      const cur = { resetAt: s.resetAt, remaining: s.remaining, total: s.total == null ? null : s.total, asOf: s.asOf,
        plan: s.plan ? s.plan.name : null, times: s.plan && s.plan.times ? s.plan.times : null,
        days: s.periodDays || (p0 != null && e > p0 ? Math.round((e - p0) / DAY) : null) };
      const prev = s.track;
      if (prev && e - ms(prev.resetAt) > 12 * 3600000 && ms(prev.resetAt) <= now) {
        state.history.push({ id: s.id, name: s.name, unit: s.unit, end: prev.resetAt, total: prev.total, left: prev.remaining,
          plan: prev.plan, times: prev.times, days: prev.days, useItUp: !!s.useItUp, rough: ms(prev.resetAt) - ms(prev.asOf) > 6 * 3600000 });
        if (state.history.length > 300) state.history = state.history.slice(-300);
      }
      s.track = cur;
    }
  }
  // 요금제 추천: 끝난 주기 3번의 기록이 모여야 말한다(그 전에는 '모으는 중').
  // 결과: { n, need:3 } 또는 { kind:'down'|'up'|'ok', used:[비율…] }
  function advice(history, id) {
    const h = (history || []).filter((x) => x.id === id && x.total > 0 && !x.rough).slice(-3);
    if (h.length < 3) return { n: h.length, need: 3 };
    const used = h.map((x) => 1 - clamp(x.left / x.total));
    if (used.every((u) => u < 0.4)) return { kind: 'down', used };
    if (used.filter((u) => u >= 0.95).length >= 2) return { kind: 'up', used };
    return { kind: 'ok', used };
  }
  function fmt(s, v) {
    if (s.unit === '%') return Math.round(v) + '%';
    const digits = v < 10 && v !== Math.round(v) ? 1 : 0;
    const t = v.toLocaleString('ko-KR', { maximumFractionDigits: digits });
    return s.unit === '달러' ? t + '달러' : t + ' ' + s.unit;
  }
  function isStale(s, now) {
    const a = ms(s.asOf);
    return a != null && now - a > 6 * 3600000;
  }
  function summary(s, now) {
    if (s.remaining == null) return s.loginURL ? '한 번 로그인하면 자동으로 읽어요' : '아직 숫자가 없어요';
    const parts = [fmt(s, s.remaining) + ' 남음'];
    const b = behind(s, now);
    if (b != null && s.total != null) {
      if (s.useItUp && b > 0.03) {
        parts.push('약 ' + fmt(s, b * s.total) + ' 밀림');
        const p = perDay(s, now);
        if (p != null) parts.push('하루 ' + fmt(s, p) + '씩');
      } else if (!s.useItUp && b > 0.03) parts.push(fmt(s, b * s.total) + ' 더 써도 되는 여유');
      else if (b < -0.03) parts.push('계획보다 ' + fmt(s, -b * s.total) + ' 빨리 쓰는 중');
    }
    return parts.join(' · ');
  }
  function sorted(list) {
    return list.slice().sort((a, b) => {
      const x = ms(a.resetAt), y = ms(b.resetAt);
      if (x != null && y != null) return x === y ? (b.useItUp ? 1 : 0) - (a.useItUp ? 1 : 0) : x - y;
      if (x != null) return -1;
      if (y != null) return 1;
      return 0;
    });
  }
  // 지금 가장 급한 것: 다 써야 하는데 밀린 것 중 마감이 가장 가까운 것
  function urgent(list, now) {
    return sorted(list).find((s) => s.useItUp && (behind(s, now) || 0) > 0.05 && (daysLeft(s, now) ?? -1) >= 0) || null;
  }
  function shortDate(v, now) {
    const d = new Date(v), n = new Date(now);
    const p = (x) => String(x).padStart(2, '0');
    const same = d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
    return same ? p(d.getHours()) + ':' + p(d.getMinutes()) : d.getMonth() + 1 + '/' + d.getDate();
  }
  const kst = (s) => new Date(s + '+09:00').toISOString();
  function seed() {
    const base = { total: null, remaining: null, periodStart: null, resetAt: null, periodDays: null, asOf: null,
      note: null, auto: false, useItUp: true, extra: null, loginURL: null, lines: [], linesTitle: null };
    return [
      { id: 'claude', name: 'Claude', letter: 'C', color: '#D85A30', unit: '%', total: 100, remaining: 77,
        periodStart: kst('2026-12-21T11:00:00'), resetAt: kst('2026-12-28T11:00:00'), periodDays: 7,
        asOf: kst('2026-12-23T19:05:00'), auto: true, useItUp: false, short: { label: '5시간', remaining: 86, resetAt: null },
        loginURL: 'https://claude.ai/login' },
      { id: 'duet', name: '듀엣', letter: 'D', color: '#7F77DD', unit: '달러', total: 500, remaining: 447.84,
        periodStart: kst('2026-12-21T11:00:00'), resetAt: kst('2026-12-28T11:00:00'), periodDays: 7,
        asOf: kst('2026-12-22T18:50:00') },
      { id: 'flow', name: 'Flow', letter: 'F', color: '#378ADD', unit: '크레딧', remaining: 8829,
        resetAt: kst('2027-01-14T18:58:00'), asOf: kst('2026-12-21T12:00:00'),
        loginURL: 'https://labs.google/fx/tools/flow' },
      { id: 'flowmusic', name: 'Flow Music', letter: 'M', color: '#1D9E75', unit: '크레딧', remaining: 30555, loginURL: 'https://www.flowmusic.app/',
        asOf: kst('2026-12-15T12:00:00') },
      { id: 'vega', name: 'Gemini', letter: 'G', color: '#534AB7', unit: '%', note: '로그인 필요',
        auto: true, useItUp: false, loginURL: 'https://gemini.google.com/usage' },
      { id: 'chatgpt', name: 'ChatGPT', letter: 'G', color: '#10A37F', unit: '%', note: '로그인 필요',
        auto: true, useItUp: false, loginURL: 'https://chatgpt.com/' },
      { id: 'higgsfield', name: 'Higgsfield', letter: 'H', color: '#639922', unit: '크레딧', remaining: 0.2, loginURL: 'https://higgsfield.ai/',
        asOf: kst('2026-12-23T19:05:00'), note: '무료' },
    ].map((s) => Object.assign({}, base, s));
  }
  return { remFrac, timeLeftFrac, behind, daysLeft, dday, perDay, leftover, track, advice, fmt, isStale, summary, sorted, urgent, shortDate, seed, DAY };
});
