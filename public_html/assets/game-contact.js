// The site owns both forms and their drafts. Only track the browser-history
// boundary so Back closes a chat before the inventory, a profile or the match.
(() => {
  'use strict';
  const game = document.getElementById('dl');
  if (!game) return;
  const items = ['chat', 'fb'].map(id => ({
    id, fab: document.getElementById(id+'Fab'), panel: document.getElementById(id+'Panel')
  })).filter(item => item.fab && item.panel);
  let current = null, closing = null, intent = 0;
  const interrupt = () => { intent++; };
  window.addEventListener('pointerdown', interrupt, true);
  const profileClose = () => document.querySelector('.mp-modal:not([hidden]) .mp-close');
  function resume(item, token) {
    if (current || token !== intent) return;
    // On mobile the launchers stay hidden while the keyboard owns focus.
    if (item.panel.contains(document.activeElement)) document.activeElement.blur();
    const active = [...game.querySelectorAll('.ktk-cover:not([hidden]) .ktk-go, .ktk-board:not([inert]) .ktk-tile, .mn-k:not([hidden]) button:not(:disabled), .dl-mini .mn-a')].find(
      el => !el.disabled && !el.closest('[inert]') && el.getClientRects().length && getComputedStyle(el).visibility === 'visible'
    );
    (active || item.fab).focus({preventScroll:true});
  }
  function restoreAfterBack(item, token) {
    // History traversal can restore the previous launcher's focus *after* popstate.
    // Never steal it back if the player has already moved on.
    requestAnimationFrame(() => resume(item, token));
  }
  function sync() {
    const next = items.find(item => !item.panel.hidden && item !== current);
    if (next) {
      interrupt();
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
      resume(previous, intent);
      if (history.state?.spiritPanel) {
        closing = {item:previous, token:intent};
        game.dataset.contactBack = '';
        history.back();
      }
    }
  }
  // A newly opened game screen can take the panel's history entry. This
  // avoids a phantom Forward/Back stop if a player chooses a prop mid-chat.
  game.addEventListener('dojo-navigate', () => {
    interrupt();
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
    closing = null;
    if (returning) {
      // The other launcher can be opened before this Back traversal completes.
      if (current && e.state?.spiritPanel !== current.id) {
        history.pushState({spiritPanel:current.id}, '', location.href);
      }
      restoreAfterBack(returning.item, returning.token);
      return;
    }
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
      resume(previous, intent);
      restoreAfterBack(previous, intent);
    } else if (e.state?.spiritPanel) {
      items.find(item=>item.id===e.state.spiritPanel)?.fab.click();
    }
  },true);
  window.addEventListener('keydown', e => {
    interrupt();
    if (e.key!=='Escape' || !current) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    (profileClose() || current.fab).click();
  },true);
  sync();
})();
