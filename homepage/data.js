// 홈페이지 기본 내용 — 관리자 화면에서 저장한 내용이 있으면 그게 먼저 보여요.
window.HP_CONFIG = {
  // 홈페이지 엔진(Apps Script) 주소 — 연결하면 여기에 넣어요
  API_URL: 'https://script.google.com/macros/s/AKfycbx5j5eXvlz1IeoDLQkF5SfNZdpD6EwJeXruNyKgsvCFxm5EeBQ1OpnYXGwYipYadx1J/exec',
  // 구글 로그인용 (직원앱과 같은 값)
  CLIENT_ID: '695680883862-6ce1n21sttad6pi87ee8d10u6chtnccd.apps.googleusercontent.com',
};

window.DEFAULT_DATA = {
  news: [
    { id: 2, date: '2023.05.11', title: '태성실용음악학원 블로그주소 안내입니다', body: '안녕하세요 태성실용음악학원입니다 :)\n\nhttps://blog.naver.com/tsmusic1' },
    { id: 1, date: '2023.02.23', title: '수강료안내문', body: '* 수강료안내\n\n모든과목(드럼,베이스,기타,피아노,보컬,미디,앙상블) 월4회 주1회 50분수업\n\n취미반(50분) - 180,000\n전문반(50분) - 250,000\n입시반(50분) - 320,000\n그룹레슨(60분) - 100,000\n미디그룹레슨(60분) - 150,000' }
  ],
  fees: {
    show: false,
    note: '모든과목(드럼,베이스,기타,피아노,보컬,미디,앙상블) 월4회 주1회 50분수업',
    rows: [
      { name: '취미반 (50분)', price: '180,000원' },
      { name: '전문반 (50분)', price: '250,000원' },
      { name: '입시반 (50분)', price: '320,000원' },
      { name: '그룹레슨 (60분)', price: '100,000원' },
      { name: '미디그룹레슨 (60분)', price: '150,000원' }
    ]
  },
  popup: { show: false, title: '', body: '', img: '', link: '', until: '' },
  facility: [],
  teachers: (window.TEACHERS || []).map(t => Object.assign({}, t, { img: 'img/teachers/' + t.img + '.jpg?v=2' }))
};
