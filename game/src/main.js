// FOLDWORK starts here: scales the 1280x800 stage to the window and runs the flow of a run, from the
// title through the map, the rooms and the fights to the end of the run. ?seed=N fixes the run's
// seed; ?shot=… opens a screenshot scene (src/shots.js) instead.

import { EVENTS } from './data/events.js';
import { ENEMIES } from './data/enemies.js';
import { startCombat } from './rules/combat.js';
import { encounterFor, enterRoom, isFightRoom, loseCombat, newRun, shopStock, winCombat } from './rules/run.js';
import { seedFromQuery } from './rules/rng.js';
import { toggleMute, unlockAudio } from './audio/sound.js';
import { CombatScreen } from './ui/combatScreen.js';
import { EndScreen } from './ui/endScreen.js';
import { MapScreen } from './ui/mapScreen.js';
import { EventScreen, RestScreen, RewardScreen, ShopScreen, TreasureScreen } from './ui/roomScreens.js';
import { TitleScreen } from './ui/titleScreen.js';
import { announce } from './ui/dom.js';
import { hideTooltip } from './ui/tooltip.js';

export class App {
  constructor(stage, { still = false } = {}) {
    this.stage = stage;
    this.still = still;
    this.screen = null;
    this.run = null;
    this.room = null;
  }

  show(screen) {
    hideTooltip();
    if (this.screen) this.screen.unmount();
    this.screen = screen;
    screen.mount(this.stage);
  }

  title() {
    this.show(new TitleScreen(this));
  }

  newRun(seed = seedFromQuery(location.search) + (this.run ? this.run.seed + 1 : 0)) {
    this.run = newRun(seed);
    announce(`New run, seed ${seed}. Choose a room on the map.`);
    this.showMap();
  }

  showMap() {
    if (this.run.outcome) { this.show(new EndScreen(this, this.run)); return; }
    this.show(new MapScreen(this, this.run));
  }

  /** Walks into a room and opens its screen. */
  enterRoom(roomId) {
    const run = this.run;
    const room = enterRoom(run, roomId);
    this.room = room;
    announce(`Floor ${run.floor}: ${room.type}.`);
    if (isFightRoom(room)) {
      const combat = startCombat(run, encounterFor(run, room), run.rng, room.row);
      this.show(new CombatScreen(this, run, room, combat));
    } else if (room.type === 'rest') this.show(new RestScreen(this, run));
    else if (room.type === 'shop') this.show(new ShopScreen(this, run, shopStock(run)));
    else if (room.type === 'event') this.show(new EventScreen(this, run, run.rng.pick(EVENTS)));
    else this.show(new TreasureScreen(this, run));
  }

  combatWon(screen) {
    const spoils = winCombat(this.run, screen.combat, screen.room);
    if (this.run.outcome) { this.show(new EndScreen(this, this.run)); return; }
    this.show(new RewardScreen(this, this.run, spoils));
  }

  combatLost(screen) {
    loseCombat(this.run, screen.combat);
    const killer = screen.combat.enemies.find((enemy) => enemy.alive) || screen.combat.enemies[0];
    const end = new EndScreen(this, this.run, ENEMIES[killer.id].art);
    end.killerName = killer.name;
    this.show(end);
  }
}

function fitStage(stage) {
  const k = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${k})`;
}

const stage = document.getElementById('stage');
fitStage(stage);
window.addEventListener('resize', () => fitStage(stage));

const params = new URLSearchParams(location.search);
if (params.get('shot')) {
  const { playShot } = await import('./shots.js');
  playShot(new App(stage, { still: true }), params.get('shot'), seedFromQuery(location.search));
} else {
  const app = new App(stage);
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.key === 'm' || event.key === 'M') announce(toggleMute() ? 'Sound off' : 'Sound on');
  });
  app.title();
}
