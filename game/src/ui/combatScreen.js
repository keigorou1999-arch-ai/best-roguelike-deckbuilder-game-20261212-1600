// The combat screen: draws a combat from rules/combat.js and turns mouse and keyboard into plays.
// Drag a card onto an enemy (or click it, then click the enemy), drag or click a skill to play it,
// press 1-0 to pick a card, Left/Right to choose a target, Enter to play, E to end the turn. Every
// change the rules report in combat.events becomes a number, a shake or a sound here.

import { CARDS, faceOf } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { costOf, endPlayerTurn, enemyAct, finishEnemyTurn, incomingDamage, intentPreview, needsTarget, playCard, whyUnplayable } from '../rules/combat.js';
import { livingEnemies } from '../rules/effects.js';
import { sound } from '../audio/sound.js';
import { craneArt, enemyArt, iconSvg, intentIcon, shieldBadge, shelvesBackdrop } from './art.js';
import { cardElement } from './cardView.js';
import { KEYWORDS, POWER_NAMES, powerText } from './cardText.js';
import { announce, centreIn, el, pointerIn, wait } from './dom.js';
import { banner, floatNumber, flyPlayedCard, replayClass } from './fx.js';
import { hudElement } from './hud.js';
import { withTooltip } from './tooltip.js';
import { showPile } from './deckOverlay.js';

const HAND_LEFT = 170;
const HAND_WIDTH = 910;
const CARD_W = 158;
const PLAY_LINE_Y = 540;
const ENEMY_SLOTS = { 1: [900], 2: [760, 1040], 3: [660, 870, 1080] };
const STATUS_NAMES = { torn: 'Torn', damp: 'Damp', burn: 'Burn' };

export class CombatScreen {
  constructor(app, run, room, combat) {
    this.app = app;
    this.run = run;
    this.room = room;
    this.combat = combat;
    this.root = el('section.screen.combat');
    this.selected = null;
    this.target = null;
    this.hovered = null;
    this.drag = null;
    this.busy = false;
    this.armedUntil = 0;
    this.fresh = new Set();
    this.flipped = new Set();
    this.dying = new Set();
    this.backdropSeed = run.seed + run.floor * 31;
    this.onKey = (event) => this.key(event);
    this.onMove = (event) => this.pointerMove(event);
    this.onUp = (event) => this.pointerUp(event);
  }

  mount(stage) {
    this.stage = stage;
    stage.replaceChildren(this.root);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    this.noteEvents(this.combat.events);
    this.render();
    this.combat.events = [];
    banner(stage, this.room.type === 'boss' ? 'The Candle burns' : this.room.type === 'elite' ? 'Elite' : `Turn ${this.combat.turn}`, '', this.app.still);
  }

  unmount() {
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
  }

  // ---------- drawing ----------

  render() {
    const c = this.combat;
    this.enemyNodes = {};
    this.handNodes = {};
    const root = this.root;
    root.replaceChildren();
    root.append(hudElement(this.run, { hp: c.player.hp, onDeck: () => showPile(this.stage, 'Your deck', this.run.deck.map((card) => ({ id: card.id, folded: false }))) }));
    root.append(el('div.backdrop', { html: shelvesBackdrop(this.backdropSeed) }));
    root.append(el('div.floorline'));
    root.append(this.playerElement());
    const living = c.enemies.filter((enemy) => enemy.alive || this.dying.has(enemy.uid));
    const slots = ENEMY_SLOTS[Math.min(3, living.length)] || [];
    living.forEach((enemy, i) => root.append(this.enemyElement(enemy, slots[i])));
    root.append(this.energyElement(), this.pileElement('draw'), this.pileElement('discard'), this.endTurnElement());
    root.append(this.handElement());
    this.aim = el('div.aim');
    root.append(this.aim);
    this.drawAim();
    requestAnimationFrame(() => {
      for (const uid of this.dying) this.enemyNodes[uid]?.classList.add('dead');
      this.dying.clear();
    });
    this.fresh.clear();
    this.flipped.clear();
  }

  playerElement() {
    const p = this.combat.player;
    const node = el('div.fighter.player-side', { style: 'left:110px;bottom:276px;width:290px' });
    const art = el('div.art', { html: craneArt(1.12) });
    this.playerNode = art;
    node.append(art, el('div.plate', {}, 'Origami Crane'), this.hpBar(p), this.statusChips(p, true));
    const incoming = incomingDamage(this.combat);
    if (this.combat.phase === 'player' && incoming > 0) {
      const through = Math.max(0, incoming - p.block);
      node.append(el(`div.incoming${through === 0 ? '.safe' : ''}`, { html: through === 0 ? `Incoming <b>${incoming}</b>: all blocked` : `Incoming <b>${incoming}</b> · you would take <b>${through}</b>` }));
    }
    return node;
  }

  hpBar(who) {
    const bar = el('div.hpbar', {}, [
      el('div.fill', { style: `width:${(100 * Math.max(0, who.hp)) / who.maxHp}%` }),
      el('div.text', {}, `${Math.max(0, who.hp)} / ${who.maxHp}`),
    ]);
    if (who.block > 0) bar.append(withTooltip(el('div.shield', { html: `${shieldBadge()}<span>${who.block}</span>` }), KEYWORDS.Block));
    return bar;
  }

  statusChips(who, isPlayer) {
    const row = el('div.statuses');
    if (who.str) row.append(withTooltip(el('div.chip.str', { html: `${iconSvg('buff')}Str ${who.str}` }), `<b>Strength ${who.str}</b><br>${KEYWORDS.Strength}`));
    for (const [name, n] of Object.entries(who.statuses)) {
      if (n > 0) row.append(withTooltip(el(`div.chip.${name}`, { html: `${iconSvg(name)}${STATUS_NAMES[name]} ${n}` }), `<b>${STATUS_NAMES[name]} ${n}</b><br>${KEYWORDS[STATUS_NAMES[name]]}`));
    }
    if (isPlayer) {
      for (const [id, n] of Object.entries(who.powers)) {
        row.append(withTooltip(el('div.chip.power', { html: `${iconSvg('buff')}${POWER_NAMES[id]}` }), `<b>${POWER_NAMES[id]}</b><br>${powerText(id, n)}`));
      }
    }
    return row;
  }

  enemyElement(enemy, cx) {
    const def = ENEMIES[enemy.id];
    const width = def.boss ? 260 : 220;
    const node = el('div.fighter.enemy', { style: `left:${cx - width / 2}px;bottom:276px;width:${width}px`, 'data-uid': enemy.uid });
    if (enemy.alive && this.combat.phase !== 'won') node.append(this.intentElement(enemy));
    const art = el('div.art', { html: enemyArt(def.art) });
    node.append(art, el('div.plate', {}, enemy.name), this.hpBar(enemy), this.statusChips(enemy, false));
    const selectedCard = this.selectedCard();
    if (selectedCard && needsTarget(selectedCard)) node.classList.add('targetable');
    if (this.currentTarget() === enemy.uid && selectedCard && needsTarget(selectedCard)) node.classList.add('targeted');
    node.addEventListener('click', () => {
      if (this.selected && enemy.alive) this.play(this.selected, enemy.uid);
    });
    node.addEventListener('pointerenter', () => { if (this.selected) { this.target = enemy.uid; this.markTarget(); } });
    this.enemyNodes[enemy.uid] = node;
    return node;
  }

  intentElement(enemy) {
    const preview = intentPreview(this.combat, enemy);
    const number = preview.damage != null ? (preview.times > 1 ? `${preview.damage}×${preview.times}` : `${preview.damage}`) : '';
    const what = `<b>${preview.label}</b>${preview.notes.join(', ')}`;
    const tip = `<b>${enemy.name} intends: ${preview.label}</b><br>${preview.damage != null ? `Attack for ${preview.damage}${preview.times > 1 ? `, ${preview.times} times` : ''}. ` : ''}${preview.notes.join('. ')}`;
    return withTooltip(el(`div.intent.${preview.kind}`, { html: `${intentIcon(preview.kind)}${number ? `<span>${number}</span>` : ''}<span class="what">${what}</span>` }), tip);
  }

  energyElement() {
    const c = this.combat;
    const node = el(`div.energy${c.energy === 0 ? '.empty' : ''}`, {}, el('div', {}, [el('div.num', {}, `${c.energy}/${c.maxEnergy}`), el('div.lbl', {}, 'ENERGY')]));
    this.energyNode = node;
    return withTooltip(node, '<b>Energy</b><br>Each card costs the number in its corner. You get 3 energy at the start of every turn.');
  }

  pileElement(which) {
    const cards = which === 'draw' ? this.combat.draw : this.combat.discard;
    const node = el(`div.pile.${which}`, { onclick: () => showPile(this.stage, which === 'draw' ? 'Draw pile (shown in no order)' : 'Discard pile', which === 'draw' ? sortForView(cards) : cards.slice().reverse()) }, [
      el('div.stack'), el('div.name', {}, which === 'draw' ? 'Draw' : 'Discard'), el('div.count', {}, String(cards.length)),
    ]);
    if (which === 'draw') this.drawNode = node;
    else this.discardNode = node;
    return withTooltip(node, which === 'draw' ? '<b>Draw pile</b><br>You draw 5 cards each turn. When it runs out, the discard pile is shuffled back in. Click to look.' : '<b>Discard pile</b><br>Played cards land here on their other side. Click to look.');
  }

  endTurnElement() {
    const c = this.combat;
    const armed = Date.now() < this.armedUntil;
    let label = 'End Turn<span class="key">E</span>';
    let cls = 'button.btn.end-turn';
    if (c.phase === 'enemy') { label = 'Enemy turn…'; cls += '.enemy-turn'; }
    else if (armed) { label = `End anyway?<span class="note">${c.energy} energy unspent · press E again</span>`; cls += '.armed'; }
    else cls += '.primary';
    const node = el(cls, { html: label, onclick: () => this.endTurn(), disabled: c.phase !== 'player' || this.busy });
    this.endTurnNode = node;
    return node;
  }

  handElement() {
    const c = this.combat;
    const hand = el('div.hand');
    const n = c.hand.length;
    const step = n > 1 ? Math.min(CARD_W + 10, (HAND_WIDTH - CARD_W) / (n - 1)) : 0;
    const total = step * (n - 1) + CARD_W;
    const start = (HAND_WIDTH - total) / 2;
    c.hand.forEach((card, i) => {
      const playable = !whyUnplayable(c, card);
      const node = cardElement(card, { player: c.player, cost: costOf(c, card), hotkey: i < 10 ? String((i + 1) % 10) : null, playable });
      const mid = (n - 1) / 2;
      const rot = n > 1 ? (i - mid) * 2.2 : 0;
      const drop = n > 1 ? Math.abs(i - mid) ** 2 * 2.2 : 0;
      const left = start + i * step;
      node.style.left = `${left}px`;
      node.style.zIndex = String(10 + i);
      node.style.transform = `translateY(${drop}px) rotate(${rot}deg)`;
      if (this.fresh.has(card.uid)) {
        node.classList.add('drawn');
        node.style.setProperty('--from-x', `${60 - (HAND_LEFT + left)}px`);
        node.style.animationDelay = `${[...this.fresh].indexOf(card.uid) * 70}ms`;
      } else if (this.flipped.has(card.uid)) node.classList.add('flipped');
      if (this.selected === card.uid) { node.classList.add('selected'); node.style.transform = 'none'; }
      if (this.hovered === card.uid) { node.classList.add('hovered'); node.style.transform = 'scale(1.06)'; }
      node.addEventListener('pointerenter', () => { if (!this.drag) { this.hovered = card.uid; this.restyleHand(); } });
      node.addEventListener('pointerleave', () => { if (!this.drag && this.hovered === card.uid) { this.hovered = null; this.restyleHand(); } });
      node.addEventListener('pointerdown', (event) => this.pointerDown(event, card.uid));
      this.handNodes[card.uid] = node;
      hand.append(node);
    });
    return hand;
  }

  /** Re-applies hover and selection to the hand without rebuilding it, so cards glide. */
  restyleHand() {
    const c = this.combat;
    const n = c.hand.length;
    c.hand.forEach((card, i) => {
      const node = this.handNodes[card.uid];
      if (!node) return;
      const mid = (n - 1) / 2;
      const rot = n > 1 ? (i - mid) * 2.2 : 0;
      const drop = n > 1 ? Math.abs(i - mid) ** 2 * 2.2 : 0;
      node.classList.toggle('hovered', this.hovered === card.uid);
      node.classList.toggle('selected', this.selected === card.uid);
      node.classList.remove('drawn', 'flipped');
      node.style.transform = this.selected === card.uid ? 'none' : this.hovered === card.uid ? 'scale(1.06)' : `translateY(${drop}px) rotate(${rot}deg)`;
    });
  }

  markTarget() {
    const card = this.selectedCard();
    for (const [uid, node] of Object.entries(this.enemyNodes)) node.classList.toggle('targeted', Boolean(card && needsTarget(card) && uid === this.currentTarget()));
    this.drawAim();
  }

  /** The ink arrow from the chosen card to its target. */
  drawAim(pointer = null) {
    if (!this.aim) return;
    const card = this.selectedCard() || (this.drag?.moved ? this.combat.hand.find((one) => one.uid === this.drag.uid) : null);
    if (!card || !needsTarget(card)) { this.aim.innerHTML = ''; return; }
    const from = this.handNodes[card.uid] ? centreIn(this.stage, this.handNodes[card.uid]) : null;
    if (!from) return;
    const targetNode = this.enemyNodes[this.currentTarget()]?.querySelector('.art');
    const to = pointer || (targetNode ? centreIn(this.stage, targetNode) : null);
    if (!to) { this.aim.innerHTML = ''; return; }
    const sx = from.x;
    const sy = this.drag?.moved ? from.y : from.top + 10;
    const mx = (sx + to.x) / 2;
    const my = Math.min(sy, to.y) - 120;
    this.aim.innerHTML = `<svg width="1280" height="800" viewBox="0 0 1280 800"><path d="M${sx} ${sy} Q${mx} ${my} ${to.x} ${to.y}" fill="none" stroke="#b4412a" stroke-width="5" stroke-dasharray="12 9" stroke-linecap="round"/><circle cx="${to.x}" cy="${to.y}" r="12" fill="none" stroke="#b4412a" stroke-width="4"/><circle cx="${to.x}" cy="${to.y}" r="3" fill="#b4412a"/></svg>`;
  }

  // ---------- state helpers ----------

  selectedCard() {
    return this.selected ? this.combat.hand.find((card) => card.uid === this.selected) || null : null;
  }

  currentTarget() {
    const living = livingEnemies(this.combat);
    if (!living.some((enemy) => enemy.uid === this.target)) this.target = living[0]?.uid || null;
    return this.target;
  }

  // ---------- input ----------

  pointerDown(event, uid) {
    if (this.busy || this.combat.phase !== 'player') return;
    event.preventDefault();
    const start = pointerIn(this.stage, event);
    this.drag = { uid, start, moved: false };
  }

  pointerMove(event) {
    if (!this.drag) return;
    const at = pointerIn(this.stage, event);
    const dx = at.x - this.drag.start.x;
    const dy = at.y - this.drag.start.y;
    if (!this.drag.moved && Math.hypot(dx, dy) < 8) return;
    const node = this.handNodes[this.drag.uid];
    if (!node) return;
    if (!this.drag.moved) {
      this.drag.moved = true;
      this.selected = null;
      node.classList.add('dragging');
      this.restyleHand();
    }
    const card = this.combat.hand.find((one) => one.uid === this.drag.uid);
    if (card && needsTarget(card)) {
      node.style.transform = `translate(${dx * 0.25}px, ${Math.min(0, dy) * 0.5 - 30}px)`;
      const over = this.enemyAt(at);
      if (over) this.target = over;
      for (const [uid, enemyNode] of Object.entries(this.enemyNodes)) enemyNode.classList.toggle('targeted', uid === over);
      this.drawAim(over ? centreIn(this.stage, this.enemyNodes[over].querySelector('.art')) : at);
    } else {
      node.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.03}deg)`;
    }
  }

  pointerUp(event) {
    if (!this.drag) return;
    const { uid, moved } = this.drag;
    const at = pointerIn(this.stage, event);
    this.drag = null;
    const card = this.combat.hand.find((one) => one.uid === uid);
    if (!card) return;
    if (!moved) {
      this.clickCard(card);
      return;
    }
    if (needsTarget(card)) {
      const over = this.enemyAt(at);
      if (over) this.play(uid, over);
      else this.snapBack();
    } else if (at.y < PLAY_LINE_Y) this.play(uid, null);
    else this.snapBack();
  }

  snapBack() {
    this.render();
  }

  enemyAt(at) {
    for (const [uid, node] of Object.entries(this.enemyNodes)) {
      const box = centreIn(this.stage, node);
      if (at.x >= box.left && at.x <= box.left + box.w && at.y >= box.top && at.y <= box.top + box.h) {
        if (this.combat.enemies.find((enemy) => enemy.uid === uid)?.alive) return uid;
      }
    }
    return null;
  }

  clickCard(card) {
    const why = whyUnplayable(this.combat, card);
    if (why) { this.complain(card, why); return; }
    if (needsTarget(card)) {
      if (this.selected === card.uid) { this.play(card.uid, this.currentTarget()); return; }
      this.selected = card.uid;
      this.currentTarget();
      this.restyleHand();
      this.markTarget();
      for (const node of Object.values(this.enemyNodes)) node.classList.add('targetable');
      announce(`${CARDS[card.id].name} chosen. Click an enemy, or press Enter.`);
    } else {
      this.play(card.uid, null);
    }
  }

  complain(card, why) {
    const node = this.handNodes[card.uid];
    replayClass(node, 'shake');
    const at = centreIn(this.stage, node);
    floatNumber(this.stage, at.x, at.top + 20, why, 'status');
    if (why === 'Not enough energy') replayClass(this.energyNode, 'pulse');
  }

  key(event) {
    if (this.stage.querySelector('.overlay')) return;
    const c = this.combat;
    const k = event.key;
    if (k === 'e' || k === 'E') { event.preventDefault(); this.endTurn(); return; }
    if (k === 'd' || k === 'D') { showPile(this.stage, 'Your deck', this.run.deck.map((card) => ({ id: card.id, folded: false }))); return; }
    if (this.busy || c.phase !== 'player') return;
    if (/^[0-9]$/.test(k)) {
      const index = k === '0' ? 9 : Number(k) - 1;
      const card = c.hand[index];
      if (!card) return;
      if (this.selected === card.uid) { this.play(card.uid, this.currentTarget()); return; }
      this.clickCard(card);
      return;
    }
    const living = livingEnemies(c);
    if ((k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Tab') && this.selected) {
      event.preventDefault();
      const i = living.findIndex((enemy) => enemy.uid === this.currentTarget());
      const step = k === 'ArrowLeft' ? -1 : 1;
      this.target = living[(i + step + living.length) % living.length].uid;
      this.markTarget();
      return;
    }
    if ((k === 'Enter' || k === ' ') && this.selected) { event.preventDefault(); this.play(this.selected, this.currentTarget()); return; }
    if (k === 'Escape') { this.selected = null; this.restyleHand(); this.markTarget(); }
  }

  // ---------- actions ----------

  /** Plays a card: it flies to its target, its effects land, and it turns over into the discard pile. */
  async play(uid, targetUid) {
    if (this.busy) return;
    const c = this.combat;
    const card = c.hand.find((one) => one.uid === uid);
    if (!card) return;
    const why = whyUnplayable(c, card);
    if (why) { this.complain(card, why); return; }
    const node = this.handNodes[uid];
    const from = node ? centreIn(this.stage, node) : { left: 600, top: 580, w: CARD_W, h: 222, x: 680, y: 690 };
    const front = cardElement(card, { player: c.player, cost: costOf(c, card) });
    const wasFolded = card.folded;
    const def = CARDS[card.id];
    if (!playCard(c, uid, targetUid)) return;
    this.busy = true;
    this.selected = null;
    this.hovered = null;
    const events = c.events;
    c.events = [];
    const flips = def.folded && def.type !== 'power' && !faceOf({ id: card.id, folded: wasFolded }).tear;
    const back = flips ? cardElement({ id: card.id, folded: !wasFolded }) : null;
    const play = events.find((e) => e.k === 'play');
    const targetNode = play?.target ? this.enemyNodes[play.target]?.querySelector('.art') : this.playerNode;
    const to = targetNode ? centreIn(this.stage, targetNode) : { x: 640, y: 300 };
    const pile = this.discardNode ? centreIn(this.stage, this.discardNode) : { x: 1200, y: 730 };
    if (node) node.style.visibility = 'hidden';
    sound.play();
    const flight = flyPlayedCard(this.stage, front, back, from, def.type === 'attack' ? to : { x: from.x, y: from.y - 160 }, pile);
    await wait(def.type === 'attack' ? 250 : 160);
    if (def.type === 'attack') replayClass(this.playerNode, 'lunge-right');
    this.noteEvents(events);
    this.render();
    this.showEvents(events);
    if (flips) setTimeout(() => sound.flip(), 200);
    await flight;
    this.busy = false;
    this.render();
    this.afterAction();
  }

  async endTurn() {
    const c = this.combat;
    if (this.busy || c.phase !== 'player') return;
    const canStillPlay = c.hand.some((card) => !whyUnplayable(c, card));
    if (c.energy > 0 && canStillPlay && Date.now() > this.armedUntil) {
      this.armedUntil = Date.now() + 2600;
      this.render();
      setTimeout(() => { if (Date.now() >= this.armedUntil && !this.busy) this.render(); }, 2700);
      return;
    }
    this.armedUntil = 0;
    this.busy = true;
    this.selected = null;
    endPlayerTurn(c);
    this.flushEvents();
    banner(this.stage, 'Enemy turn', 'enemy');
    await wait(650);
    for (let i = 0; i < c.enemies.length; i += 1) {
      const enemy = c.enemies[i];
      if (!enemy.alive || c.phase !== 'enemy') continue;
      replayClass(this.enemyNodes[enemy.uid], 'lunge');
      await wait(170);
      enemyAct(c, i);
      this.flushEvents();
      await wait(520);
    }
    if (c.phase === 'enemy') {
      finishEnemyTurn(c);
      this.flushEvents();
      if (c.phase === 'player') {
        sound.turn();
        banner(this.stage, `Your turn · ${c.turn}`);
      }
    }
    this.busy = false;
    this.render();
    this.afterAction();
  }

  flushEvents() {
    const events = this.combat.events;
    this.combat.events = [];
    this.noteEvents(events);
    this.render();
    this.showEvents(events);
  }

  afterAction() {
    const c = this.combat;
    if (c.phase === 'won' || c.phase === 'lost') {
      this.busy = true;
      const won = c.phase === 'won';
      (won ? sound.win : sound.lose)();
      banner(this.stage, won ? 'The shelf is quiet' : 'The crane is torn apart', won ? '' : 'enemy');
      setTimeout(() => (won ? this.app.combatWon(this) : this.app.combatLost(this)), 1300);
    }
  }

  /** Marks the cards drawn or flipped and the enemies that died, before the redraw shows them. */
  noteEvents(events) {
    for (const event of events) {
      if (event.k === 'draw') for (const uid of event.uids) this.fresh.add(uid);
      if (event.k === 'flip') this.flipped.add(event.uid);
      if (event.k === 'death') this.dying.add(event.who);
    }
  }

  /** Floats the numbers for what just happened, staggered so a multi-hit reads as several hits. */
  showEvents(events, hold = false) {
    const stage = this.stage;
    const count = {};
    let drewSound = false;
    for (const event of events) {
      const node = event.who === 'player' ? this.playerNode : this.enemyNodes[event.who]?.querySelector('.art');
      const box = node ? centreIn(stage, node) : null;
      const n = (count[event.who] = (count[event.who] || 0) + 1);
      const delay = hold ? 0 : (n - 1) * 130;
      const later = (fn) => (delay ? setTimeout(fn, delay) : fn());
      switch (event.k) {
        case 'damage':
          if (!box) break;
          later(() => {
            if (event.amount > 0) floatNumber(stage, box.x + (n % 2 ? -14 : 18), box.y - 10, String(event.amount), event.burn ? 'heal' : '', hold);
            if (event.blocked > 0) floatNumber(stage, box.x + 40, box.y + 34, `${event.blocked} blocked`, 'blocked', hold);
            if (!hold) {
              replayClass(event.who === 'player' ? this.playerNode : this.enemyNodes[event.who], 'shake');
              (event.amount >= 12 ? sound.bigHit : event.amount > 0 ? sound.hit : sound.block)();
            }
          });
          break;
        case 'block':
          if (box) later(() => { floatNumber(stage, box.x - 30, box.y + 50, `+${event.amount} Block`, 'block', hold); if (!hold) sound.block(); });
          break;
        case 'status':
          if (box) later(() => { floatNumber(stage, box.x, box.y - 60, `${STATUS_NAMES[event.s]} +${event.n}`, 'status', hold); if (!hold) sound.debuff(); });
          break;
        case 'str':
          if (box) later(() => { floatNumber(stage, box.x, box.y - 60, `Strength +${event.n}`, 'status', hold); if (!hold) sound.buff(); });
          break;
        case 'heal':
          if (box && event.n > 0) floatNumber(stage, box.x, box.y, `+${event.n}`, 'heal', hold);
          break;
        case 'energy':
          replayClass(this.energyNode, 'pulse');
          break;
        case 'shuffle':
          if (this.drawNode) { const at = centreIn(stage, this.drawNode); floatNumber(stage, at.x + 30, at.y - 60, 'Shuffled', 'status', hold); }
          break;
        case 'addCard':
          if (this.discardNode) { const at = centreIn(stage, this.discardNode); floatNumber(stage, at.x - 40, at.y - 70, '+1 Crumple', 'status', hold); }
          break;
        case 'enemyMove': {
          const enemyNode = this.enemyNodes[event.who];
          if (enemyNode) { const at = centreIn(stage, enemyNode); floatNumber(stage, at.x, at.top + 20, event.label, 'status', hold); }
          break;
        }
        case 'draw':
          if (!drewSound && !hold) { sound.draw(); drewSound = true; }
          break;
        case 'power':
          if (!hold) sound.buff();
          break;
        default:
          break;
      }
    }
  }

  /** Screenshot scenes: pick a card and a target without playing, as a player hovering would. */
  pose({ select = null, target = null, hover = null } = {}) {
    this.selected = select;
    if (target) this.target = target;
    this.hovered = hover;
    this.render();
  }
}

function sortForView(cards) {
  return cards.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
}
