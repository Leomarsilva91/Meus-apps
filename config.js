// Endereço do servidor de IA (Cloudflare Worker).
window.IA_URL = 'https://meus-apps-ia.prumo91.workers.dev';

// Banco de dados na nuvem (Firebase). Enquanto estiver null, compartilhar metas,
// Comunidade, bate-papo e pontos funcionam só dentro do Claude.
// Para ligar, troque null pelos dados do app da Web do seu projeto Firebase.
/* Banco principal: todos os apps que ainda não têm banco próprio. */
window.FIREBASE_PRINCIPAL = 'mus-apps';
var FB_PRINCIPAL = {
  apiKey: "AIzaSyCikeuKS7jEfD7i5gHxGGja9_nz1ZZnY0U",
  authDomain: "mus-apps.firebaseapp.com",
  projectId: "mus-apps",
  storageBucket: "mus-apps.firebasestorage.app",
  messagingSenderId: "933347807137",
  appId: "1:933347807137:web:9c7bdba693e9452748c5e0"
};
/* Apps com banco próprio (cada um com a sua cota grátis). O nome é a pasta do app no endereço (prumo91.com.br/arena/ → arena). */
var FB_POR_APP = {
  arena: {
    apiKey: "AIzaSyCdMM7e1iczf77fYkpNTIkyrcRHvYnYIKI",
    authDomain: "arena-prumo91.firebaseapp.com",
    projectId: "arena-prumo91",
    storageBucket: "arena-prumo91.firebasestorage.app",
    messagingSenderId: "45023250575",
    appId: "1:45023250575:web:b8e9f4b90b741bc6ec48fa"
  },
  respiro: {
    apiKey: "AIzaSyCNo2sdSGfaXfNEqnGxSN04Tv6Wm_-J5I4",
    authDomain: "respiro-prumo91.firebaseapp.com",
    projectId: "respiro-prumo91",
    storageBucket: "respiro-prumo91.firebasestorage.app",
    messagingSenderId: "1027013902110",
    appId: "1:1027013902110:web:ee1a46d9db840fc669530f"
  },
  tasko: {
    apiKey: "AIzaSyCcgjDS30j6YQLQnJTU8zO6uPaoVhk-zG8",
    authDomain: "tasko-prumo91.firebaseapp.com",
    projectId: "tasko-prumo91",
    storageBucket: "tasko-prumo91.firebasestorage.app",
    messagingSenderId: "649537855814",
    appId: "1:649537855814:web:05ef6abf5fc59770468547"
  },
  agora: {
    apiKey: "AIzaSyAFoYoU4sMFBshEqlmJ8opHYXy4giqaF5I",
    authDomain: "agora-prumo91.firebaseapp.com",
    projectId: "agora-prumo91",
    storageBucket: "agora-prumo91.firebasestorage.app",
    messagingSenderId: "850340375780",
    appId: "1:850340375780:web:48b36bb99188ea70fb90f1"
  }
};
window.FB_CFG_PRINCIPAL = FB_PRINCIPAL;
(function () {
  var s = location.pathname.split('/').filter(Boolean); if (s.length && s[s.length - 1].indexOf('.') >= 0) s.pop();
  var app = (s.pop() || 'app').toLowerCase().replace(/[^a-z0-9-]/g, '');
  window.FIREBASE_APP = app;
  window.FIREBASE_CONFIG = FB_POR_APP[app] || FB_PRINCIPAL;
  window.FB_PRINCIPAL_CFG = FB_PRINCIPAL; /* usado para ler as ofertas públicas do Achei Barato a partir de outros apps */
})();
