// 심플 — 가격표 (사람이 확인한 숫자만. 출처마다 다르면 q:true 로 '확인 필요' 표시)
// 미국 달러 · 월 결제 기준 · 세금 별도. 바꿀 때는 asOf 날짜도 같이 바꾼다.
window.PRICES = {
  asOf: '2026-12-25',
  groups: [
    { id: 'claude', name: 'Claude', url: 'https://claude.com/pricing', rows: [
      { plan: 'Pro', price: '월 20달러', usd: [20], memo: '1년치를 한 번에 내면 월 17달러꼴' },
      { plan: 'Max', price: '월 100달러부터', usd: [100], memo: '더 많이 쓰는 단계의 값은 공식 페이지에서 확인', q: true },
    ] },
    { id: 'chatgpt', name: 'ChatGPT', letter: 'G', url: 'https://chatgpt.com/pricing', rows: [
      { plan: 'Go', price: '월 8달러', usd: [8], memo: '미국 기준' },
      { plan: 'Plus', price: '월 20달러', usd: [20] },
      { plan: 'Pro', price: '월 100달러 · 200달러', usd: [100, 200], memo: '단계 구성이 출처마다 달라요', q: true },
    ] },
    { id: 'vega', name: 'Google AI (Gemini · Flow)', url: 'https://gemini.google/subscriptions/', rows: [
      { plan: 'AI Plus', price: '월 7.99달러', usd: [7.99], memo: 'Flow 200 크레딧 · 출처마다 달라요', q: true },
      { plan: 'AI Pro', price: '월 19.99달러', usd: [19.99], memo: 'Flow 월 1,000 크레딧' },
      { plan: 'AI Ultra', price: '월 99.99달러 · 199.99달러', usd: [99.99, 199.99], memo: 'Flow 월 10,000 · 25,000 크레딧' },
    ] },
    { id: 'higgsfield', name: 'Higgsfield', url: 'https://higgsfield.ai/pricing', rows: [
      { plan: 'Starter', price: '월 19달러', usd: [19], memo: '월 270 크레딧 · 안내 글 기준', q: true },
      { plan: 'Plus', price: '월 59달러', usd: [59], memo: '월 1,200 크레딧 · 안내 글 기준', q: true },
      { plan: 'Ultra', price: '월 129달러부터', usd: [129], memo: '월 3,000 크레딧부터 · 안내 글 기준', q: true },
    ] },
  ],
};
