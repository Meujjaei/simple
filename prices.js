// 심플 — 가격표 (공식 가격 페이지에서 직접 확인한 숫자만. 확인 못 한 칸은 q:true 로 '확인 필요' 표시)
// 월 결제 기준 · 세금 별도. 한국 공식 가격이 있으면 원으로 적고(usd 없음), 달러로만 파는 곳은 usd 를 적어 환율로 바꿔 보여 준다.
// 바꿀 때는 asOf 날짜도 같이 바꾼다.
window.PRICES = {
  asOf: '2026-12-27',
  groups: [
    { id: 'claude', name: 'Claude', url: 'https://claude.com/pricing', rows: [
      { plan: 'Pro', price: '월 20달러', usd: [20], memo: '1년치를 한 번에 내면 월 17달러꼴' },
      { plan: 'Max', price: '월 100달러', usd: [100], memo: 'Pro보다 많이 쓰는 단계' },
      { plan: 'Ultra', price: '월 200달러', usd: [200], memo: '5시간 한도 없음 · 주간 사용량은 Pro의 10배' },
    ] },
    { id: 'chatgpt', name: 'ChatGPT', letter: 'G', url: 'https://chatgpt.com/pricing', rows: [
      { plan: 'Go', price: '월 13,000원', krw: [13000], memo: '한국 공식 가격' },
      { plan: 'Plus', price: '월 29,000원', krw: [29000], memo: '한국 공식 가격' },
      { plan: 'Pro', price: '월 159,000원부터', krw: [159000], memo: '한국 공식 가격 · 더 높은 단계가 있어요' },
    ] },
    { id: 'vega', name: 'Google AI (Gemini · Flow)', url: 'https://gemini.google/subscriptions/', rows: [
      { plan: 'AI Plus', price: '월 7,500원', krw: [7500], memo: '한국 공식 가격 · Flow 크레딧 200개' },
      { plan: 'AI Pro', price: '월 19.99달러', usd: [19.99], memo: 'Flow 크레딧 1,000개 · 한국 가격은 공식 페이지에서 확인', q: true },
      { plan: 'AI Ultra', price: '월 119,000원 · 300,000원', krw: [119000, 300000], times: [5, 20], memo: '한국 공식 가격 · Flow 크레딧 10,000개 · 25,000개' },
    ] },
    { id: 'higgsfield', name: 'Higgsfield', url: 'https://higgsfield.ai/pricing', rows: [
      { plan: 'Starter', price: '월 19달러', usd: [19], memo: '월 270 크레딧 · 1년 결제 기준' },
      { plan: 'Plus', price: '월 59달러', usd: [59], memo: '월 1,200 크레딧 · 1년 결제 기준' },
      { plan: 'Ultra', price: '월 129달러부터', usd: [129], memo: '월 3,000 크레딧부터 · 1년 결제 기준' },
    ] },
  ],
};
