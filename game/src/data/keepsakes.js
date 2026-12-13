// Keepsakes: small objects the crane carries for the whole run, each with one rule the combat engine
// (rules/combat.js) checks at a named moment. The first is carried from the start.

export const KEEPSAKES = {
  bonefolder: { name: 'Bone Folder', text: 'The first card you play each combat costs 0.', glyph: 'bonefolder' },
  washi: { name: 'Washi Tape', text: 'Start each combat with 7 Block.', glyph: 'washi' },
  clip: { name: 'Brass Clip', text: 'Draw 2 extra cards on your first turn.', glyph: 'clip' },
  seal: { name: 'Wax Seal', text: 'Heal 5 HP after each combat.', glyph: 'seal' },
  thimble: { name: 'Thimble', text: 'Start each combat with 1 Strength.', glyph: 'thimble' },
  lens: { name: 'Reading Lens', text: 'Enemies start each combat with 1 Torn.', glyph: 'lens' },
  pin: { name: 'Push Pin', text: 'Whenever you shuffle your discard pile, gain 5 Block.', glyph: 'pin' },
};

export const STARTING_KEEPSAKE = 'bonefolder';

/** The keepsakes an elite, a treasure shelf or the Bindery can still give (never one you hold). */
export function keepsakePool(held) {
  return Object.keys(KEEPSAKES).filter((id) => id !== STARTING_KEEPSAKE && !held.includes(id));
}
