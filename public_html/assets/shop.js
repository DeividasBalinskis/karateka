/* Parduotuvė (v2.16): krepšelis šiame įrenginyje (localStorage), užsakymo forma. Kainos ir dydžiai dar kartą tikrinami serveryje. */
(function () {
  var S = window.SHOP || { items: {}, T: {} }, T = S.T, KEY = 'karateka-krepselis-v1';
  var cart = load();

  function load() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(c) ? c.filter(function (l) { return l && S.items[l.id]; }) : [];
    } catch (e) { return []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function money(v) {
    var s = (Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace(/,00$/, '').replace(/(,\d)0$/, '$1');
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' €';
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function total() { return cart.reduce(function (t, l) { var it = S.items[l.id]; return t + (it && it.p != null ? it.p * l.qty : 0); }, 0); }
  function count() { return cart.reduce(function (n, l) { return n + l.qty; }, 0); }

  var box = document.getElementById('uzsakymas'), list = document.getElementById('shopCart'), bar = document.getElementById('shopBar');
  function render() {
    var n = count();
    if (bar) { bar.hidden = n === 0; document.getElementById('shopBarN').textContent = n; document.getElementById('shopBarSum').textContent = money(total()); }
    if (!box) return;
    box.hidden = n === 0;
    list.innerHTML = cart.map(function (l, i) {
      var it = S.items[l.id];
      return '<li class="shop-line" data-i="' + i + '">'
        + (it.ph ? '<img src="' + esc(it.ph) + '" alt="">' : '<span class="shop-line-ic" aria-hidden="true">' + esc(it.ic) + '</span>')
        + '<span class="shop-line-t"><b>' + esc(it.n) + '</b>' + (l.size ? ' <span class="muted">(' + esc(l.size) + ')</span>' : '') + '<br><span class="small muted">' + money(it.p) + '</span></span>'
        + '<span class="shop-qty"><button type="button" data-q="-1" aria-label="−1">−</button><b>' + l.qty + '</b><button type="button" data-q="1" aria-label="+1">+</button></span>'
        + '<b class="shop-line-sum">' + money(it.p * l.qty) + '</b>'
        + '<button type="button" class="icon-btn shop-rm" data-rm aria-label="' + esc(T.remove) + '" title="' + esc(T.remove) + '">✕</button></li>';
    }).join('');
    document.getElementById('shopTotal').textContent = money(total());
    document.getElementById('shopCartField').value = JSON.stringify(cart);
  }

  // Į krepšelį
  document.addEventListener('click', function (e) {
    var add = e.target.closest('.shop-add');
    if (add) {
      var card = add.closest('.shop-card'), id = card.dataset.id, it = S.items[id], sel = card.querySelector('.shop-size');
      if (!it) return;
      var size = sel ? sel.value : '';
      if (sel && !size) { sel.focus(); sel.classList.add('need'); toast(card, T.size); return; }
      var line = cart.filter(function (l) { return String(l.id) === String(id) && l.size === size; })[0];
      if (line) line.qty = Math.min(20, line.qty + 1); else cart.push({ id: +id, size: size, qty: 1 });
      save(); render(); toast(card, T.added);
      return;
    }
    var th = e.target.closest('.shop-thumb');
    if (th) {
      var main = th.closest('.shop-card').querySelector('[data-main]');
      if (main) main.src = th.dataset.src;
      th.parentNode.querySelectorAll('.shop-thumb').forEach(function (b) { b.classList.toggle('on', b === th); });
      return;
    }
    var li = e.target.closest('.shop-line');
    if (!li) return;
    var i = +li.dataset.i, q = e.target.closest('[data-q]');
    if (q) { cart[i].qty = Math.max(1, Math.min(20, cart[i].qty + (+q.dataset.q))); }
    else if (e.target.closest('[data-rm]')) { cart.splice(i, 1); }
    else return;
    save(); render();
  });
  document.addEventListener('change', function (e) { if (e.target.classList.contains('shop-size')) e.target.classList.remove('need'); });

  function toast(card, text) {
    var t = card.querySelector('.shop-toast');
    if (!t) { t = document.createElement('div'); t.className = 'shop-toast'; t.setAttribute('role', 'status'); card.querySelector('.shop-body').appendChild(t); }
    t.textContent = text; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  // Forma: krepšelis į paslėptą lauką; telefonas arba el. paštas
  var form = document.getElementById('shopForm');
  function formErr(text) { var p = document.getElementById('shopErr'); if (p) { p.textContent = text; p.hidden = !text; } }
  if (form) form.addEventListener('submit', function (e) {
    formErr('');
    if (!cart.length) { e.preventDefault(); formErr(T.empty); return; }
    if (!form.phone.value.trim() && !form.email.value.trim()) { e.preventDefault(); form.phone.focus(); formErr(T.contact); return; }
    document.getElementById('shopCartField').value = JSON.stringify(cart);
  });
  render();
  // Juosta „Užsakyti“ nereikalinga, kai užsakymo forma jau matoma (ir neuždengia jos mygtukų)
  if (box && bar && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { bar.classList.toggle('is-off', en[0].isIntersecting); }, { threshold: 0.05 }).observe(box);
  }
  if (location.hash === '#uzsakymas' && box && !box.hidden) box.scrollIntoView();
})();
