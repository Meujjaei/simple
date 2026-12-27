// 심플 — 화면 v3 (맥 · 윈도우 앱과 폰 웹앱이 같이 쓰는 부분)
// 한 화면: 맨 위 한 줄 · 물탱크 타일(물 높이 = 남은 양, 많이 남은 순) · 아래 버튼(사용량 / 가격표 / AI 뉴스)
(function () {
  const C = window.Core;
  const P = window.PRICES || { groups: [] };
  const qs = new URLSearchParams(location.search);
  // 컴퓨터 앱이면 bridge가 있고(스스로 읽음), 폰 웹앱이면 없다(컴퓨터가 읽은 숫자를 보여 줌)
  const bridge = !qs.has('phone') && window.simple ? window.simple : null;
  let openId = qs.get('expand') || null;
  let tab = qs.get('tab') || 'use';
  let first = true;
  let state = { services: [], updatedAt: null, busy: false, device: null, news: null };
  const root = document.getElementById('app');
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => v.toLocaleString('ko-KR', { maximumFractionDigits: v < 10 && v !== Math.round(v) ? 1 : 0 });
  const ico = (s) => `<span class="ico" style="background:${s.color || '#5b5bd6'}2e;color:${s.color || '#5b5bd6'}"><img src="logos/${s.id}.png" alt="" onerror="this.replaceWith(document.createTextNode('${esc(s.letter || s.name[0])}'))"></span>`;
  const asOfText = (s, now) => (s.asOf && C.isStale(s, now) ? C.shortDate(s.asOf, now) + ' 기준' : '');
  // 빨리 써야 하는 것: 다 써야 하는데 시간에 비해 많이 남은 것
  const isHot = (s, now) => !!s.useItUp && (C.behind(s, now) || 0) > 0.05 && (C.daysLeft(s, now) ?? -1) >= 0;

  // 많이 남은 것이 위, 다 쓴 것이 맨 아래
  function order(list) {
    // 대표가 끌어서 정한 순서가 있으면 그 순서가 먼저다
    if (Array.isArray(state.order) && state.order.length) {
      const at = (s) => { const i = state.order.indexOf(s.id); return i < 0 ? 999 : i; };
      return list.map((s, i) => ({ s, i })).sort((x, y) => at(x.s) - at(y.s) || x.i - y.i).map((x) => x.s);
    }
    const rank = (s) => {
      const f = C.remFrac(s);
      if (s.remaining == null) return [2, 0];
      if (f != null ? f <= 0.005 : s.remaining < 1) return [3, 0];
      return f != null ? [0, -f] : [1, 0];
    };
    return list.map((s, i) => ({ s, i, r: rank(s) })).sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || a.i - b.i).map((x) => x.s);
  }

  function tile(s, now) {
    const f = C.remFrac(s), hot = isHot(s, now), d = C.dday(s, now), stale = asOfText(s, now);
    const kind = hot ? 'hot' : f != null ? 'ok' : 'idle';
    let big, cap;
    if (s.remaining == null) { big = `<span class="big login">${s.loginURL ? '로그인' : '–'}</span>`; cap = s.loginURL ? '누르면 자동으로 읽어요' : '아직 숫자가 없어요'; }
    else if (f != null) { big = `<span class="big">${Math.round(f * 100)}<small>%</small></span>`; cap = s.unit === '%' ? '남음' : C.fmt(s, s.remaining) + ' 남음'; }
    else { big = `<span class="big">${num(s.remaining)}</span>`; cap = s.unit + ' 남음'; }
    if (stale) cap += ' · ' + stale;
    const sh = s.short && s.remaining != null ? s.short : null;
    if (sh) {
      big = `<span class="two"><span><small>주간 남음${stale ? ' · ' + stale : ''}</small>${Math.round(s.remaining)}<em>%</em></span><span><small>${esc(sh.label)}</small>${Math.round(sh.remaining)}<em>%</em></span></span>`;
      cap = '';
    }
    const chip = d ? `<span class="chip ${hot ? 'hot' : ''}">${d}</span>` : s.note && s.note.length <= 5 ? `<span class="chip">${esc(s.note)}</span>` : '';
    return `<button class="t glass ${kind}" data-act="open" data-id="${s.id}"${bridge ? ' draggable="true"' : ''}>
      ${f != null ? `<i class="w" style="height:${(f * 100).toFixed(1)}%"></i>` : ''}
      <span class="top">${ico(s)}<b>${esc(s.name)}</b>${chip}</span>${big}${cap ? `<span class="cap">${esc(cap)}</span>` : ''}</button>`;
  }

  // 맨 위 한 줄: 확인되지 않은 숫자로 단정하지 않는다(오래된 숫자면 기준 날짜를 같이 적는다)
  function alertLine(now) {
    const u = C.urgent(state.services, now);
    if (!u) {
      const any = state.services.some((s) => s.remaining != null);
      return `<div class="alert glass"><div>${any ? '오늘은 급한 것이 없어요' : '아직 읽은 숫자가 없어요'}<small>${any ? '사라질 걱정 없이 쓰던 대로 쓰면 돼요' : '타일을 눌러 한 번 로그인해 주세요'}</small></div></div>`;
    }
    const p = C.perDay(u, now), d = C.daysLeft(u, now), stale = asOfText(u, now);
    const lo = C.leftover(u, now);
    const sub = [C.fmt(u, u.remaining) + ' 남음', lo != null ? `이 속도면 약 ${C.fmt(u, lo)} 사라질 듯(예상)` : p != null ? `하루 ${C.fmt(u, p)}씩 쓰면 다 써요` : ''].filter(Boolean).join(' · ');
    return `<button class="alert glass" data-act="open" data-id="${u.id}">${ico(u)}<div>${esc(u.name)} · <em>${d > 0 ? d + '일 안에' : '오늘 안에'} 써야 해요</em><small>${sub}</small></div>${stale ? `<time>${stale}</time>` : ''}</button>`;
  }

  function sheet(s, now) {
    const f = C.remFrac(s), hot = isHot(s, now), d = C.dday(s, now), p = C.perDay(s, now), stale = asOfText(s, now);
    let h = `<div class="dim" data-act="close"><div class="sheet glass" data-act="stay">
      <div class="top">${ico(s)}<b>${esc(s.name)}</b>${d ? `<span class="chip ${hot ? 'hot' : ''}">${d}</span>` : '<span class="chip" style="visibility:hidden"></span>'}<button class="x" data-act="close">✕</button></div>`;
    if (s.remaining != null && s.short) {
      const row = (label, pct, when) => `<div class="lim"><span>${label}</span><i><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></i><b>${Math.round(pct)}%</b><small>${when || ''}</small></div>`;
      const at = (iso) => { if (!iso) return ''; const ms = new Date(iso).getTime() - now; if (ms <= 0) return ''; const hh = Math.floor(ms / 3600000), mm = Math.round((ms % 3600000) / 60000); return hh >= 24 ? C.shortDate(iso) + ' 다시 채워져요' : (hh ? hh + '시간 ' : '') + mm + '분 뒤 다시 채워져요'; };
      h += `<div class="lims"><div class="limh">남은 양</div>${row('주간 한도', s.remaining, at(s.resetAt))}${row(esc(s.short.label) + ' 한도', s.short.remaining, at(s.short.resetAt))}</div>`;
    } else if (s.remaining != null) {
      h += `<div class="big">${s.unit === '%' ? Math.round(s.remaining) + '<small>% 남음</small>' : num(s.remaining) + `<small> ${esc(s.unit)} 남음</small>`}</div>`;
      const bits = [];
      if (f != null && s.unit !== '%') bits.push(`전체 ${C.fmt(s, s.total)} 중 ${Math.round(f * 100)}%`);
      if (hot && p != null) bits.push(`<em>하루 ${C.fmt(s, p)}씩</em> 쓰면 다 써요`);
      const lo = C.leftover(s, now);
      if (lo != null) bits.push(`지금 쓰는 속도면 <em>약 ${C.fmt(s, lo)}</em>이 못 쓰고 사라질 것 같아요(예상)`);
      if (bits.length) h += `<div class="say">${bits.join(' · ')}</div>`;
    }
    const notes = [s.extra, s.note, stale].filter(Boolean);
    if (notes.length) h += `<div class="note">${esc(notes.join(' · '))}</div>`;
    h += `<h3>${esc(s.linesTitle || '무엇에 썼나')}</h3>`;
    if (s.lines && s.lines.length) h += s.lines.map((l) => `<div class="ln"><span>${esc(l.name)}</span><span>${esc(l.value)}</span></div>`).join('');
    else h += '<div class="note">무엇에 썼는지는 아직 읽지 못해요. 자동 읽기가 연결되면 여기에 나와요.</div>';
    if (bridge) {
      // 로그인 버튼은 로그인이 필요할 때만. 이미 잘 읽히면 그 서비스로 가는 바로가기만 보여 준다
      const needLogin = s.remaining == null || s.note === '로그인 필요' || !s.auto; // 손으로 적은 숫자인 서비스도 로그인해 두면 자동 읽기로 바꿀 수 있다
      if (s.loginURL && needLogin) h += `<button class="btn" data-act="login" data-id="${s.id}">${esc(s.name)} 로그인 창 열기</button>`;
      else if (s.loginURL) h += `<button class="btn soft" data-act="link" data-url="${esc(s.loginURL)}">${esc(s.name)} 열기 ↗</button>`;
      if (!s.auto) h += `<div class="edit">남은 양 <input data-f="rem" value="${s.remaining ?? ''}"> 전체 <input data-f="total" value="${s.total ?? ''}"> <button data-act="save" data-id="${s.id}">저장</button></div>`;
    }
    return h + '</div></div>';
  }

  function prices() {
    const fx = state.fx && state.fx.krw > 0 ? state.fx : null;
    const won = (r) => (fx && r.usd && r.usd.length ? '약 ' + r.usd.map((u) => (Math.round(u * fx.krw / 100) * 100).toLocaleString('ko-KR')).join(' · ') + '원' + (/부터/.test(r.price) ? '부터' : '') : '');
    let h = `<div class="hint">월 결제 · 세금 별도 · ${+P.asOf.slice(5, 7)}/${+P.asOf.slice(8, 10)} 공식 가격 페이지 기준. 원으로 적힌 값은 한국 공식 가격이에요. <span style="color:#b45309">확인 필요</span>는 공식 페이지에서 값을 확인하지 못한 칸이에요.${fx ? `<br>달러 값 옆 초록 글자는 환율 <b>1달러 = ${Math.round(fx.krw).toLocaleString('ko-KR')}원</b>(${C.shortDate(fx.asOf, Date.now())} 기준 · <a data-act="link" data-url="https://www.exchangerate-api.com">Rates By Exchange Rate API</a>)으로 바꾼 값이라, 실제 결제 금액은 세금 · 카드 수수료에 따라 달라요.` : ''} 할인 행사 값은 넣지 않았어요.</div>`;
    // 지금 구독 중인 요금제: 컴퓨터의 심플이 각 서비스 화면에서 읽은 것만 표시한다(추측하지 않음)
    const mine = (g, r) => { const s = state.services.find((x) => x.id === g.id); return !!(s && s.plan && s.plan.name === r.plan); };
    const subs = [];
    let sum = 0, approx = false;
    for (const g of P.groups) for (const r of g.rows) {
      if (!mine(g, r)) continue;
      const s = state.services.find((x) => x.id === g.id);
      let i = r.times && s.plan.times ? r.times.indexOf(s.plan.times) : 0;
      if (i < 0) i = 0;
      let w = null, label;
      if (r.krw) { w = r.krw[i]; label = '월 ' + w.toLocaleString('ko-KR') + '원'; }
      else if (r.usd) { label = '월 ' + r.usd[i] + '달러'; if (fx) { w = Math.round(r.usd[i] * fx.krw / 100) * 100; label += ' · 약 ' + w.toLocaleString('ko-KR') + '원'; approx = true; } }
      if (w != null) sum += w;
      subs.push(`<div class="pr"><b>${esc((g.name.split(' (')[0] + ' ' + r.plan).replace('AI AI', 'AI'))}</b><span>${label}</span></div>`);
    }
    if (subs.length) h += `<div class="card glass my"><div class="top"><b>내가 구독 중인 것</b>${sum ? `<span class="tot">한 달 ${approx ? '약 ' : ''}${sum.toLocaleString('ko-KR')}원</span>` : ''}</div>${subs.join('')}<div class="pr"><i>심플이 각 서비스 화면에서 읽은 요금제예요. 세금과 할인은 빠져 있어서 실제 결제 금액과 다를 수 있어요.</i></div></div>`;
    for (const g of P.groups) {
      h += `<div class="card glass"><div class="top">${ico(g)}<b>${esc(g.name)}</b><button class="go" data-act="link" data-url="${esc(g.url)}">공식 가격표 ↗</button></div>`;
      h += g.rows.map((r) => `<div class="pr${mine(g, r) ? ' on' : ''}"><b>${esc(r.plan)}${mine(g, r) ? ' <u class="sub">구독 중</u>' : ''}</b><span>${esc(r.price)}${won(r) ? ` <u class="won">${won(r)}</u>` : ''}${r.q ? ' <span class="q">확인 필요</span>' : ''}</span>${r.memo ? `<i>${esc(r.memo)}</i>` : ''}</div>`).join('');
      h += '</div>';
    }
    return h;
  }

  function ago(v, now) {
    const m = Math.round((now - new Date(v).getTime()) / 60000);
    if (!(m >= 0)) return '';
    return m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전';
  }
  function news(now) {
    const n = state.news;
    if (!n || !n.items || !n.items.length) return `<div class="empty">${state.busy ? '뉴스를 불러오는 중이에요…' : '아직 뉴스를 불러오지 못했어요.<br>위의 ↻ 를 눌러 주세요.'}</div>`;
    const row = (x) => `<button class="news glass" data-act="link" data-url="${esc(x.link)}">${esc(x.title)}<small>${x.official ? '<b class="off">공식</b>' : ''}${esc([x.source, ago(x.date, now)].filter(Boolean).join(' · '))}</small></button>`;
    const part = (kind, title) => { const l = n.items.filter((x) => (x.kind || 'press') === kind); return l.length ? `<div class="sec">${title}</div>` + l.map(row).join('') : ''; };
    return `<div class="hint">${C.shortDate(n.at, now)} 기준 · 공식 발표를 먼저 보여 줘요 · 주가 · 광고성 기사는 뺐어요 · 누르면 원문이 열려요</div>`
      + part('mine', '내가 쓰는 서비스 소식') + part('official', '빅테크 공식 발표') + part('press', '그 밖의 소식');
  }

  function render() {
    const now = Date.now();
    let when;
    if (state.busy) when = '읽는 중…';
    else if (!state.updatedAt) when = '';
    else if (bridge) when = C.shortDate(state.updatedAt, now) + ' 확인';
    else when = `${C.shortDate(state.updatedAt, now)} 기준${state.device ? ' · ' + esc(state.device) + '에서 읽음' : ''}`;
    let html = `<div class="head"><h1>심플</h1><div class="sync">${when}<button class="glass" data-act="${bridge ? 'refresh' : 'reload'}" title="새로 읽기">↻</button></div></div>`;
    if (tab === 'use' && state.unlinked && !state.services.length) html += `<div class="view"><div class="hint" style="padding:40px 12px;text-align:center;font-size:14px">아직 연결되지 않았어요.<br>컴퓨터의 심플이 알려 준 연결 주소로 한 번 열어 주세요.</div></div>`;
    else if (tab === 'use') html += alertLine(now) + `<div class="view ${first ? 'first' : ''}"><div class="grid">${order(state.services).map((s) => tile(s, now)).join('')}</div></div>`;
    else if (tab === 'price') html += `<div class="view">${prices()}</div>`;
    else html += `<div class="view">${news(now)}</div>`;
    const tb = (id, label) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${label}</button>`;
    html += `<div class="tabs glass">${tb('use', '사용량')}${tb('price', '가격표')}${tb('news', 'AI 뉴스')}</div>`;
    const s = openId && state.services.find((x) => x.id === openId);
    if (s) html += sheet(s, now);
    const view = root.querySelector('.view'), top = view ? view.scrollTop : 0;
    root.innerHTML = html;
    const v2 = root.querySelector('.view');
    if (v2 && top) v2.scrollTop = top;
    if (state.services.length) first = false;
  }

  // 타일을 끌어서 순서 바꾸기(컴퓨터 앱에서만)
  let dragId = null;
  const tileOf = (e) => e.target.closest && e.target.closest('.grid .t');
  root.addEventListener('dragstart', (e) => {
    const t = tileOf(e);
    if (!t) return;
    dragId = t.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId);
    setTimeout(() => t.classList.add('drag'), 0);
  });
  root.addEventListener('dragover', (e) => {
    const t = tileOf(e);
    if (!dragId || !t) return;
    e.preventDefault();
    root.querySelectorAll('.t.over').forEach((x) => x !== t && x.classList.remove('over'));
    if (t.dataset.id !== dragId) t.classList.add('over');
  });
  root.addEventListener('drop', (e) => {
    const t = tileOf(e);
    if (!dragId || !t) return;
    e.preventDefault();
    const ids = order(state.services).map((s) => s.id), from = ids.indexOf(dragId), to = ids.indexOf(t.dataset.id);
    if (from >= 0 && to >= 0 && from !== to) {
      ids.splice(to, 0, ids.splice(from, 1)[0]);
      state.order = ids;
      if (bridge && bridge.order) bridge.order(ids);
    }
    dragId = null; render();
  });
  root.addEventListener('dragend', () => { dragId = null; root.querySelectorAll('.t.drag,.t.over').forEach((x) => x.classList.remove('drag', 'over')); });

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const id = el.dataset.id, act = el.dataset.act;
    if (act === 'stay') return;
    if (act === 'open') { openId = id; render(); }
    else if (act === 'close') { openId = null; render(); }
    else if (act === 'tab') { tab = id; const v = root.querySelector('.view'); if (v) v.scrollTop = 0; render(); }
    else if (act === 'link') { if (bridge && bridge.open) bridge.open(el.dataset.url); else window.open(el.dataset.url, '_blank', 'noopener'); }
    else if (act === 'refresh') bridge.refresh();
    else if (act === 'login') bridge.login(id);
    else if (act === 'reload') load();
    else if (act === 'save') {
      const box = el.closest('.edit');
      const n = (f) => { const v = parseFloat(box.querySelector(`[data-f=${f}]`).value.replace(/,/g, '')); return isNaN(v) ? null : v; };
      bridge.set(id, n('rem'), n('total'));
    }
  });

  async function load() {
    if (bridge) { state = await bridge.get(); render(); return; }
    // 폰 웹앱: 컴퓨터가 올려 둔 숫자를 읽는다(저장소 연결 전에는 예시 숫자)
    // 연결 열쇠(?k=…)는 처음 한 번 주소로 받고, 그 뒤에는 폰에 기억해 둔다
    let key = qs.get('k');
    try { if (key) localStorage.setItem('simple.k', key); else key = localStorage.getItem('simple.k'); } catch (_) {}
    if (key && !/^[0-9a-f]{20,40}$/.test(key)) key = null;
    try {
      if (key) {
        const r = await fetch('https://api.github.com/gists/' + key, { cache: 'no-store' });
        if (!r.ok) throw 0;
        state = JSON.parse((await r.json()).files['data.json'].content);
        try { localStorage.setItem('simple.last', JSON.stringify(state)); } catch (_) {}
      } else {
        const r = await fetch('data.json', { cache: 'no-store' });
        if (!r.ok) throw 0;
        state = await r.json();
      }
    } catch (_) {
      // 못 읽었으면 마지막으로 본 숫자를(기준 시각 그대로), 그것도 없으면 연결 안내를 보여 준다
      let last = null;
      try { last = JSON.parse(localStorage.getItem('simple.last')); } catch (_) {}
      state = last || { services: qs.has('seed') ? C.seed() : [], updatedAt: null, busy: false, device: null, news: null, unlinked: true };
    }
    render();
  }
  const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
  if (bridge) bridge.onState((s) => { state = s; if (!typing() && !dragId) render(); });
  setInterval(() => { if (!typing()) render(); }, 60000);
  if (!bridge) document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  load();
})();
