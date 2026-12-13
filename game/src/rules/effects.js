// The effect interpreter: damage, Block and statuses, shared by the crane's cards and the enemies'
// moves. Everything that happens is also pushed to `combat.events`, which the combat screen reads to
// float damage numbers, shake a target or flash a shield, so the rules never touch the page.

/** Damage after Strength, Damp (the attacker deals 25% less) and Torn (the defender takes 50% more). */
export function attackDamage(base, attacker, defender) {
  let value = base + (attacker ? attacker.str : 0);
  if (attacker && attacker.statuses.damp > 0) value = Math.floor(value * 0.75);
  if (defender && defender.statuses.torn > 0) value = Math.floor(value * 1.5);
  return Math.max(0, value);
}

/** Takes `amount` off Block first, then HP; returns the HP lost. */
export function dealDamage(combat, defender, amount) {
  const blocked = Math.min(defender.block, amount);
  defender.block -= blocked;
  const lost = Math.min(defender.hp, amount - blocked);
  defender.hp -= lost;
  combat.events.push({ k: 'damage', who: defender.uid, amount: lost, blocked });
  combat.stats.damageTo[defender.uid === 'player' ? 'player' : 'enemies'] += lost;
  if (defender.hp <= 0 && defender.uid !== 'player') {
    defender.alive = false;
    combat.events.push({ k: 'death', who: defender.uid });
  }
  return lost;
}

export function gainBlock(combat, who, amount) {
  if (amount <= 0) return;
  who.block += amount;
  combat.events.push({ k: 'block', who: who.uid, amount });
}

export function applyStatus(combat, who, status, amount) {
  who.statuses[status] = (who.statuses[status] || 0) + amount;
  combat.events.push({ k: 'status', who: who.uid, s: status, n: amount });
}

export function gainStrength(combat, who, amount) {
  who.str += amount;
  combat.events.push({ k: 'str', who: who.uid, n: amount });
}

export function livingEnemies(combat) {
  return combat.enemies.filter((enemy) => enemy.alive);
}

/** One hit, or `times` hits, from `attacker` on each of `targets`; stops on a target once it falls. */
function strike(combat, attacker, targets, base, times = 1) {
  for (const target of targets) {
    for (let i = 0; i < times && target.hp > 0; i += 1) {
      dealDamage(combat, target, attackDamage(base, attacker, target));
    }
  }
}

/**
 * Resolves one card face's effects for the crane. `target` is the chosen enemy (or null), `hooks`
 * the combat engine's draw/flip helpers so this file needs no deck handling of its own.
 */
export function resolveCardEffects(combat, fx, target, hooks) {
  const player = combat.player;
  for (const effect of fx) {
    const targets = effect.all ? livingEnemies(combat) : target && target.alive ? [target] : [];
    switch (effect.t) {
      case 'hit': {
        for (const one of targets) {
          const base = effect.n + (effect.bonusTorn && one.statuses.torn > 0 ? effect.bonusTorn : 0);
          strike(combat, player, [one], base, effect.times || 1);
        }
        break;
      }
      case 'hitBlock':
        strike(combat, player, targets, player.block - player.str);
        break;
      case 'hitPerFolded':
        strike(combat, player, targets, effect.n * combat.hand.filter((card) => card.folded).length);
        break;
      case 'block':
        gainBlock(combat, player, effect.n);
        break;
      case 'doubleBlock':
        gainBlock(combat, player, player.block);
        break;
      case 'draw':
        hooks.draw(effect.n);
        break;
      case 'energy':
        combat.energy += effect.n;
        combat.events.push({ k: 'energy', n: effect.n });
        break;
      case 'str':
        gainStrength(combat, player, effect.n);
        break;
      case 'heal': {
        const healed = Math.min(effect.n, player.maxHp - player.hp);
        player.hp += healed;
        combat.events.push({ k: 'heal', who: 'player', n: healed });
        break;
      }
      case 'status':
        for (const one of targets) applyStatus(combat, one, effect.s, effect.n);
        break;
      case 'flipHand':
        for (const card of [...combat.hand]) hooks.flip(card);
        break;
      default:
        throw new Error(`unknown card effect ${effect.t}`);
    }
  }
}

/** Resolves an enemy's move on the crane (or on itself, for Block and Strength). */
export function resolveEnemyMove(combat, enemy, move, hooks) {
  const player = combat.player;
  for (const effect of move.fx) {
    switch (effect.t) {
      case 'hit':
        strike(combat, enemy, [player], effect.n, effect.times || 1);
        break;
      case 'block':
        gainBlock(combat, enemy, effect.n);
        break;
      case 'str':
        gainStrength(combat, enemy, effect.n);
        break;
      case 'status':
        applyStatus(combat, player, effect.s, effect.n);
        break;
      case 'addCard':
        for (let i = 0; i < effect.n; i += 1) hooks.addToDiscard(effect.id);
        break;
      default:
        throw new Error(`unknown enemy effect ${effect.t}`);
    }
    if (player.hp <= 0) return;
  }
}
