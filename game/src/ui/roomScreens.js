// The rooms between fights: the card reward after a fight, the Bindery (shop), the Reading Nook (rest),
// the Unknown (an event) and the Treasure Shelf. Each shows its choices with their numbers, takes a
// click or a number key, and hands back to the map.

import { CARDS } from '../data/cards.js';
import { KEEPSAKES } from '../data/keepsakes.js';
import { REMOVE_PRICE, addCardToDeck, buyCard, buyKeepsake, buyRemoval, grantRandomKeepsake, removeCardFromDeck, restHeal } from '../rules/run.js';
import { sound } from '../audio/sound.js';
import { iconSvg } from './art.js';
import { cardElement } from './cardView.js';
import { showPile } from './deckOverlay.js';
import { el } from './dom.js';
import { hudElement } from './hud.js';

const RARITY_WORD = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare' };

const TURN_ARROW = '<svg viewBox="0 0 40 60" width="34" height="52"><path d="M6 22 C14 8 28 8 34 20" fill="none" stroke="#2a2520" stroke-width="2"/><path d="M27 17 L34 21 L36 13" fill="none" stroke="#2a2520" stroke-width="2"/><path d="M34 40 C26 54 12 54 6 42" fill="none" stroke="#2a2520" stroke-width="2" stroke-dasharray="4 3"/><path d="M13 45 L6 41 L4 49" fill="none" stroke="#2a2520" stroke-width="2"/></svg>';

/**
 * A card shown as its pair when `both`: the flat side as you draw it, a turn-over arrow, then the
 * folded side it becomes once played. Powers and one-sided cards show alone.
 */
function cardPair(id, both = false) {
  const pair = el('div.pair', {}, [cardElement({ id, folded: false })]);
  if (both && CARDS[id].folded) pair.append(el('div.pair-arrow', { html: TURN_ARROW }), cardElement({ id, folded: true }));
  return pair;
}

class RoomScreen {
  constructor(app, run) {
    this.app = app;
    this.run = run;
    this.root = el('section.screen.room-screen');
    this.keys = {};
    this.onKey = (event) => {
      if (this.stage.querySelector('.overlay')) return;
      const action = this.keys[event.key.toLowerCase()];
      if (action) { event.preventDefault(); action(); }
    };
  }

  mount(stage) {
    this.stage = stage;
    stage.replaceChildren(this.root);
    window.addEventListener('keydown', this.onKey);
    this.render();
  }

  unmount() {
    window.removeEventListener('keydown', this.onKey);
  }

  frame(title, lede, body) {
    const deck = () => showPile(this.stage, 'Your deck', this.run.deck.map((card) => ({ id: card.id, folded: false })));
    this.keys.d = deck;
    this.root.replaceChildren(hudElement(this.run, { onDeck: deck }), el('div.content', {}, [el('h2', {}, title), el('p.lede', { html: lede }), ...body]));
  }

  leave() {
    sound.click();
    this.app.showMap();
  }
}

export class RewardScreen extends RoomScreen {
  constructor(app, run, spoils) {
    super(app, run);
    this.spoils = spoils;
    this.taken = false;
  }

  render() {
    const { gold, cards, keepsake } = this.spoils;
    const spoils = el('div.spoils', {}, [
      el('div.spoil', { html: `${iconSvg('gold')}+${gold} gold` }),
      keepsake ? el('div.spoil', { html: `${iconSvg(KEEPSAKES[keepsake].glyph)}${KEEPSAKES[keepsake].name} <small>${KEEPSAKES[keepsake].text}</small>` }) : null,
    ]);
    const row = el('div.card-row.pairs');
    this.keys = {};
    cards.forEach((id, i) => {
      const take = () => {
        if (this.taken) return;
        this.taken = true;
        addCardToDeck(this.run, id);
        sound.flip();
        this.leave();
      };
      this.keys[String(i + 1)] = take;
      row.append(el('div.card-pick', { onclick: take }, [cardPair(id, true), el('div.rarity', {}, `${RARITY_WORD[CARDS[id].rarity]} · press ${i + 1}`)]));
    });
    this.keys.s = () => this.leave();
    this.keys.escape = this.keys.s;
    this.frame('Spoils of the shelf', `Choose one card for your deck. Each comes as a pair: the side you draw, and the side it turns into once you play it. Your deck has <b>${this.run.deck.length}</b> cards.`, [
      spoils, row, el('div.actions', {}, el('button.btn', { onclick: () => this.leave(), html: 'Skip the card<span class="key">S</span>' })),
    ]);
  }
}

export class ShopScreen extends RoomScreen {
  constructor(app, run, stock) {
    super(app, run);
    this.stock = stock;
  }

  render() {
    const run = this.run;
    const stock = this.stock;
    const row = el('div.card-row', { style: 'gap:16px' });
    this.keys = {};
    stock.cards.forEach((item, i) => {
      const buy = () => { if (buyCard(run, stock, i)) { sound.buff(); this.render(); } };
      this.keys[String(i + 1)] = buy;
      row.append(el(`div.card-pick${item.sold ? '.sold' : ''}`, { onclick: buy }, [
        cardPair(item.id),
        el(`div.price${run.gold < item.price ? '.short' : ''}`, { html: `${iconSvg('gold')}${item.price} · ${i + 1}` }),
      ]));
    });
    const side = el('div.shop-side');
    if (stock.keepsake) {
      const k = KEEPSAKES[stock.keepsake.id];
      const buy = () => { if (buyKeepsake(run, stock)) { sound.buff(); this.render(); } };
      this.keys.k = buy;
      side.append(el(`div.shop-item${stock.keepsake.sold ? '.sold' : ''}`, { onclick: buy }, [
        el('h3', { html: `${iconSvg(k.glyph)}${k.name}` }), el('p', {}, k.text),
        el(`div.price${run.gold < stock.keepsake.price ? '.short' : ''}`, { html: `${iconSvg('gold')}${stock.keepsake.price} · K` }),
      ]));
    }
    const remove = () => {
      if (stock.removeUsed || run.gold < REMOVE_PRICE) return;
      showPile(this.stage, 'Remove a card', run.deck.map((card) => ({ id: card.id, folded: false })), {
        sub: `Pay ${REMOVE_PRICE} gold to take one card out of your deck for good.`,
        choose: (index) => { if (buyRemoval(run, stock, index)) { sound.flip(); this.render(); } },
      });
    };
    this.keys.r = remove;
    side.append(el(`div.shop-item${stock.removeUsed ? '.sold' : ''}`, { onclick: remove }, [
      el('h3', { html: `${iconSvg('shop')}Unbind a card` }), el('p', {}, 'Cut one card out of your deck. Once per visit.'),
      el(`div.price${run.gold < REMOVE_PRICE ? '.short' : ''}`, { html: `${iconSvg('gold')}${REMOVE_PRICE} · R` }),
    ]));
    this.keys.l = () => this.leave();
    this.keys.escape = this.keys.l;
    this.frame('The Bindery', `A bookbinder's bench of offcuts and spare pages. You have <b>${run.gold}</b> gold.`, [
      el('div.shop-grid', {}, [row, side]),
      el('div.actions', {}, el('button.btn', { onclick: () => this.leave(), html: 'Leave<span class="key">L</span>' })),
    ]);
  }
}

export class RestScreen extends RoomScreen {
  render() {
    const run = this.run;
    const heal = Math.min(run.maxHp - run.hp, Math.round(run.maxHp * 0.3));
    const restNow = () => { restHeal(run); sound.buff(); this.leave(); };
    const trim = () => showPile(this.stage, 'Trim a card', run.deck.map((card) => ({ id: card.id, folded: false })), {
      sub: 'Choose one card to take out of your deck for good.',
      choose: (index) => { removeCardFromDeck(run, index); sound.flip(); this.leave(); },
    });
    this.keys = { 1: restNow, 2: trim };
    this.frame('A Reading Nook', 'A lamp, a cushion, an open book left face down. You can rest here once.', [
      el('div.option-cards', {}, [
        el('div.option', { onclick: restNow, html: `${iconSvg('rest')}<h3>Rest · 1</h3><p>Heal 30% of your max HP: <b>+${heal} HP</b> (now ${run.hp} / ${run.maxHp}).</p>` }),
        el('div.option', { onclick: trim, html: `${iconSvg('shop')}<h3>Trim · 2</h3><p>Take one card out of your deck. A thinner deck draws its best cards more often.</p>` }),
      ]),
    ]);
  }
}

export class EventScreen extends RoomScreen {
  constructor(app, run, event) {
    super(app, run);
    this.event = event;
    this.result = null;
  }

  render() {
    const event = this.event;
    this.keys = {};
    if (this.result) {
      this.keys.enter = () => this.leave();
      this.keys[' '] = this.keys.enter;
      this.frame(event.title, this.result, [el('div.actions', {}, el('button.btn.primary', { onclick: () => this.leave(), html: 'Back to the map<span class="key">Enter</span>' }))]);
      return;
    }
    const options = el('div.option-cards');
    event.choices.forEach((choice, i) => {
      const pick = () => { this.result = choice.apply(this.run, this.run.rng); sound.click(); this.render(); };
      this.keys[String(i + 1)] = pick;
      options.append(el('div.option', { onclick: pick, html: `${iconSvg('event')}<h3>${choice.label} · ${i + 1}</h3><p>${choice.detail}</p>` }));
    });
    this.frame(event.title, event.text, [options]);
  }
}

export class TreasureScreen extends RoomScreen {
  render() {
    if (!this.found) this.found = grantRandomKeepsake(this.run) || 'none';
    this.keys = { enter: () => this.leave(), ' ': () => this.leave() };
    const k = KEEPSAKES[this.found];
    this.frame('The Treasure Shelf', k ? 'Behind a row of ledgers, wrapped in tissue paper:' : 'The shelf is bare. Someone got here first.', [
      k ? el('div.option', { style: 'cursor:default', html: `${iconSvg(k.glyph)}<h3>${k.name}</h3><p>${k.text}</p>` }) : null,
      el('div.actions', {}, el('button.btn.primary', { onclick: () => this.leave(), html: 'Take it and go on<span class="key">Enter</span>' })),
    ].filter(Boolean));
  }
}
