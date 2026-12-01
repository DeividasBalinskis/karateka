/* Valdymas → Parduotuvė (v2.16): prekių vieta - tempti ⠿ (pele ar pirštu) arba ↑ ↓; kategorijų tvarka ↑ ↓. Išsaugoma iš karto. */
(function () {
  var board = document.getElementById('saBoard');
  if (!board) return;
  var st = document.getElementById('saSaved');
  function layout() {
    var cats = [], items = {};
    board.querySelectorAll('.sa-cat').forEach(function (sec) {
      var cid = sec.dataset.cat;
      if (cid !== '0') cats.push(+cid);
      items[cid] = Array.prototype.map.call(sec.querySelectorAll('.sa-item'), function (li) { return +li.dataset.id; });
    });
    return { cats: cats, items: items };
  }
  var timer = null;
  function save() {
    clearTimeout(timer);
    if (st) st.textContent = '…';
    timer = setTimeout(function () {
      fetch(board.dataset.save, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': board.dataset.csrf, Accept: 'application/json' },
        body: JSON.stringify(layout()) }).then(function (r) { return r.json(); })
        .then(function (d) { if (st) st.textContent = d.ok ? window.tr('Išsaugota ✓') : '!'; })
        .catch(function () { if (st) st.textContent = '!'; });
    }, 250);
  }
  function lists() { return Array.prototype.slice.call(board.querySelectorAll('.sa-list')); }
  function counts() {
    board.querySelectorAll('.sa-cat').forEach(function (sec) { var c = sec.querySelector('h2 .muted'); if (c) c.textContent = '(' + sec.querySelectorAll('.sa-item').length + ')'; });
  }
  // ↑ ↓ prekei: kraštuose - į ankstesnę / kitą kategoriją
  board.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mv]');
    if (b) {
      var li = b.closest('.sa-item'), ul = li.parentNode, d = +b.dataset.mv, all = lists(), i = all.indexOf(ul);
      if (d < 0) {
        if (li.previousElementSibling) ul.insertBefore(li, li.previousElementSibling);
        else if (all[i - 1]) all[i - 1].appendChild(li);
      } else {
        if (li.nextElementSibling) ul.insertBefore(li.nextElementSibling, li);
        else if (all[i + 1]) all[i + 1].insertBefore(li, all[i + 1].firstChild);
      }
      li.classList.remove('moved'); void li.offsetWidth; li.classList.add('moved');
      b.focus(); counts(); save();
      return;
    }
    var c = e.target.closest('[data-cmv]');
    if (c) {
      var sec = c.closest('.sa-cat');
      if (+c.dataset.cmv < 0 && sec.previousElementSibling) board.insertBefore(sec, sec.previousElementSibling);
      else if (+c.dataset.cmv > 0 && sec.nextElementSibling && sec.nextElementSibling.dataset.cat !== '0') board.insertBefore(sec.nextElementSibling, sec);
      c.focus(); save();
    }
  });
  // Tempimas ⠿ (pointer events - veikia ir telefone)
  var drag = null;
  board.addEventListener('pointerdown', function (e) {
    var h = e.target.closest('.sa-drag'); if (!h) return;
    e.preventDefault();
    var li = h.closest('.sa-item');
    drag = { li: li, id: e.pointerId };
    li.classList.add('dragging');
    h.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var over = el && el.closest('.sa-item'), ul = el && (el.closest('.sa-list') || (el.closest('.sa-cat') && el.closest('.sa-cat').querySelector('.sa-list')));
    if (over && over !== drag.li) {
      var r = over.getBoundingClientRect();
      over.parentNode.insertBefore(drag.li, e.clientY < r.top + r.height / 2 ? over : over.nextElementSibling);
    } else if (!over && ul && ul !== drag.li.parentNode) {
      ul.appendChild(drag.li);
    }
  });
  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag.li.classList.remove('dragging');
    drag = null; counts(); save();
  }
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', end);
})();
