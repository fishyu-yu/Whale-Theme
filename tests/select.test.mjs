import test from 'node:test';
import assert from 'node:assert/strict';

// motion.mjs only needs this browser capability during module initialization.
globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
const { nextSelectableIndex, findSelectText, selectMenuPlacement } = await import('../src/select.mjs');
const option = (label, extra = {}) => ({ label, disabled: false, hidden: false, ...extra });

test('keyboard navigation skips disabled, hidden and disabled optgroup choices', () => {
  const options = [option('A'), option('B', { disabled: true }), option('C', { hidden: true }), option('D', { parentElement: { tagName: 'OPTGROUP', disabled: true } }), option('E')];
  assert.equal(nextSelectableIndex(options, 0), 4);
  assert.equal(nextSelectableIndex(options, 4), 0);
  assert.equal(nextSelectableIndex(options, 0, -1), 4);
  assert.equal(nextSelectableIndex(options, -1, 1, false), 0);
  assert.equal(nextSelectableIndex(options, options.length, -1, false), 4);
});
test('no enabled choices produces no active descendant', () => {
  assert.equal(nextSelectableIndex([], -1), -1);
  assert.equal(nextSelectableIndex([option('A', { disabled: true })], -1), -1);
  assert.equal(findSelectText([option('A', { hidden: true })], 'a'), -1);
});
test('typeahead cycles duplicate initials and preserves case-insensitive matching', () => {
  const options = [option('  Gmail  '), option('Google Workspace'), option('Outlook'), option('Global', { disabled: true })];
  assert.equal(findSelectText(options, 'g', 0), 1);
  assert.equal(findSelectText(options, 'g', 1), 0);
  assert.equal(findSelectText(options, 'OUT', 0), 2);
  assert.equal(findSelectText(options, 'qq'), -1);
});
test('mobile menus stay within the viewport and open above near the bottom', () => {
  const placement = selectMenuPlacement({ left: 260, top: 690, bottom: 734, width: 100 }, { width: 390, height: 760 }, 240);
  assert.equal(placement.placement, 'top');
  assert.ok(placement.left >= 8);
  assert.ok(placement.left + placement.width <= 382);
  assert.ok(placement.top >= 8);
  assert.ok(placement.top + Math.min(240, placement.maxHeight) <= 684);
});
test('menus track the visual viewport while the mobile keyboard is visible', () => {
  const placement = selectMenuPlacement({ left: 20, top: 310, bottom: 350, width: 330 }, { width: 390, height: 420, top: 100, left: 0 }, 400);
  assert.equal(placement.placement, 'bottom');
  assert.equal(placement.maxHeight, 156);
  assert.equal(placement.width, 330);
  assert.equal(placement.top, 356);
});
