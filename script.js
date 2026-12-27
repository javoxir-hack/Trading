/* =========================================================
   TULPOR — Trading sayti
   Bo'limlar:
   1. Yordamchi funksiyalar
   2. Yuklanish ekrani
   3. Bozor ma'lumotlari
   4. Jadval va narxlar lentasi
   5. Interfeysni yangilash
   6. Grafik
   7. Jonli yangilanish
   8. Kalkulyator
   9. Sayt effektlari
   ========================================================= */


/* ---------- 1. Yordamchi funksiyalar ---------- */
const $ = (selector) => document.querySelector(selector);

// Sonni chiroyli ko'rinishga keltiradi: 65000 -> 65,000.00
const fmt = (value, decimals) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

// Aktivning foizdagi o'zgarishi
const change = (asset) => (asset.price / asset.open - 1) * 100;


/* ---------- 2. Yuklanish ekrani ---------- */
let progress = 0;
const barFill = $('#barfill');
const percent = $('#pct');

const loadTimer = setInterval(() => {
  progress = Math.min(100, progress + Math.random() * 14 + 4);
  barFill.style.width = progress + '%';
  percent.textContent = Math.floor(progress) + '%';

  if (progress >= 100) {
    clearInterval(loadTimer);
    setTimeout(() => {
      $('#loader').classList.add('off');
      $('.hero').classList.replace('hero-wait', 'hero-go');
      startCounters();
    }, 350);
  }
}, 160);


/* ---------- 3. Bozor ma'lumotlari ---------- */
// name: nomi, sym: belgisi, price: narx, vol: o'zgaruvchanlik (%),
// dec: verguldan keyingi raqamlar soni
const assets = [
  { name: 'Bitcoin',       sym: 'BTC',  price: 65000,  vol: 2.1,  dec: 0 },
  { name: 'Ethereum',      sym: 'ETH',  price: 3400,   vol: 1.8,  dec: 2 },
  { name: 'Solana',        sym: 'SOL',  price: 155,    vol: 1.2,  dec: 2 },
  { name: 'Oltin',         sym: 'XAU',  price: 2380,   vol: 0.15, dec: 2 },
  { name: 'Evro / Dollar', sym: 'EUR',  price: 1.0850, vol: 0.03, dec: 4 },
  { name: 'Tesla',         sym: 'TSLA', price: 245,    vol: 0.8,  dec: 2 },
];

// Har bir aktiv uchun 260 ta boshlang'ich narx tarixini yaratamiz
assets.forEach((asset) => {
  asset.history = [];
  let x = asset.price;

  for (let i = 0; i < 260; i++) {
    x *= 1 + (Math.random() - 0.5) * asset.vol / 100;
    asset.history.push(x);
  }

  asset.price = asset.history[259];
  asset.open = asset.history[0];
});

let current = 0;   // tanlangan aktiv indeksi
let points = 80;   // grafikda ko'rsatiladigan nuqtalar soni


/* ---------- 4. Jadval va narxlar lentasi ---------- */
function buildTable() {
  $('#mk').innerHTML = assets
    .map((a, i) => `
      <tr data-i="${i}" id="r${i}">
        <td>
          <div class="sym">
            <i>${a.sym[0]}</i>
            <div>${a.name}<br><small style="color:var(--mute);font-weight:400">${a.sym}</small></div>
          </div>
        </td>
        <td class="pr"></td>
        <td class="cg"></td>
        <td>${Math.floor(Math.random() * 900 + 100)} M</td>
      </tr>`)
    .join('');

  // Qatorni bosganda grafik shu aktivga o'tadi
  document.querySelectorAll('#mk tr').forEach((row) => {
    row.onclick = () => {
      current = +row.dataset.i;
      updateUI();
    };
  });

  // Lenta ikki marta takrorlanadi — to'xtovsiz aylanishi uchun
  const tickerItems = assets.map((a, i) => `<span data-t="${i}"></span>`).join('');
  $('#tk').innerHTML = tickerItems + tickerItems;
}


/* ---------- 5. Interfeysni yangilash ---------- */
function updateUI() {
  // Jadval
  assets.forEach((a, i) => {
    const row = $('#r' + i);
    const pct = change(a);

    row.querySelector('.pr').textContent = '$' + fmt(a.price, a.dec);

    const cell = row.querySelector('.cg');
    cell.textContent = (pct >= 0 ? '▲ +' : '▼ ') + pct.toFixed(2) + '%';
    cell.className = 'cg ' + (pct >= 0 ? 'up' : 'dn');

    row.classList.toggle('sel', i === current);
  });

  // Narxlar lentasi
  document.querySelectorAll('[data-t]').forEach((el) => {
    const a = assets[el.dataset.t];
    const pct = change(a);
    el.innerHTML =
      `${a.sym} $${fmt(a.price, a.dec)} ` +
      `<b class="${pct >= 0 ? 'up' : 'dn'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct).toFixed(2)}%</b>`;
  });

  // Hero kartasi
  const a = assets[current];
  const pct = change(a);
  $('#hName').textContent = a.name + ' · ' + a.sym;
  $('#hPrice').textContent = '$' + fmt(a.price, a.dec);

  const badge = $('#hChg');
  badge.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
  badge.className = 'chg ' + (pct >= 0 ? 'up' : 'dn');

  drawChart();
}


/* ---------- 6. Grafik ---------- */
const canvas = $('#chart');
const ctx = canvas.getContext('2d');

function drawChart() {
  const dpr = devicePixelRatio || 1;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;

  // Aniq (retina) ko'rinish uchun o'lchamni sozlaymiz
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const data = assets[current].history.slice(-points);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = (max - min) || 1;
  const pad = 14;

  const X = (i) => (i / (data.length - 1)) * W;
  const Y = (v) => H - pad - ((v - min) / range) * (H - pad * 2);

  const isUp = data[data.length - 1] >= data[0];
  const color = isUp ? '#2ee6a6' : '#ff5c7a';

  // Gorizontal setka chiziqlari
  ctx.strokeStyle = 'rgba(154,166,214,.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const y = (H / 5) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Narx chizig'i
  ctx.beginPath();
  data.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Chiziq ostidagi gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, color + '55');
  gradient.addColorStop(1, color + '00');
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Oxirgi narx nuqtasi
  const lastX = W - 6;
  const lastY = Y(data[data.length - 1]);

  ctx.beginPath();
  ctx.arc(lastX, lastY, 9, 0, 7);
  ctx.fillStyle = color + '33';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(lastX, lastY, 4, 0, 7);
  ctx.fillStyle = color;
  ctx.fill();
}

// Vaqt oralig'i tugmalari (1S, 1K, 1H, 1O)
$('#tf').onclick = (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  points = +btn.dataset.n;
  document.querySelectorAll('#tf button').forEach((b) => {
    b.classList.toggle('on', b === btn);
  });
  drawChart();
};

addEventListener('resize', drawChart);


/* ---------- 7. Jonli yangilanish ---------- */
function tick() {
  // Yangi narxlarni hisoblaymiz
  assets.forEach((a) => {
    a.price *= 1 + (Math.random() - 0.495) * a.vol / 100 * 0.6;
    a.history.push(a.price);
    if (a.history.length > 300) a.history.shift();
    a.open = a.history[0];
  });

  updateUI();

  // Qatorlarni yashil yoki qizil rangda yondiramiz
  assets.forEach((a, i) => {
    const prev = a.history[a.history.length - 2];
    const row = $('#r' + i);
    row.classList.remove('fl-up', 'fl-dn');
    void row.offsetWidth; // animatsiyani qayta ishga tushirish uchun
    row.classList.add(a.price >= prev ? 'fl-up' : 'fl-dn');
  });

  // Hero narxi qisqa vaqtga rangga kiradi
  const a = assets[current];
  const heroPrice = $('#hPrice');
  heroPrice.style.color =
    a.price >= a.history[a.history.length - 2] ? 'var(--up)' : 'var(--dn)';
  setTimeout(() => (heroPrice.style.color = ''), 300);
}

buildTable();
updateUI();
setInterval(tick, 1000); // har soniyada yangilanadi


/* ---------- 8. Kalkulyator ---------- */
let side = 1; // 1 = Long (o'sishga), -1 = Short (tushishga)

const num = (selector) => +$(selector).value || 0;
const money = (v) => (v < 0 ? '-' : '') + '$' + fmt(Math.abs(v), 2);

function calculate() {
  const invest = num('#inv');
  const entry = num('#en');
  const exit = num('#ex');
  const leverage = num('#lv');
  const feeRate = num('#fee') / 100;

  $('#lvv').textContent = leverage + 'x';

  const position = invest * leverage;                            // pozitsiya hajmi
  const move = entry ? ((exit - entry) / entry) * side : 0;      // narx o'zgarishi
  const gross = position * move;                                 // sof foyda/zarar
  const fee = position * feeRate * 2;                            // kirish + chiqish komissiyasi
  const net = gross - fee;                                       // yakuniy natija

  const pnl = $('#pnl');
  pnl.textContent = (net > 0 ? '+' : '') + money(net);
  pnl.className = 'pnl ' + (net >= 0 ? 'up' : 'dn');

  $('#roi').textContent = (invest ? (net / invest) * 100 : 0).toFixed(2) + '%';
  $('#pos').textContent = money(position);
  $('#fe').textContent = money(fee);
  $('#liq').textContent =
    entry && leverage ? '$' + fmt(entry * (1 - side / leverage), 2) : '—';
  $('#tot').textContent = money(Math.max(0, invest + net));
}

document.querySelectorAll('.pane input').forEach((input) => {
  input.oninput = calculate;
});

$('#bL').onclick = () => {
  side = 1;
  $('#bL').className = 'on l';
  $('#bS').className = 's';
  calculate();
};

$('#bS').onclick = () => {
  side = -1;
  $('#bS').className = 'on s';
  $('#bL').className = '';
  calculate();
};

calculate();


/* ---------- 9. Sayt effektlari ---------- */

// Menyu: scroll qilganda fon paydo bo'ladi
const nav = $('#nav');
addEventListener('scroll', () => nav.classList.toggle('sc', scrollY > 30));

// Telefon menyusi
$('#burger').onclick = () => $('#links').classList.toggle('open');
$('#links').onclick = (e) => {
  if (e.target.tagName === 'A') $('#links').classList.remove('open');
};

// Bo'limlar ko'ringanda silliq paydo bo'ladi
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll('.rv').forEach((el) => observer.observe(el));

// Statistika raqamlari 0 dan o'sib chiqadi
function startCounters() {
  document.querySelectorAll('[data-c]').forEach((el) => {
    const target = +el.dataset.c;
    const start = performance.now();

    (function step(now) {
      const k = Math.min(1, (now - start) / 1800);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent =
        Math.floor(target * eased).toLocaleString('en-US') + (target === 24 ? '/7' : '+');
      if (k < 1) requestAnimationFrame(step);
    })(start);
  });
}


/* ---------- 10. Ro'yxatdan o'tish ---------- */
const START_BALANCE = 10000; // boshlang'ich virtual balans
const PAYOUT = 1.85;         // yutganda tikishning 1.85 baravari qaytadi (85% foyda)

const modal = $('#modal');
let user = null;
let balance = START_BALANCE;
let shownBal = START_BALANCE; // ekranda ko'rinayotgan balans (animatsiya uchun)
let balRaf = 0;
let roundTimer = 0;

function saveUser() {
  try {
    localStorage.setItem('tulpor_user', JSON.stringify({ user, balance }));
  } catch (e) { /* xotira mavjud bo'lmasa, e'tibor bermaymiz */ }
}

function loadUser() {
  try {
    const data = JSON.parse(localStorage.getItem('tulpor_user'));
    if (data && data.user) {
      user = data.user;
      balance = data.balance;
    }
  } catch (e) { /* e'tibor bermaymiz */ }
}

function openModal() {
  modal.classList.add('open');
  document.body.classList.add('noscroll');
  setTimeout(() => $('#rName').focus(), 50);
}

function closeModal() {
  modal.classList.remove('open');
  document.body.classList.remove('noscroll');
}

// "Hisob ochish" tugmalari: ro'yxatdan o'tmagan bo'lsa oyna ochiladi, o'tgan bo'lsa o'yinga olib boradi
document.querySelectorAll('.open-reg:not(#navReg)').forEach((btn) => {
  btn.onclick = () => {
    if (user) $('#oyin').scrollIntoView({ behavior: 'smooth' });
    else openModal();
  };
});

$('#mClose').onclick = closeModal;
modal.onclick = (e) => { if (e.target === modal) closeModal(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// Shaklni tekshirish
$('#regForm').onsubmit = (e) => {
  e.preventDefault();

  const name = $('#rName').value.trim();
  const ageRaw = $('#rAge').value.trim();
  const email = $('#rEmail').value.trim();
  const phone = $('#rPhone').value.replace(/[\s\-()]/g, '');

  const fail = (message, selector) => {
    alert(message);
    $(selector).focus();
  };

  if (!/^[\p{L}][\p{L}'ʻʼ\- ]{1,39}$/u.test(name)) {
    return fail("Ismni to'g'ri kiriting: faqat harflar, kamida 2 ta belgi.", '#rName');
  }

  if (ageRaw === '') return fail('Yoshingizni kiriting.', '#rAge');

  const age = Number(ageRaw);
  if (!Number.isInteger(age)) return fail('Yoshni butun son bilan kiriting.', '#rAge');
  if (age < 10) return fail("Kechirasiz, 10 yoshdan kichik bo'lsangiz ro'yxatdan o'ta olmaysiz.", '#rAge');
  if (age > 70) return fail("Kechirasiz, 70 yoshdan katta bo'lsangiz ro'yxatdan o'ta olmaysiz.", '#rAge');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return fail("Email noto'g'ri. Masalan: ism@gmail.com", '#rEmail');
  }

  if (!/^\+?\d{9,15}$/.test(phone)) {
    return fail("Telefon raqam noto'g'ri. Masalan: +998901234567", '#rPhone');
  }

  user = { name, age, email, phone };
  balance = START_BALANCE;
  saveUser();
  closeModal();
  applyUser(true);
};

// Ro'yxatdan o'tgach o'yinni ochadi
function applyUser(scroll) {
  if (!user) return;

  const navBtn = $('#navReg');
  navBtn.textContent = '👤 ' + user.name;
  navBtn.classList.add('logged');

  $('#pAv').textContent = user.name[0].toUpperCase();
  $('#pName').textContent = user.name;
  $('#pMail').textContent = user.email;

  $('#gLock').classList.add('hide');
  shownBal = balance;
  updateBalance();
  setStatus(`Xush kelibsiz, ${user.name}! Aktivni tanlang va yo'nalishni belgilang.`);

  if (scroll) $('#oyin').scrollIntoView({ behavior: 'smooth' });
}


/* ---------- 11. Demo o'yin (yuqoriga / pastga) ---------- */
const gameAsset = $('#gAsset');
assets.forEach((a, i) => gameAsset.add(new Option(`${a.name} (${a.sym})`, i)));

let round = null; // joriy raund

function setStatus(text) {
  $('#gStatus').textContent = text;
}

function updateBalance() {
  animateBalance();
  $('#gReset').classList.toggle('hide', balance >= 1 || !!round);
}

function setGameButtons(disabled) {
  ['#gUp', '#gDown', '#gAsset', '#gBet', '#gTime'].forEach((id) => {
    $(id).disabled = disabled;
  });
}

// Tanlangan aktivning jonli narxi
setInterval(() => {
  const a = assets[+gameAsset.value];
  const prev = a.history[a.history.length - 2];
  const priceEl = $('#gPrice');
  priceEl.textContent = `${a.sym}  $${fmt(a.price, a.dec)}`;
  priceEl.className = 'gprice ' + (a.price >= prev ? 'up' : 'dn');

  if (round) {
    const up = a.price >= round.entry;
    setStatus(`Kirish: $${fmt(round.entry, a.dec)} · Hozir: $${fmt(a.price, a.dec)} ${up ? '▲' : '▼'}`);
  }
}, 250);

function startRound(direction) {
  if (!user || round) return;

  const bet = +$('#gBet').value;
  if (!(bet > 0)) return alert('Tikish summasini kiriting.');
  if (bet > balance) return alert("Balansingizda mablag' yetarli emas.");

  const idx = +gameAsset.value;
  const seconds = +$('#gTime').value;

  balance -= bet;
  round = { direction, bet, idx, entry: assets[idx].price };
  updateBalance();
  setGameButtons(true);

  const startTime = performance.now();
  roundTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - startTime) / (seconds * 1000));
    $('#gBarFill').style.width = k * 100 + '%';

    if (k >= 1) {
      clearInterval(roundTimer);
      finishRound();
    }
  }, 100);
}

function finishRound() {
  const r = round;
  const a = assets[r.idx];
  const exit = a.price;
  let text;
  let cls = '';

  if (exit === r.entry) {
    balance += r.bet;
    text = 'Durang, tikish qaytarildi';
  } else if (exit > r.entry === (r.direction === 1)) {
    balance += r.bet * PAYOUT;
    text = `Yutdingiz +$${fmt(r.bet * (PAYOUT - 1), 2)}`;
    cls = 'up';
  } else {
    text = `Yutqazdingiz -$${fmt(r.bet, 2)}`;
    cls = 'dn';
  }

  // Natija effektlari
  if (cls === 'up') celebrate();
  else if (cls === 'dn') pulsePane('plose');

  // Tarixga yozamiz (oxirgi 8 ta)
  const item = document.createElement('li');
  item.className = cls;
  item.textContent =
    `${r.direction === 1 ? '▲' : '▼'} ${a.sym} · ` +
    `$${fmt(r.entry, a.dec)} → $${fmt(exit, a.dec)} · ${text}`;
  $('#gLog').prepend(item);
  while ($('#gLog').children.length > 8) $('#gLog').lastChild.remove();

  round = null;
  $('#gBarFill').style.width = '0%';
  setGameButtons(false);
  updateBalance();
  saveUser();

  setStatus(balance < 1 ? "Balans tugadi. Qayta boshlash tugmasini bosing." : text + '. Yana urinib ko\'ring!');
}

$('#gUp').onclick = () => startRound(1);
$('#gDown').onclick = () => startRound(-1);

$('#gReset').onclick = () => {
  balance = START_BALANCE;
  saveUser();
  updateBalance();
  setStatus('Balans qayta tiklandi. Omad!');
};

// Sahifa ochilganda oldingi foydalanuvchini tiklaymiz
loadUser();
applyUser(false);


/* ---------- 12. Profil menyusi va chiqish ---------- */
const pMenu = $('#pMenu');

function closeMenu() {
  pMenu.classList.remove('open');
}

// Menyudagi tugma: kirmagan bo'lsa oyna ochiladi, kirgan bo'lsa profil menyusi
$('#navReg').onclick = (e) => {
  e.stopPropagation();
  if (!user) return openModal();
  pMenu.classList.toggle('open');
};

document.addEventListener('click', (e) => {
  if (!pMenu.contains(e.target)) closeMenu();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

// Profildan chiqish: hamma narsa tozalanadi va yangi profil ochish oynasi chiqadi
$('#pOut').onclick = () => {
  if (!confirm("Profildan chiqmoqchimisiz? Balans va o'yin tarixi o'chadi.")) return;

  clearInterval(roundTimer);
  round = null;
  setGameButtons(false);

  user = null;
  balance = START_BALANCE;
  shownBal = START_BALANCE;
  try { localStorage.removeItem('tulpor_user'); } catch (e) { /* e'tibor bermaymiz */ }

  closeMenu();
  const navBtn = $('#navReg');
  navBtn.textContent = 'Hisob ochish';
  navBtn.classList.remove('logged');

  $('#gLock').classList.remove('hide');
  $('#gBarFill').style.width = '0%';
  $('#gLog').innerHTML = '';
  $('#gBal').textContent = '$' + fmt(START_BALANCE, 2);
  $('#gReset').classList.add('hide');
  setStatus("Yo'nalishni tanlang.");
  $('#regForm').reset();

  setTimeout(openModal, 350);
};


/* ---------- 13. Qo'shimcha animatsiyalar ---------- */

// Balans raqami silliq o'zgaradi
function animateBalance() {
  const from = shownBal;
  const to = balance;
  const start = performance.now();
  cancelAnimationFrame(balRaf);

  (function step(now) {
    const k = Math.min(1, (now - start) / 600);
    shownBal = from + (to - from) * k;
    const text = '$' + fmt(shownBal, 2);
    $('#gBal').textContent = text;
    $('#pBal').textContent = text;
    if (k < 1) balRaf = requestAnimationFrame(step);
  })(start);
}

// Natija kartasi: yutganda yashil, yutqazganda qizil silkinish
function pulsePane(cls) {
  const pane = $('#gPane');
  pane.classList.remove('pwin', 'plose');
  void pane.offsetWidth;
  pane.classList.add(cls);
  setTimeout(() => pane.classList.remove(cls), 900);
}

// Yutganda rangli konfeti
function celebrate() {
  pulsePane('pwin');
  const pane = $('#gPane');
  const colors = ['#ffb547', '#2ee6a6', '#4b5cff', '#ff5c7a'];

  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('span');
    piece.className = 'cf';
    piece.style.setProperty('--x', Math.random() * 260 - 130 + 'px');
    piece.style.setProperty('--y', -(Math.random() * 120 + 40) + 'px');
    piece.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
    piece.style.background = colors[i % 4];
    piece.style.animationDelay = Math.random() * 0.15 + 's';
    pane.appendChild(piece);
    setTimeout(() => piece.remove(), 1500);
  }
}

// Hero fonida yuqoriga ko'tarilayotgan "sham" chiziqlari
const bitsBox = document.createElement('div');
bitsBox.className = 'bits';
for (let i = 0; i < 18; i++) {
  const bit = document.createElement('span');
  bit.className = 'bit ' + (Math.random() > 0.5 ? 'g' : 'r');
  bit.style.left = Math.random() * 100 + '%';
  bit.style.height = 14 + Math.random() * 34 + 'px';
  bit.style.animationDuration = 7 + Math.random() * 8 + 's';
  bit.style.animationDelay = -Math.random() * 12 + 's';
  bitsBox.appendChild(bit);
}
$('.hero').prepend(bitsBox);

// Hero kartasi sichqoncha harakatiga qarab qiyshayadi
const liveCard = $('.live');
liveCard.addEventListener('mousemove', (e) => {
  const r = liveCard.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  liveCard.style.transform =
    `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
});
liveCard.addEventListener('mouseleave', () => (liveCard.style.transform = ''));