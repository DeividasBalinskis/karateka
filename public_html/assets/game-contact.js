// The site owns messages, feedback, unsent notes and access. Keep those widgets
// outside the game so a match refresh cannot replace a form the player is using.
(() => {
  'use strict';
  const hub = document.getElementById('sp-contact'), game = document.getElementById('dl');
  const header = document.querySelector('.site-header .nav-prefs');
  if (!hub || !game || !header) return;
  const launcher = hub.querySelector('.sp-envelope'), menu = hub.querySelector('#sp-options');
  const items = [...menu.querySelectorAll('button')].map(button => {
    const id = button.dataset.panel;
    return { button, fab: document.getElementById(id+'Fab'), panel: document.getElementById(id+'Panel') };
  }).filter(i => i.fab && i.panel);
  if (!items.length) return;
  header.append(hub);
  hub.hidden = false;
  launcher.title = launcher.getAttribute('aria-label');
  const badge = document.querySelector('#chatFab .count-badge');
  if (badge) {
    const indicator = hub.querySelector('.count-badge');
    function updateBadge() {
      indicator.hidden = badge.hidden;
      indicator.textContent = badge.textContent;
    }
    new MutationObserver(updateBadge).observe(badge,{attributes:true,childList:true,subtree:true});
    updateBadge();
  }
  const active = () => items.find(i=>!i.panel.hidden);
  let layer = false;
  function enter() {
    if (layer) return;
    if (!history.state?.spiritPanel) history.pushState({spiritPanel:true},'',location.href);
    layer = true;
    game.inert = true;
  }
  function closeMenu() {
    showMenu(false);
    sync();
  }
  const profileClose=()=>document.querySelector('.mp-modal:not([hidden]) .mp-close');
  function showMenu(show) {
    menu.hidden = !show;
    launcher.setAttribute('aria-expanded',String(show));
    if (show) {
      enter();
      const centre = launcher.getBoundingClientRect().left + launcher.offsetWidth/2;
      menu.style.left = Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,centre-menu.offsetWidth/2))+'px';
      menu.style.top = launcher.getBoundingClientRect().bottom+6+'px';
      items[0].button.focus({preventScroll:true});
    }
  }
  function sync() {
    const target = active();
    if (target) {
      showMenu(false);
      enter();
      launcher.setAttribute('aria-controls',target.panel.id);
      launcher.setAttribute('aria-expanded','true');
      if (!target.panel.contains(document.activeElement)) {
        const input = [...target.panel.querySelectorAll('input[type="search"],textarea,button,select')]
          .find(el=>!el.disabled && el.getClientRects().length);
        input?.focus({preventScroll:true});
      }
    } else if (layer && menu.hidden) {
      launcher.setAttribute('aria-controls',items.length===1 ? items[0].panel.id : menu.id);
      launcher.setAttribute('aria-expanded','false');
      layer = false;
      game.inert = false;
      launcher.focus({preventScroll:true});
      if (history.state?.spiritPanel) { game.dataset.contactBack=''; history.back(); }
    }
  }
  const observer = new MutationObserver(sync);
  for (const item of items) {
    observer.observe(item.panel,{attributes:true,attributeFilter:['hidden']});
    item.button.addEventListener('click',()=>{showMenu(false);item.fab.click()});
  }
  launcher.addEventListener('click',()=>{
    const opened=active();
    if (opened) opened.fab.click();
    else if (items.length===1) items[0].fab.click();
    else if (menu.hidden) showMenu(true);
    else closeMenu();
  });
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!hub.contains(e.target))closeMenu()});
  window.addEventListener('resize',()=>{if(!menu.hidden)closeMenu()});
  // Back dismisses just this layer. Don't send the same event to an open
  // inventory or to the ongoing duel. The server clock is never paused.
  window.addEventListener('popstate',e=>{
    // Forward after Back must restore communication controls, not quit a duel.
    if (!layer && e.state?.spiritPanel) {
      e.stopImmediatePropagation();
      game.removeAttribute('data-contact-back');
      launcher.click();
      return;
    }
    if (!layer && !game.hasAttribute('data-contact-back')) return;
    e.stopImmediatePropagation();
    game.removeAttribute('data-contact-back');
    if (layer) {
      const closer=profileClose();
      if(closer){
        closer.click();
        history.pushState({spiritPanel:true},'',location.href);
        return;
      }
      showMenu(false);
      layer=false;
      active()?.fab.click();
      game.inert=false;
      launcher.focus({preventScroll:true});
    }
  },true);
  window.addEventListener('keydown',e=>{
    if (e.key!=='Escape') return;
    const closer=profileClose();
    if (layer && closer) {
      e.stopImmediatePropagation();
      closer.click();
    } else if (!menu.hidden) {
      e.stopImmediatePropagation();
      closeMenu();
      launcher.focus({preventScroll:true});
    } else if (active() && !document.querySelector('.mp-modal:not([hidden])')) {
      e.stopImmediatePropagation();
      active().fab.click();
    }
  },true);
  if(items.length===1)launcher.setAttribute('aria-controls',items[0].panel.id);
  sync();
})();
