// The site owns both forms and their drafts. Only track the browser-history
// boundary so Back closes a chat before the inventory, a profile or the match.
(() => {
  'use strict';
  const game = document.getElementById('dl');
  if (!game) return;
  const items = ['chat', 'fb'].map(id => ({
    id, fab: document.getElementById(id+'Fab'), panel: document.getElementById(id+'Panel')
  })).filter(item => item.fab && item.panel);
  let current = null, closing = false;
  const profileClose = () => document.querySelector('.mp-modal:not([hidden]) .mp-close');
  function resume(item) {
    const target = game.querySelector('.ktk-cover:not([hidden]) .ktk-go, .ktk-board:not([inert]) .ktk-tile, .mn-k:not([hidden]) button:not(:disabled)') ||
      game.querySelector('.dl-mini .mn-a') || item.fab;
    if (target.getClientRects().length) target.focus({preventScroll:true});
    else requestAnimationFrame(()=>{
      if (!current && (document.activeElement===document.body || item.panel.contains(document.activeElement))) target.focus({preventScroll:true});
    });
  }
  function sync() {
    const next = items.find(item => !item.panel.hidden && item !== current);
    if (next) {
      if (current && !current.panel.hidden) current.fab.click();
      current = next;
      game.dataset.contactOpen = next.id;
      const state = {spiritPanel:next.id};
      if (history.state?.spiritPanel) history.replaceState(state, '', location.href);
      else history.pushState(state, '', location.href);
      if (!next.panel.contains(document.activeElement)) {
        const input = [...next.panel.querySelectorAll('input[type="search"],textarea,button,select')]
          .find(el=>!el.disabled && el.getClientRects().length);
        input?.focus({preventScroll:true});
      }
    } else if (current?.panel.hidden) {
      const previous = current;
      current = null;
      game.removeAttribute('data-contact-open');
      resume(previous);
      if (history.state?.spiritPanel) {
        closing = previous;
        game.dataset.contactBack = '';
        history.back();
      }
    }
  }
  // A newly opened game screen can take the panel's history entry. This
  // avoids a phantom Forward/Back stop if a player chooses a prop mid-chat.
  game.addEventListener('dojo-navigate', () => {
    if (!current) return;
    const previous = current;
    current = null;
    game.removeAttribute('data-contact-open');
    if (!previous.panel.hidden) previous.fab.click();
  });
  const observer = new MutationObserver(sync);
  for (const item of items) observer.observe(item.panel,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('popstate', e => {
    if (!current && !closing && !e.state?.spiritPanel) return;
    e.stopImmediatePropagation();
    game.removeAttribute('data-contact-back');
    const returning = closing;
    closing = false;
    if (current) {
      const closer = profileClose();
      if (closer) {
        closer.click();
        history.pushState({spiritPanel:current.id},'',location.href);
        return;
      }
      const previous = current;
      current = null;
      game.removeAttribute('data-contact-open');
      previous.fab.click();
      resume(previous);
    } else if (e.state?.spiritPanel) {
      items.find(item=>item.id===e.state.spiritPanel)?.fab.click();
    } else if (returning) {
      // The mobile launcher was display:none until the panel released focus.
      if (document.activeElement===document.body || returning.panel.contains(document.activeElement)) resume(returning);
    }
  },true);
  window.addEventListener('keydown', e => {
    if (e.key!=='Escape' || !current) return;
    e.stopImmediatePropagation();
    (profileClose() || current.fab).click();
  },true);
  sync();
})();
