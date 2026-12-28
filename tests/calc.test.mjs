// Run with: npm test   (or: node --test tests/)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { makeCalc } from './harness.mjs';
import { readFileSync } from 'node:fs';

const MINUS = '−'; // the display uses a real minus sign, not a hyphen

// Types a sum one character per key, e.g. "12+3×4=", and returns what the display shows
const typed = s => makeCalc().type(s).display;
// Presses keys given as a space-separated list, e.g. "fn:sin 3 0 =", in scientific mode
const sci = (keys, setup) => {
  const c = makeCalc();
  c.raw.setMode('sci');
  if (setup) setup(c);
  return c.keys(keys.split(' '));
};

describe('basic sums', () => {
  const cases = [
    ['12+3×4=', '24'],          // × before +
    ['10-4-3=', '3'],           // left to right
    ['8÷4÷2=', '1'],
    ['0.1+0.2=', '0.3'],        // no 0.30000000000000004
    ['0.1×3=', '0.3'],
    ['1÷3=', '0.333333333333'], // 12 significant digits
    ['2÷3=', '0.666666666667'],
    ['.5+.5=', '1'],            // a leading point means 0.
    ['1234567=', '1,234,567'],
    ['1234×1000=', '1,234,000'],
  ];
  for (const [input, want] of cases) test(input, () => assert.equal(typed(input), want));

  test('a leading minus makes a negative number', () => assert.equal(typed('-5+2='), `${MINUS}3`));
  test('changing the operator replaces it: 5 + × 3 = 15', () => assert.equal(typed('5+×3='), '15'));
  test('a trailing operator is dropped on =', () => assert.equal(typed('5+='), '5'));
  test('a second decimal point is ignored', () => assert.equal(typed('1..5'), '1.5'));
  test('numbers stop at 15 digits', () => assert.equal(typed('1'.repeat(16)), '111,111,111,111,111'));
});

describe('percent', () => {
  test('50 + 10% = 55 (adds 10% of 50)', () => assert.equal(typed('50+10%='), '55'));
  test('50 − 10% = 45', () => assert.equal(typed('50-10%='), '45'));
  test('200 × 10% = 20', () => assert.equal(typed('200×10%='), '20'));
  test('10% on its own is 0.1', () => assert.equal(typed('10%='), '0.1'));
});

describe('errors', () => {
  test('dividing by zero says so, and keeps the sum', () => {
    const c = makeCalc().type('5÷0=');
    assert.equal(c.preview, "Can't divide by 0");
    assert.ok(c.previewIsError);
    assert.equal(c.display, '5 ÷ 0');
  });
  test('a typed −0 is a real zero, not a minus still waiting for its number', () => {
    assert.equal(makeCalc().type('5÷-0=').preview, "Can't divide by 0");
    assert.equal(sci('( - 0 ) op:^ - 1 =').preview, "Can't divide by 0");
    assert.equal(sci('( - 0 ) =').display, '0');
    assert.equal(typed('-0.5+1='), '0.5');
    assert.equal(typed('-05='), `${MINUS}5`);
  });
  test('the error shows while typing, before =', () => {
    assert.equal(makeCalc().type('5÷0').preview, "Can't divide by 0");
  });
  test('huge numbers switch to e notation', () => {
    assert.equal(typed('999999999999999×999999999999999='), '1e30');
  });
});

describe('editing', () => {
  test('± flips the sign of the number being typed', () => {
    assert.equal(makeCalc().keys('5', 'neg', '×', '2', '=').display, `${MINUS}10`);
  });
  test('backspace removes the last digit', () => assert.equal(makeCalc().type('123').keys('back').display, '12'));
  test('backspace after a result clears everything', () => {
    assert.equal(makeCalc().type('2+3=').keys('back').display, '0');
  });
  test('AC clears everything', () => assert.equal(makeCalc().type('2+3').keys('clear').display, '0'));
  test('an operator after a result carries on from it', () => assert.equal(typed('2+3=×4='), '20'));
  test('a digit after a result starts a new sum', () => assert.equal(typed('2+3=7'), '7'));
  test('the live answer shows while typing', () => assert.equal(makeCalc().type('12+3').preview, '= 15'));
  test('no live answer for a single number', () => assert.equal(makeCalc().type('12+').preview, ''));
});

describe('scientific', () => {
  const cases = [
    ['fn:sin 3 0 =', '0.5'],
    ['fn:sin 1 8 0 =', '0'],         // not 1.2e-16
    ['fn:cos 6 0 =', '0.5'],
    ['fn:tan 4 5 =', '1'],
    ['fn:asin 1 =', '90'],
    ['fn:sqrt 1 6 =', '4'],
    ['fn:cbrt - 8 =', `${MINUS}2`],
    ['2 op:^ 3 op:^ 2 =', '512'],    // right to left: 2^9
    ['8 op:yroot 3 =', '2'],
    ['- 8 op:yroot 3 =', `${MINUS}2`],
    ['5 post:! =', '120'],
    ['7 post:² =', '49'],
    ['3 post:³ =', '27'],
    ['4 post:⁻¹ =', '0.25'],
    ['2 + 3 post:² =', '11'],        // the square binds tighter than +
    ['2 const:π =', '6.28318530718'],
    ['3 ( 4 + 1 ) =', '15'],         // side by side means multiply
    ['( 2 + 3 × 4 =', '14'],         // open brackets close themselves
    ['fn:ln const:e =', '1'],
    ['fn:log 1 0 0 0 =', '3'],
    ['fn:exp 0 =', '1'],
    ['fn:pow10 3 =', '1,000'],
    ['1 7 0 post:! =', '7.25741562e306'],
  ];
  for (const [keys, want] of cases) test(keys, () => assert.equal(sci(keys).display, want));

  const errors = [
    ['fn:tan 9 0 =', 'Not defined'],
    ['fn:asin 2 =', 'Not defined'],
    ['fn:sqrt - 4 =', 'Not defined'],
    ['fn:log 0 =', 'Not defined'],
    ['3 . 5 post:! =', 'Not defined'],
    ['1 7 1 post:! =', 'Number too large'],
    ['1 0 op:^ 4 0 0 =', 'Number too large'],
    ['0 post:⁻¹ =', "Can't divide by 0"],
  ];
  for (const [keys, want] of errors) test(`${keys} → ${want}`, () => assert.equal(sci(keys).preview, want));

  test('radians: sin π = 0', () => assert.equal(sci('angle fn:sin const:π =').display, '0'));
  test('radians: sin(π/2) = 1', () => assert.equal(sci('angle fn:sin const:π ÷ 2 =').display, '1'));
  test('Ans reuses the last answer', () => assert.equal(sci('2 + 3 = clear ans + 1 =').display, '6'));
  test('an unclosed bracket shows as a ghost', () => assert.equal(sci('( 2 + 3').display, '(2 + 3)'));
});

describe('numerals', () => {
  const show = (id, s) => {
    const c = makeCalc();
    c.raw.applyNumerals(id);
    return c.type(s).display;
  };
  test('Devanagari uses lakh grouping', () => assert.equal(show('deva', '1234567='), '१२,३४,५६७'));
  test('Bengali with a decimal', () => assert.equal(show('beng', '12345.5='), '১২,৩৪৫.৫'));
  test('Urdu digits use their own separators', () => assert.equal(show('arabext', '1234.5='), '۱٬۲۳۴٫۵'));
  test('digit sets only change the display, not the maths', () => {
    assert.equal(show('deva', '12+3×4='), '२४');
  });
  test('Roman numerals show under a whole-number answer', () => {
    const c = makeCalc();
    c.raw.setRoman(true);
    assert.equal(c.type('1990+34=').preview, 'MMXXIV');
  });
  test('no Roman numeral above 3,999', () => {
    const c = makeCalc();
    c.raw.setRoman(true);
    assert.equal(c.type('2000+2000=').preview, '');
  });
});

describe('saved in the browser', () => {
  test('each answer goes into history', () => {
    const c = makeCalc().type('12+3×4=');
    const history = JSON.parse(c.storage.get('calculator-history'));
    assert.equal(history[0].result, '24');
  });
  test('the mode and angle are remembered', () => {
    const c = makeCalc();
    c.raw.setMode('sci');
    c.keys('angle');
    assert.deepEqual(JSON.parse(c.storage.get('calculator-mode')), { mode: 'sci', angle: 'rad' });
  });
});

describe('decimal comma', () => {
  const show = (s, id) => {
    const c = makeCalc();
    if (id) c.raw.applyNumerals(id);
    c.raw.setComma(true);
    return c.type(s).display;
  };
  test('swaps the decimal point and grouping', () => assert.equal(show('1234.5='), '1.234,5'));
  test('applies to the live answer too', () => {
    const c = makeCalc();
    c.raw.setComma(true);
    assert.equal(c.type('1000.5+1').preview, '= 1.001,5');
  });
  test('works with Indian grouping', () => assert.equal(show('1234567.25=', 'deva'), '१२.३४.५६७,२५'));
  test('leaves Urdu separators alone', () => assert.equal(show('1234.5=', 'arabext'), '۱٬۲۳۴٫۵'));
  test('e notation uses the comma too', () => assert.equal(show('1234567890123×1000000000000='), '1,23456789e24'));
  test('only the display changes, not the maths', () => assert.equal(show('0.1+0.2='), '0,3'));
  test('the setting is remembered', () => {
    const c = makeCalc();
    c.raw.setComma(true);
    assert.equal(JSON.parse(c.storage.get('calculator-numerals')).comma, true);
  });
  test("in a box, Urdu's own decimal sign is never taken for grouping", () => {
    const c = makeCalc(), read = c.raw.fin.parseIn;
    for (const on of [false, true]) {
      c.raw.setComma(on);
      assert.equal(read('۸٫۱۲۵'), 8.125); assert.equal(read('۱٬۲۳۴٫۵'), 1234.5); assert.equal(read('۶۰٬۰۰۰'), 60000);
    }
  });
});

describe('memory', () => {
  const sciCalc = () => { const c = makeCalc(); c.raw.setMode('sci'); return c; };

  test('M+ stores the answer, MR recalls it', () => {
    const c = sciCalc().type('2+3').keys('m+', 'clear', '1', '0', '+', 'mr', '=');
    assert.equal(c.display, '15');
  });
  test('M+ works out the sum first, like =', () => {
    const c = sciCalc().type('2+3').keys('m+');
    assert.equal(c.display, '5');
    assert.equal(c.state.memory, 5);
  });
  test('M+ and M− add up', () => {
    const c = sciCalc().type('10').keys('m+').type('4').keys('m-').type('1').keys('m+');
    assert.equal(c.state.memory, 7);
  });
  test('a digit after M+ starts a new number', () => {
    assert.equal(sciCalc().type('5').keys('m+').type('3').display, '3');
  });
  test('MR after a number multiplies, like Ans', () => {
    assert.equal(sciCalc().type('4').keys('m+', 'clear').type('3').keys('mr', '=').display, '12');
  });
  test('memory going back to zero empties it', () => {
    assert.equal(sciCalc().type('5').keys('m+', 'm-').state.memory, null);
  });
  test('MC empties memory', () => assert.equal(sciCalc().type('5').keys('m+', 'mc').state.memory, null));
  test('MR with nothing stored does nothing', () => assert.equal(sciCalc().keys('mr').display, '0'));
  test('M+ on a sum with an error stores nothing', () => {
    const c = sciCalc().type('5÷0').keys('m+');
    assert.equal(c.state.memory, null);
    assert.equal(c.preview, "Can't divide by 0");
  });
  test('M+ on a lone bracket stores nothing', () => assert.equal(sciCalc().keys('(', 'm+').state.memory, null));
  test('memory adds without float errors', () => {
    assert.equal(sciCalc().type('0.1').keys('m+').type('0.2').keys('m+').state.memory, 0.3);
  });
  test('memory is remembered', () => {
    const c = sciCalc().type('42').keys('m+');
    assert.equal(c.storage.get('calculator-memory'), '42');
  });
});

describe('lakhs and crores', () => {
  const show = (s, setup) => {
    const c = makeCalc();
    c.raw.setLakh(true);
    if (setup) setup(c.raw);
    return c.type(s).display;
  };
  test('off by default: groups in thousands', () => assert.equal(typed('1234567='), '1,234,567'));
  test('groups Western digits in lakhs', () => assert.equal(show('1234567='), '12,34,567'));
  test('a crore', () => assert.equal(show('100000000='), '10,00,00,000'));
  test('small numbers are unchanged', () => assert.equal(show('12345='), '12,345'));
  test('decimals and negatives', () => assert.equal(show('-1234567.89='), `${MINUS}12,34,567.89`));
  test('works with the decimal comma', () => assert.equal(show('1234567.5=', r => r.setComma(true)), '12.34.567,5'));
  test('applies to the live answer', () => {
    const c = makeCalc();
    c.raw.setLakh(true);
    c.raw.setWords(false);
    assert.equal(c.type('1000000+234567').preview, '= 12,34,567');
  });
  test('Indian scripts group in lakhs either way', () => {
    const c = makeCalc();
    c.raw.applyNumerals('deva');
    assert.equal(c.type('1234567=').display, '१२,३४,५६७');
  });
  test('the setting is remembered', () => {
    const c = makeCalc();
    c.raw.setLakh(true);
    assert.equal(JSON.parse(c.storage.get('calculator-numerals')).lakh, true);
  });
});

describe('minus signs and powers', () => {
  // As in maths books, a minus sign in front applies after the power: −2² = −(2²)
  const cases = [
    ['- 2 post:² =', `${MINUS}4`],
    ['( - 2 ) post:² =', '4'],               // brackets keep the minus with the number
    ['- 2 op:^ 2 =', `${MINUS}4`],
    ['- 2 post:³ =', `${MINUS}8`],
    ['- 3 post:! =', `${MINUS}6`],
    ['- 8 op:^ ( 1 ÷ 3 ) =', `${MINUS}2`],   // a real cube root, no longer "Not defined"
    ['- 8 op:yroot 3 =', `${MINUS}2`],
    ['2 × neg 3 post:² =', `${MINUS}18`],       // 2 × −(3²)
    ['2 op:^ - 2 =', '0.25'],                // minus after ^ starts a negative power
    ['2 op:^ - 3 post:² =', '0.001953125'],  // 2^−(3²) = 2^−9
    ['- 5 0 post:% =', `${MINUS}0.5`],
    ['neg 2 post:² =', `${MINUS}4`],
  ];
  for (const [keys, want] of cases) test(keys, () => assert.equal(sci(keys).display, want));

  test('squaring a negative answer squares all of it: −3 then x² is 9', () => {
    const c = sci('3 - 6 = post:²');
    assert.equal(c.display, `(${MINUS}3)²`);
    assert.equal(c.keys('=').display, '9');
  });
  test('a negative answer raised to a power keeps its sign inside', () => assert.equal(sci('3 - 6 = op:^ 2 =').display, '9'));
  test('a negative answer still adds normally', () => assert.equal(sci('3 - 6 = + 1 =').display, `${MINUS}2`));
  test('a negative Ans goes in brackets', () => assert.equal(sci('5 - 8 = 4 + ans').display, `4 + (${MINUS}3)`));
  test('a negative memory squares as a whole', () => assert.equal(sci('5 - 8 = m+ clear 2 + mr post:² =').display, '11'));
});

describe('big numbers', () => {
  test('beyond 15 digits the answer is shown in e-notation, not false digits',
    () => assert.equal(typed('99999999×99999999='), `9.9999998e15`));
  test('13-digit answers keep every digit', () => assert.equal(typed('1234567890123+1='), '1,234,567,890,124'));
  test('and their decimals', () => assert.equal(typed('1234567890123.45+1='), '1,234,567,890,124.45'));
  test('15-digit answers are still shown in full', () => assert.equal(typed('99999999999999+1='), '100,000,000,000,000'));
  test('floating-point noise is still hidden at large sizes', () => assert.equal(typed('1000000000000×1.1='), '1,100,000,000,000'));
});

describe('big numbers in words', () => {
  const answer = (s, setup) => { const c = makeCalc(); if (setup) setup(c.raw); return c.type(s).preview; };
  const lakhs = r => r.setLakh(true);

  test('under an answer, in crores with lakh grouping', () => assert.equal(answer('340000×375=', lakhs), '12.75 crore'));
  test('in millions without', () => assert.equal(answer('340000×375=', null), '127.5 million'));
  test('≈ when the words are rounded', () => assert.equal(answer('1234567=', lakhs), '≈ 12.35 lakh'));
  test('while typing a single number, to count the zeros for you', () => {
    const c = makeCalc(); c.raw.setLakh(true);
    assert.equal(c.type('25000000').preview, '2.5 crore');
  });
  test('beside the live answer while typing a sum', () => {
    const c = makeCalc(); c.raw.setLakh(true);
    assert.equal(c.type('2×5000000').preview, '= 1,00,00,000 · 1 crore');
  });
  const cases = [
    ['100000=', lakhs, '1 lakh'],
    ['99999=', lakhs, ''],                          // below 1 lakh: commas are enough
    ['9999600=', lakhs, '≈ 1 crore'],               // rounds up to the next unit, not "100 lakh"
    ['150000×10000000=', lakhs, '1.5 lakh crore'],  // as budgets are reported
    ['-25000000=', lakhs, `${MINUS}2.5 crore`],
    ['999999=', null, ''],                          // below 1 million
    ['3200000=', null, '3.2 million'],
    ['7500000000=', null, '7.5 billion'],
    ['2000000000000=', null, '2 trillion'],
    ['99999999×99999999=', null, '≈ 10 quadrillion'],
    ['1234567.5=', r => { r.setLakh(true); r.setComma(true); }, '≈ 12,35 lakh'],
  ];
  for (const [s, setup, want] of cases) test(s, () => assert.equal(answer(s, setup), want));
  describe('in Indian scripts, the unit is in the script\'s language', () => {
    const script = id => r => r.applyNumerals(id);
    const cases = [
      ['deva', '25000000=', '२.५ करोड़'],
      ['deva', '450000=', '४.५ लाख'],
      ['deva', '150000×10000000=', '१.५ लाख करोड़'],
      ['beng', '25000000=', '২.৫ কোটি'],
      ['gujr', '25000000=', '૨.૫ કરોડ'],
      ['guru', '25000000=', '੨.੫ ਕਰੋੜ'],
      ['knda', '25000000=', '೨.೫ ಕೋಟಿ'],
      ['orya', '25000000=', '୨.୫ କୋଟି'],
      ['mlym', '25000000=', '൨.൫ കോടി'],
      ['taml', '25000000=', '௨.௫ கோடி'],
      ['telu', '10000000=', '౧ కోటి'],             // Telugu: one crore is singular
      ['telu', '25000000=', '౨.౫ కోట్లు'],          // and the plural after any other number
      ['telu', '450000=', '౪.౫ లక్షలు'],
      ['deva', '1234567=', '≈ १२.३५ लाख'],
      ['deva', '-25000000=', `${MINUS}२.५ करोड़`],
    ];
    for (const [id, s, want] of cases) test(`${id}: ${s}`, () => assert.equal(answer(s, script(id)), want));
  });
  test('Western digits with lakh grouping keep English words', () => assert.equal(answer('25000000=', lakhs), '2.5 crore'));
  test('English keeps Western units', () => assert.equal(answer('3200000=', r => r.applyNumerals('latn')), '3.2 million'));
  test('Hindi with Western digits: Hindi words, lakh grouping', () => assert.equal(answer('25000000=', r => r.setLanguage('hi', false)), '2.5 करोड़'));
  test('Marathi: कोटी', () => assert.equal(answer('25000000=', r => r.setLanguage('mr', true)), '२.५ कोटी'));
  test('a screen reader hears the words too', () => {
    const c = makeCalc(); c.raw.setLakh(true);
    assert.equal(c.type('1234567+0=').announced, '12,34,567, about 12.35 lakh');
  });
  test('can be turned off, and that is remembered', () => {
    const c = makeCalc(); c.raw.setWords(false);
    assert.equal(c.type('25000000=').preview, '');
    assert.equal(JSON.parse(c.storage.get('calculator-numerals')).words, false);
  });
});

describe('tape of recent sums (shown in landscape)', () => {
  // Each entry is <li><button><span class="e">sum =</span><span class="r">answer</span></button></li>
  const tape = c => getTape(c);
  const getTape = c => c.tapeEl.children.map(li => {
    const [e, r] = li.children[0].children;
    return `${e.textContent} ${r.textContent}`;
  });
  const withTape = () => { const c = makeCalc(); c.tapeEl = c.el('tape'); return c; };

  test('lists earlier sums, newest first, leaving out the one already above the number', () => {
    const c = withTape();
    c.type('2+3=').keys('clear').type('10×4=').keys('clear').type('9-1=');
    assert.deepEqual(tape(c), ['10 × 4 = 40', '2 + 3 = 5']);
  });
  test('after AC, the last sum moves onto the tape', () => {
    const c = withTape();
    c.type('2+3=').keys('clear');
    assert.deepEqual(tape(c), ['2 + 3 = 5']);
  });
  test('is empty with no history', () => assert.deepEqual(tape(withTape()), []));
  test('follows the digit set', () => {
    const c = withTape();
    c.type('1000+234=').keys('clear');
    c.raw.applyNumerals('deva');
    assert.deepEqual(tape(c), ['१,००० + २३४ = १,२३४']);
  });
  test('keeps at most 12', () => {
    const c = withTape();
    for (let n = 1; n <= 15; n++) c.type(`${n}+1=`).keys('clear');
    assert.equal(tape(c).length, 12);
  });
});

describe('a minus in front of brackets, functions, π and Ans', () => {
  // A minus typed before something other than a digit used to become "−0", so −(2 + 3) was 0
  const cases = [
    ['- ( 2 + 3 ) =', `${MINUS}5`],
    ['- fn:sin 3 0 ) =', `${MINUS}0.5`],
    ['- const:π =', `${MINUS}3.14159265359`],
    ['2 op:^ - ( 1 + 2 ) =', '0.125'],
    ['- ( 2 ) post:² =', `${MINUS}4`],         // like −2², the minus applies last
    ['2 × ( - fn:sin 3 0 ) ) =', `${MINUS}1`],
    ['neg ( 2 + 3 ) =', `${MINUS}5`],
    ['3 × - 5 =', `${MINUS}15`],               // minus after × or ÷ starts a negative number
    ['3 ÷ - 2 =', `${MINUS}1.5`],
    ['3 × - + 2 =', '5'],                      // another operator replaces both: 3 + 2
    ['5 + × 3 =', '15'],                       // other operators still replace each other
    ['fn:sin 3 0 ) neg =', `${MINUS}0.5`],     // ± after a bracket puts the minus on it
    ['( 2 + 3 ) neg neg =', '5'],
    ['neg neg 5 =', '5'],
  ];
  for (const [keys, want] of cases) test(keys, () => assert.equal(sci(keys).display, want));

  test('the display shows the minus on the bracket', () => assert.equal(sci('- ( 2 + 3').display, `${MINUS}(2 + 3)`));
  test('− then Ans', () => assert.equal(sci('2 + 3 = clear - ans =').display, `${MINUS}5`));
  test('− then a negative Ans makes it positive', () => assert.equal(sci('0 - 5 = clear - ans =').display, '5'));
  test('backspace on −( leaves the minus', () => assert.equal(sci('- ( back 4 =').display, `${MINUS}4`));
});

describe('numbers from Ans, memory and Rand', () => {
  test('a digit after MR multiplies instead of joining on', () => assert.equal(sci('5 m+ clear mr 2 =').display, '10'));
  test('a digit after Ans multiplies', () => assert.equal(sci('2 + 3 = clear ans 2 =').display, '10'));
  test('± on a negative memory value takes off the minus and brackets', () => assert.equal(sci('- 5 m+ clear mr neg').display, '5'));
  test('backspace removes the whole recalled number', () => assert.equal(sci('5 m+ clear 1 + mr back').display, '1 + '));
});

describe('= on a number on its own', () => {
  test('a new digit starts a new number', () => assert.equal(typed('5=3'), '3'));
  test('it becomes Ans', () => assert.equal(sci('7 = clear ans').display, '7'));
  test('Roman numerals show', () => {
    const c = makeCalc(); c.raw.setRoman(true); c.type('2026=');
    assert.equal(c.preview, 'MMXXVI');
  });
  test('screen readers hear it', () => assert.equal(makeCalc().type('5+=').announced, '5'));
  test("it isn't added to history", () => assert.equal(makeCalc().type('5=').storage.get('calculator-history'), undefined));
});

describe('decimals on big numbers', () => {
  const cases = [
    ['123456789012+0.45=', '123,456,789,012.45'],
    ['999999999999+0.6=', '999,999,999,999.6'],
    ['12345678901.25+1=', '12,345,678,902.25'],
    ['0.1+0.2=', '0.3'],                         // small numbers still hide floating-point noise
    ['1÷3=', '0.333333333333'],
  ];
  for (const [input, want] of cases) test(input, () => assert.equal(typed(input), want));
});

describe('powers and trig edge cases', () => {
  const cases = [
    ['( - 8 ) op:^ ( 1 ÷ 3 ) =', `${MINUS}2`],   // an odd root of a negative
    ['0 - 8 = op:^ ( 1 ÷ 3 ) =', `${MINUS}2`],   // the same with a negative answer
    ['( - 8 ) op:^ ( 2 ÷ 3 ) =', '4'],
    ['( - 3 2 ) op:^ 0 . 2 =', `${MINUS}2`],
    ['fn:sin 3 6 0 0 0 0 0 0 ) =', '0'],         // 100,000 whole turns
    ['fn:cos 3 6 0 0 0 0 0 0 0 ) =', '1'],
    ['fn:sin - 9 0 ) =', `${MINUS}1`],
    ['angle fn:sin 1 ÷ 1 0 op:^ 1 3 ) =', '1e−13'], // a tiny angle in radians keeps its sine
    ['angle fn:sin const:π ) =', '0'],
  ];
  for (const [keys, want] of cases) test(keys, () => assert.equal(sci(keys).display, want));
  const errors = [
    ['( - 8 ) op:^ 0 . 5 =', 'Not defined'],     // an even root of a negative
    ['fn:tan 9 0 0 0 0 0 0 9 0 ) =', 'Not defined'], // tan 90° after many turns
    ['0 op:^ - 1 =', "Can't divide by 0"],
  ];
  for (const [keys, want] of errors) test(keys, () => assert.equal(sci(keys).preview, want));
});

describe('history saved by an older or damaged copy', () => {
  const load = h => makeCalc({ saved: { 'calculator-history': JSON.stringify(h) } });
  const bad = [
    [{ result: 123 }],                                          // a number, not text
    [{ result: '5', tokens: [{ t: '(', fn: 'bad' }] }],         // a function that doesn't exist
    [{ result: '<b>1</b>', tokens: [] }],                       // markup
    { not: 'a list' },
  ];
  for (const h of bad) test(`starts, and ignores ${JSON.stringify(h)}`, () => assert.equal(load(h).keys('ans').display, '0'));
  test('keeps the good entries', () => assert.equal(load([null, { result: '7', tokens: [{ t: 'num', v: '7' }] }]).keys('ans').display, '7'));
  test('keeps entries saved as text by the first version', () => assert.equal(load([{ result: '9', expr: '4+5' }]).keys('ans').display, '9'));
});

describe('the tape keeps up when history is full', () => {
  test('three answers of 5 in a row each show at the top', () => {
    const c = makeCalc();
    for (let n = 0; n < 31; n++) c.type(`${n}+1=`);
    c.type('2+3=').type('1+4=').type('0+5=');
    const first = c.el('tape').children[0].children[0].children[0].textContent;
    assert.equal(first, '1 + 4 =');
  });
});

describe('keyboard', () => {
  test('Enter works out the sum', () => {
    const c = makeCalc().type('2+3');
    c.keydown('Enter');
    assert.equal(c.display, '5');
  });
  test('Enter on a button reached with Tab is left to the button', () => {
    const c = makeCalc().type('2+3');
    assert.equal(c.keydown('Enter', { focused: 'keyboard' }), false);
    assert.equal(c.display, '2 + 3');
  });
  test('Enter after clicking a key still works out the sum', () => {
    const c = makeCalc().type('2+3');
    c.keydown('Enter', { focused: 'mouse' });
    assert.equal(c.display, '5');
  });
});

describe('screen readers', () => {
  test('the same answer twice is announced twice', () => {
    const c = makeCalc().type('2+3=');
    const first = c.announced;
    c.type('1+4=');
    assert.notEqual(c.announced, first);
    assert.equal(c.announced.trim(), '5');
  });
  test('number words in an Indian script are marked with their language', () => {
    const c = makeCalc();
    c.raw.applyNumerals('deva');
    c.type('25000000=');
    assert.equal(c.el('announce').lang, 'hi');
    assert.equal(c.el('preview').lang, 'hi');
  });
  test('English words are not marked', () => {
    const c = makeCalc().type('25000000=');
    assert.equal(c.el('announce').lang, '');
  });
});

describe('fixes from the December code review', () => {
  test('a small answer keeps its minus exponent: 1 ÷ 10,000,000 then + 1 is 1.0000001, not 10,000,001',
    () => assert.equal(typed('1÷10000000=+1='), '1.0000001'));
  test('a small answer times 2 stays small', () => assert.equal(typed('1÷10000000=×2='), '2e−7'));
  test('1/x of a small answer is big', () => assert.equal(sci('1 ÷ 1 0 0 0 0 0 0 0 = post:⁻¹ =').display, '10,000,000'));
  test('Ans of a small answer stays small', () => assert.equal(sci('1 ÷ 1 0 0 0 0 0 0 0 = 0 + ans =').display, '1e−7'));
  test('a minus with nothing after it is dropped on =: 5 × − = is 5, not 0', () => assert.equal(typed('5×-='), '5'));
  test('5 ÷ − does not say "Can\'t divide by 0" before the number is typed', () => {
    const c = makeCalc().type('5÷-');
    assert.ok(!c.previewIsError);
  });
  test('5 × − then 3 is still −15', () => assert.equal(typed('5×-3='), `${MINUS}15`));
  test('(0.1 + 0.2) × 10 then ! is 6', () => assert.equal(sci('( ( 0 . 1 + 0 . 2 ) × 1 0 ) post:! =').display, '6'));
  test('the comma key is ignored without the decimal comma setting: 1,500 + 2,500 is 4,000', () => {
    const c = makeCalc();
    for (const k of '1,500+2,500=') c.keydown(k);
    assert.equal(c.display, '4,000');
  });
  test('the comma key is the decimal point with the decimal comma setting', () => {
    const c = makeCalc(); c.raw.setComma(true);
    for (const k of '1,5+1=') c.keydown(k);
    assert.equal(c.display, '2,5');
  });
  test('a phone set to India starts with lakhs and crores', () => {
    assert.equal(makeCalc({ languages: ['en-IN'] }).type('1234567=').display, '12,34,567');
    assert.equal(makeCalc({ languages: ['bn-IN', 'en'] }).type('1234567=').display, '12,34,567');
  });
  test('other phones start with Western grouping', () => assert.equal(makeCalc({ languages: ['en-GB'] }).type('1234567=').display, '1,234,567'));
  test('a saved choice wins over the phone\'s region', () => {
    const saved = { 'calculator-numerals': JSON.stringify({ id: 'latn', lakh: false }) };
    assert.equal(makeCalc({ saved, languages: ['en-IN'] }).type('1234567=').display, '1,234,567');
  });
});

describe('Basic / Scientific switch in the chosen script\'s language', () => {
  test('English with Western digits', () => assert.deepEqual(makeCalc().modeLabels, ['Basic', 'Scientific', 'Graph', 'Currency', 'Convert', 'Finance', 'Agri', 'Appraise']));
  test('Bengali digits: Bengali words, marked as Bengali', () => {
    const c = makeCalc(); c.raw.applyNumerals('beng');
    assert.deepEqual(c.modeLabels, ['সাধারণ', 'বৈজ্ঞানিক', 'গ্রাফ', 'মুদ্রা', 'রূপান্তর', 'আর্থিক', 'কৃষি', 'মূল্যায়ন']);
    assert.equal(c.modeLang, 'bn');
  });
  test('Devanagari digits: Hindi words', () => {
    const c = makeCalc(); c.raw.applyNumerals('deva');
    assert.deepEqual(c.modeLabels, ['सामान्य', 'वैज्ञानिक', 'ग्राफ़', 'मुद्रा', 'रूपांतरण', 'वित्तीय', 'कृषि', 'मूल्यांकन']);
  });
  test('back to English when Western digits are chosen again', () => {
    const c = makeCalc(); c.raw.applyNumerals('taml'); c.raw.applyNumerals('latn');
    assert.deepEqual(c.modeLabels, ['Basic', 'Scientific', 'Graph', 'Currency', 'Convert', 'Finance', 'Agri', 'Appraise']);
    assert.equal(c.modeLang, '');
  });
  test('a saved script shows its words from the start', () => {
    const saved = { 'calculator-numerals': JSON.stringify({ id: 'gujr' }) };
    assert.deepEqual(makeCalc({ saved }).modeLabels, ['સામાન્ય', 'વૈજ્ઞાનિક', 'આલેખ', 'ચલણ', 'રૂપાંતર', 'નાણાકીય', 'કૃષિ', 'મૂલ્યાંકન']);
  });
  test('Hindi words with Western digits', () => {
    const c = makeCalc(); c.raw.setLanguage('hi', false);
    assert.deepEqual(c.modeLabels.join(), 'सामान्य,वैज्ञानिक,ग्राफ़,मुद्रा,रूपांतरण,वित्तीय,कृषि,मूल्यांकन');
    assert.equal(c.modeLang, 'hi');
  });
  test('Urdu mode names include vernacular Appraise', () => {
    const c = makeCalc(); c.raw.setLanguage('ur');
    assert.deepEqual(c.modeLabels.join(), 'بنیادی,سائنسی,گراف,کرنسی,تبدیلی,مالیاتی,زراعت,تشخیص');
  });
});

describe('version in Settings', () => {
  const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
  const page = read('../public/index.html');
  const build = Number(page.match(/const BUILD = (\d+);/)[1]);
  const version = page.match(/const VERSION = '([^']+)';/)[1];
  test('Settings shows the version and build', () => assert.equal(makeCalc().el('version').textContent, `ringcalc ${version} · build ${build}`));
  test('BUILD matches CACHE in offline.js (raise both together)', () => {
    assert.equal(read('../public/offline.js').match(/const CACHE = 'calculator-v(\d+)';/)[1], String(build));
  });
  test('VERSION matches package.json', () => assert.equal(version, JSON.parse(read('../package.json')).version));
  test('a saved Graph, Finance, Agri or Appraise mode is applied before the page paints', () => {
    assert.match(page, /\['sci', 'grf', 'cur', 'con', 'fin', 'land', 'apr'\]\.includes\(m\.mode\)/);
  });
  test('the share card and the install manifest describe the app as it is now', () => {
    const og = page.match(/property="og:description" content="([^"]+)"/)[1];
    assert.equal(page.match(/name="twitter:description" content="([^"]+)"/)[1], og);
    assert.equal(JSON.parse(read('../public/manifest.webmanifest')).id, './');
  });
  test('no phrase in any language has doubled braces', () => assert.ok(!page.includes('{{')));
  test('Urdu Agri arrows point right to left, as in Finance', () => {
    assert.ok(page.includes('"Local units → acres": "مقامی پیمانہ ← ایکڑ"'));
    assert.ok(page.includes('"Acres → local units": "ایکڑ ← مقامی پیمانہ"'));
  });
});

describe('amount in words, as on a cheque', () => {
  const words = (s, id) => { const c = makeCalc(); if (id) c.raw.applyNumerals(id); c.raw.setAmount(true); return c.type(s); };
  const cases = [
    ['1275000=', 'Rupees Twelve Lakh Seventy-Five Thousand Only'],
    ['125000.5=', 'Rupees One Lakh Twenty-Five Thousand and Fifty Paise Only'],
    ['0.75=', 'Seventy-Five Paise Only'],
    ['1999=', 'Rupees One Thousand Nine Hundred Ninety-Nine Only'],
    ['12345678=', 'Rupees One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight Only'],
    ['1000000000=', 'Rupees One Hundred Crore Only'],
    ['10.999=', 'Rupees Eleven Only'],   // rounds to the paisa
    ['0.01=', 'One Paisa Only'],
    ['5.01=', 'Rupees Five and One Paisa Only'],
  ];
  for (const [s, want] of cases) test(`English: ${s}`, () => assert.equal(words(s).preview, want));
  test('Hindi with Devanagari digits', () => {
    assert.equal(words('1275000=', 'deva').preview, 'बारह लाख पचहत्तर हज़ार रुपये मात्र');
    assert.equal(words('125000.5=', 'deva').preview, 'एक लाख पच्चीस हज़ार रुपये और पचास पैसे मात्र');
    assert.equal(words('12345678=', 'deva').preview, 'एक करोड़ तेईस लाख पैंतालीस हज़ार छह सौ अठहत्तर रुपये मात्र');
  });
  test('Hindi: one rupee and one paisa are singular', () => {
    assert.equal(words('1.01=', 'deva').preview, 'एक रुपया और एक पैसा मात्र');
  });
  test('Bengali with Bengali digits', () => {
    assert.equal(words('1275000=', 'beng').preview, 'বারো লাখ পঁচাত্তর হাজার টাকা মাত্র');
    assert.equal(words('1999=', 'beng').preview, 'এক হাজার নয়শত নিরানব্বই টাকা মাত্র');
    assert.equal(words('0.75=', 'beng').preview, 'পঁচাত্তর পয়সা মাত্র');
  });
  test('in the other ten languages, in English: their number words have not been checked', () => {
    for (const lang of ['mr', 'te', 'ta', 'gu', 'ur', 'kn', 'or', 'ml', 'pa', 'as']) {
      const c = makeCalc();
      c.raw.setLanguage(lang, true); c.raw.setAmount(true); c.type('45621=');
      assert.equal(c.preview, 'Rupees Forty-Five Thousand Six Hundred Twenty-One Only', lang);
      assert.equal(c.el('preview').lang, 'en-IN', lang);
      // and so in what Share sends
      assert.equal(c.raw.fin.compute('emi', { P: '100000', R: '12', N: '12' }, { find: 'emi' }).words, 'Rupees Eight Thousand Eight Hundred Eighty-Four and Eighty-Eight Paise Only', lang);
    }
  });
  test('marked with its language for screen readers', () => {
    assert.equal(words('7=', 'beng').el('preview').lang, 'bn');
    assert.equal(words('7=').el('preview').lang, 'en-IN');
  });
  test('nothing for zero or a negative answer', () => {
    assert.equal(words('0=').preview, '');
    assert.equal(words('5-8=').preview, '');
  });
  test('while typing a sum, the live answer still shows', () => assert.equal(words('1000+1').preview, '= 1,001'));
  test('off by default: short words as before', () => assert.equal(makeCalc().type('12750000=').preview, '12.75 million'));
  test('kept between visits', () => {
    const c = makeCalc(); c.raw.setAmount(true);
    assert.equal(JSON.parse(c.storage.get('calculator-numerals')).amount, true);
  });
});

describe('finance mode', () => {
  const fin = (setup) => { const c = makeCalc(); if (setup) setup(c.raw); return c.raw.fin; };
  const { FIN, compute } = fin();
  const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
  const rows = r => Object.fromEntries(r.rows);

  test('EMI: ₹25 lakh at 9% for 20 years is ₹22,493.15', () => {
    const r = compute('emi', { P: '2500000', R: '9', N: '240' }, { find: 'emi' });
    assert.equal(r.main, '₹ 22,493.15');
    // 239 instalments of ₹22,493.15, and a last one that settles what's left
    assert.equal(rows(r)['Last EMI'], '₹ 22,492.41');
    assert.equal(rows(r)['Total payable'], '₹ 5,398,355.26');
    assert.equal(rows(r)['Total interest'], '₹ 2,898,355.26');
    const sched = r.schedule;
    assert.equal(sched.length, 240);
    assert.equal(sched[0].pay, 22493.15);
    assert.equal(sched[239].balance, 0);
  });
  test('EMI at 0% is the loan split evenly', () => near(FIN.emi(120000, 0, 12), 10000));
  test('EMI of a one-month loan is the loan plus a month\'s interest', () => near(FIN.emi(100000, 12, 1), 101000));
  test('loan amount from an EMI undoes the EMI', () => near(FIN.loan(FIN.emi(2500000, 9, 240), 9, 240), 2500000, 1e-6));
  test('loan amount: ₹10,000 a month at 10% for 5 years is about ₹4.71 lakh', () => {
    const r = 10 / 1200, pv = 10000 * (1 - (1 + r) ** -60) / r; // present value of 60 payments, worked out another way
    assert.equal(compute('emi', { E: '10000', R: '10', N: '60' }, { find: 'loan' }).main, '₹ ' + pv.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  });
  test('tenure: the exact EMI takes exactly 240 months', () => {
    const e = FIN.emi(2500000, 9, 240);
    near(FIN.tenure(2500000, 9, e), 240, 1e-6);
  });
  test('tenure rounds up and shows a smaller last EMI', () => {
    const r = compute('emi', { P: '100000', R: '12', E: '10000' }, { find: 'tenure' });
    assert.equal(r.main, '11 months');
    const last = rows(r)['Last EMI'];
    assert.ok(last && last !== '₹ 10,000.00', 'last EMI shown');
    // Paying it all back: 10 full EMIs and the last one clear the loan
    const bal10 = 100000 * 1.01 ** 10 - 10000 * (1.01 ** 10 - 1) / 0.01;
    assert.equal(last, '₹ ' + (bal10 * 1.01).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/, ','));
  });
  test('tenure: an EMI a paisa or a rupee low adds to the last EMI, not a 13th month', () => {
    // The exact EMI for ₹1 lakh at 12% over 12 months is ₹8,884.88
    for (const E of ['8884.87', '8884']) {
      const r = compute('emi', { P: '100000', R: '12', E }, { find: 'tenure' });
      assert.equal(r.main, '12 months', E);
      assert.equal(r.schedule.length, 12);
      assert.ok(r.schedule.at(-1).pay > Number(E), 'the last EMI is a little more');
      assert.equal(rows(r)['Total payable'], '₹ ' + (Number(E) * 11 + r.schedule.at(-1).pay).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/, ','));
    }
    // A paisa low on a 20-year loan, where interest builds on what's short
    assert.equal(compute('emi', { P: '1000000', R: '8.5', E: '8678' }, { find: 'tenure' }).main, '240 months');
    assert.equal(compute('emi', { P: '100000', R: '0', E: '9999' }, { find: 'tenure' }).main, '10 months');
    // More than a rupee short is a real extra instalment
    const r = compute('emi', { P: '100000', R: '12', E: '8800' }, { find: 'tenure' });
    assert.equal(r.main, '13 months');
  });
  test('tenure: an EMI that doesn\'t cover the interest says so', () => {
    const r = compute('emi', { P: '2500000', R: '9', E: '18000' }, { find: 'tenure' });
    assert.match(r.error, /doesn't cover the interest.*18,750\.00/);
  });
  test('tenure in years under the months', () => assert.equal(compute('emi', { P: '2500000', R: '9', E: String(FIN.emi(2500000, 9, 240)) }, { find: 'tenure' }).sub, '20 years'));
  test('flat 10% over 12 months is about 17.97% reducing', () => {
    assert.equal(compute('flat', { R: '10', N: '12' }, { dir: 'toReducing' }).main, '17.97%');
  });
  test('flat and reducing convert back and forth', () => {
    for (const [F, n] of [[6, 36], [8.5, 60], [12, 24]]) near(FIN.reducingToFlat(FIN.flatToReducing(F, n), n), F, 1e-6);
  });
  test('flat rate gives the same EMI as its reducing rate', () => {
    const n = 48, F = 7, R = FIN.flatToReducing(F, n);
    near(FIN.emi(100000, R, n), 100000 * (1 + F / 100 * n / 12) / n, 1e-6);
  });
  test('interest for days: ₹1 lakh at 9% for 90 days is ₹2,219.18', () => {
    const r = compute('days', { P: '100000', R: '9', D: '90' });
    assert.equal(r.main, '₹ 2,219.18');
    assert.equal(r.label, 'Interest for 90 days');
  });
  test('days between dates count the last day, not the first', () => {
    const { daysBetween } = fin();
    assert.equal(daysBetween('2026-01-01', '2026-03-31'), 89);
    assert.equal(daysBetween('2024-02-01', '2024-03-01'), 29); // a leap year
    assert.equal(daysBetween('2026-03-31', '2026-01-01'), null);
  });
  test('GST: adding 18% to ₹1,000 makes ₹1,180', () => {
    const r = compute('gst', { A: '1000', G: '18' }, { how: 'add' });
    assert.equal(r.main, '₹ 1,180.00'); assert.equal(rows(r).GST, '₹ 180.00');
  });
  test('GST: taking 18% out of ₹1,180 leaves ₹1,000', () => {
    const r = compute('gst', { A: '1180', G: '18' }, { how: 'remove' });
    assert.equal(r.main, '₹ 1,000.00'); assert.equal(rows(r)['GST included'], '₹ 180.00');
  });
  test('empty boxes wait; bad ones explain', () => {
    assert.equal(compute('emi', { P: '', R: '9', N: '240' }, { find: 'emi' }).wait, true);
    assert.equal(compute('emi', { P: 'abc', R: '9', N: '240' }, { find: 'emi' }).error, 'Numbers only, please');
    assert.match(compute('emi', { P: '100', R: '150', N: '12' }, { find: 'emi' }).error, /between 0 and 100%/);
    assert.match(compute('emi', { P: '100', R: '9', N: '12.5' }, { find: 'emi' }).error, /whole months/);
    assert.match(compute('emi', { P: '0', R: '9', N: '12' }, { find: 'emi' }).error, /more than 0/);
  });
  test('boxes take any digit set and grouping', () => {
    const { parseIn } = fin();
    assert.equal(parseIn('২৫,০০,০০০'), 2500000);
    assert.equal(parseIn('₹ 1,180.50'), 1180.5);
    assert.equal(fin(c => c.setComma(true)).parseIn('1.180,50'), 1180.5);
  });
  test('with the decimal comma, a lone dot is still a decimal point', () => {
    const { parseIn } = fin(c => c.setComma(true));
    assert.equal(parseIn('8.5'), 8.5);
    assert.equal(parseIn('0.5'), 0.5);
    assert.equal(parseIn('8,5'), 8.5);
    assert.equal(parseIn('1.234.567'), 1234567);
    assert.equal(parseIn('12.34.567'), 1234567);
  });
  test('turning the decimal comma on or off rewrites saved boxes, keeping their value', () => {
    const c = makeCalc({ saved: { 'calculator-finance': JSON.stringify({ values: { fP: '550000', fR: '8.5', fN: '180' } }) } });
    c.raw.setComma(true);
    assert.equal(c.el('fR').value, '8,5');
    assert.equal(c.raw.fin.parseIn(c.el('fR').value), 8.5);
    c.raw.setComma(false);
    assert.equal(c.el('fR').value, '8.5');
    assert.equal(JSON.parse(c.storage.get ? c.storage.get('calculator-finance') : c.storage['calculator-finance']).values.fR, '8.5');
  });
  test('dates the wrong way round say so, instead of keeping an old day count', () => {
    const r = compute('days', { P: '100000', R: '9', D: '30', From: '2026-05-10', To: '2026-05-01' });
    assert.equal(r.error, 'The end date should be on or after the start date');
  });
  test('interest and GST need an amount above 0', () => {
    assert.match(compute('days', { P: '0', R: '9', D: '30' }).error, /more than 0/);
    assert.match(compute('gst', { A: '0', G: '18' }, { how: 'add' }).error, /more than 0/);
  });
  test('GST shows the CGST and SGST halves', () => {
    assert.equal(rows(compute('gst', { A: '1000', G: '18' }, { how: 'add' }))['CGST + SGST'], '₹ 90.00 + ₹ 90.00');
    assert.equal(rows(compute('gst', { A: '1180', G: '18' }, { how: 'remove' }))['CGST + SGST'], '₹ 90.00 + ₹ 90.00');
  });
  test('GST: the halves are equal and make up the GST, even when it is an odd number of paise', () => {
    const r = rows(compute('gst', { A: '999', G: '5' }, { how: 'add' }));
    assert.equal(r.GST, '₹ 49.95'); assert.equal(r['CGST + SGST'], '₹ 24.975 + ₹ 24.975');
  });
  test('GST: what is shown always adds up, to the paisa', () => {
    const mils = s => [...s.matchAll(/\d[\d,.]*/g)].map(m => Math.round(Number(m[0].replace(/,/g, '')) * 1000)); // tenths of a paisa
    for (const how of ['add', 'remove']) for (const G of ['0.25', '1.5', '3', '5', '7.5', '12', '18', '28', '40']) for (let p = 1; p < 40000; p += 83) {
      const A = (p / 100).toFixed(2), r = compute('gst', { A, G }, { how }), x = rows(r), what = `${how} ${G}% ${A}`;
      const [gst] = mils(x.GST ?? x['GST included']), [half, other] = mils(x['CGST + SGST']);
      const [base] = mils(how === 'add' ? x['Amount before GST'] : r.main), [total] = mils(how === 'add' ? r.main : x['Amount with GST']);
      assert.equal(base + gst, total, what); assert.equal(half, other, what); assert.equal(half * 2, gst, what);
    }
  });
  test('an EMI rounded up to the paisa can clear a very long loan early: it ends there, and never owes money back', () => {
    const r = compute('emi', { P: '75346', R: '34.54', N: '372' }, { find: 'emi' }), last = r.schedule.at(-1);
    assert.ok(r.schedule.length < 372 && r.schedule.length > 360, String(r.schedule.length));
    assert.ok(r.schedule.every(x => x.pay > 0 && x.balance >= 0)); assert.equal(last.balance, 0);
    assert.equal(rows(r).Instalments, `${r.schedule.length}, monthly`);
    assert.ok(!/−/.test(JSON.stringify(r.rows)), JSON.stringify(r.rows));
    near(r.schedule.reduce((a, x) => a + x.principal, 0), 75346);
    // the charts draw the loan as it is repaid
    assert.equal(r.chart.k, r.schedule.length);
    // with no interest too, and a loan that isn't cleared early keeps all its instalments
    assert.equal(compute('emi', { P: '0.10', R: '0', N: '12' }, { find: 'emi' }).schedule.length, 10);
    for (const [P, R, N] of [['500000', '8.5', '240'], ['100', '0', '3'], ['2500000', '9', '240'], ['1200000', '14', '60']]) assert.equal(compute('emi', { P, R, N }, { find: 'emi' }).schedule.length, Number(N));
  });
  test('a one-month tenure says 1 month', () => {
    const r = compute('age', { Dob: '1990-01-01', Start: '2026-01-01', N: '1' });
    assert.equal(rows(r).Basis, 'Last instalment 1 month after the start');
  });
  test('results follow lakh grouping and the digit set', () => {
    const r = fin(c => { c.setLakh(true); }).compute('emi', { P: '2500000', R: '9', N: '240' }, { find: 'emi' });
    assert.equal(Object.fromEntries(r.rows)['Total payable'], '₹ 53,98,355.26');
    const b = fin(c => c.applyNumerals('beng')).compute('days', { P: '100000', R: '9', D: '90' });
    assert.equal(b.main, '₹ ২,২১৯.১৮');
  });
  test('words under the answer: short by default, cheque style with Amount in words', () => {
    assert.equal(fin(c => c.setLakh(true)).compute('emi', { E: '10000', R: '10', N: '60' }, { find: 'loan' }).words, '≈ 4.707 lakh');
    assert.equal(fin(c => c.setAmount(true)).compute('gst', { A: '1000', G: '18' }, { how: 'add' }).words, 'Rupees One Thousand One Hundred Eighty Only');
  });
  test('Finance is a mode, kept between visits, and M cycles through all five', () => {
    const c = makeCalc();
    c.raw.setMode('fin');
    assert.equal(c.state.mode, 'fin');
    assert.equal(JSON.parse(c.storage.get('calculator-mode')).mode, 'fin');
    assert.equal(makeCalc({ saved: { 'calculator-mode': JSON.stringify({ mode: 'fin' }) } }).state.mode, 'fin');
    c.keydown('m'); assert.equal(c.state.mode, 'land');
    c.keydown('m'); assert.equal(c.state.mode, 'apr');
    c.keydown('m'); assert.equal(c.state.mode, 'basic');
    c.keydown('m'); assert.equal(c.state.mode, 'sci');
  });
  test('digit keys do nothing to the hidden keypad in Finance mode', () => {
    const c = makeCalc(); c.raw.setMode('fin');
    c.keydown('5'); assert.deepEqual(c.state.tokens, []);
  });
});

describe('land mode', () => {
  const land = () => makeCalc().raw.land;
  const toLocal = (region, A, D = '') => land().compute(region, 'toLocal', { A, D });
  const toStd = (region, u0, u1 = '', u2 = '') => land().compute(region, 'toStd', { u0, u1, u2 });
  test('West Bengal: 1 acre is 3 bigha 0 katha 8 chatak', () => assert.equal(toLocal('wb', '1').main, '3 bigha 0 katha 8 chatak'));
  test('West Bengal: 1 bigha is 0.3306 acre, 33.06 decimal', () => {
    const r = toStd('wb', '1');
    assert.equal(r.main, '0.3306 acre');
    assert.equal(r.sub, '0 acre 33.06 decimal');
  });
  test('West Bengal: 1 katha is 1.65 decimal', () => assert.equal(toStd('wb', '', '1').rows[0][1], '1.65'));
  test('West Bengal: 1 acre 50 decimal', () => assert.equal(toLocal('wb', '1', '50').main, '4 bigha 10 katha 12 chatak'));
  test('Jharkhand Bengal measure matches West Bengal', () => assert.equal(toLocal('jh', '1').main, '3 bigha 0 katha 8 chatak'));
  test('Patna chain: 1 acre is 1 bigha 12 katha', () => assert.equal(toLocal('patna', '1').main, '1 bigha 12 katha 0 dhur'));
  test('Patna chain: 1 bigha is 0.625 acre', () => assert.equal(toStd('patna', '1').main, '0.625 acre'));
  test('Assam: 1 acre is 3 bigha 0 katha 2.5 lessa', () => assert.equal(toLocal('assam', '1').main, '3 bigha 0 katha 2.5 lessa'));
  test('Punjab and Haryana: 1 acre is 8 kanal', () => assert.equal(toLocal('punjab', '1').main, '8 kanal 0 marla'));
  test('Guntha: 1 acre 10 guntha is 1.25 acre', () => assert.equal(toStd('guntha', '1', '10').main, '1.25 acre'));
  test('Cent: 50 cent is half an acre', () => assert.equal(toStd('cent', '', '50').main, '0.5 acre'));
  test('1 hectare is about 2.4711 acre', () => assert.equal(land().compute('wb', 'toStd', { u0: String(107639.10416709722 / 14400) }).main, '2.4711 acre'));
  test('Uttar Pradesh pucca bigha: 1 bigha is 0.625 acre', () => assert.equal(toStd('up', '1').main, '0.625 acre'));
  test('Uttar Pradesh: 1 acre is 1 bigha 12 biswa', () => assert.equal(toLocal('up', '1').main, '1 bigha 12 biswa 0 biswansi'));
  test('Rajasthan pucca: 1 biswa is 1,361.25 sq ft', () => assert.equal(toStd('rj', '', '1').rows[2][1], '1,361.25'));
  test('Rajasthan kachha: 1 bigha is 0.4 acre', () => assert.equal(toStd('rjk', '1').main, '0.4 acre'));
  test('Rajasthan kachha: 1 acre is 2 bigha 10 biswa', () => assert.equal(toLocal('rjk', '1').main, '2 bigha 10 biswa 0 biswansi'));
  test('Custom: a 27,000 sq ft bigha of 20 katha, 20 chatak', () => {
    const r = land().compute('custom', 'toStd', { cB: '27000', cK: '20', cC: '20', u0: '1', u1: '10' });
    assert.equal(r.rows[2][1], '40,500');
  });
  test('Custom waits for the bigha size', () => {
    const r = land().compute('custom', 'toStd', { u0: '1' });
    assert.ok(r.wait); assert.match(r.waitText, /bigha size/);
  });
  test('Custom refuses a zero katha count', () => assert.ok(land().compute('custom', 'toStd', { cB: '14400', cK: '0', cC: '16', u0: '1' }).error));
  test('empty boxes wait; letters are an error', () => {
    assert.ok(toStd('wb', '').wait);
    assert.ok(toStd('wb', 'abc').error);
    assert.ok(toLocal('wb', '-1').error);
  });
  test('Land mode is kept, and M cycles on through Appraise back to Basic', () => {
    const c = makeCalc();
    c.raw.setMode('land');
    assert.equal(c.state.mode, 'land');
    assert.equal(JSON.parse(c.storage.get('calculator-mode')).mode, 'land');
    c.keydown('m');
    assert.equal(c.state.mode, 'apr');
    c.keydown('m');
    assert.equal(c.state.mode, 'basic');
  });
  test('the keypad is put away in Land mode', () => {
    const c = makeCalc(); c.raw.setMode('land');
    c.keydown('7');
    assert.equal(c.display, '0');
  });
  test('a saved Land mode opens in Land', () => {
    const c = makeCalc({ saved: { 'calculator-mode': JSON.stringify({ mode: 'land' }) } });
    assert.equal(c.state.mode, 'land');
  });
});

describe('instalments every quarter, half-year or year', () => {
  const fin = () => makeCalc().raw.fin;
  const emi = (opt, f) => fin().compute('emi', f, { find: 'emi', ...opt });
  test('monthly is unchanged: ₹1 lakh, 12%, 12 months', () => assert.equal(emi({}, { P: '100000', R: '12', N: '12' }).main, '₹ 8,884.88'));
  test('half-yearly: ₹5 lakh, 10%, 5 years is 10 instalments of ₹64,752.29', () => {
    const r = emi({ every: 6 }, { P: '500000', R: '10', N: '60' });
    assert.equal(r.label, 'Half-yearly instalment');
    assert.equal(r.main, '₹ 64,752.29');
    assert.ok(r.rows.some(([k, v]) => k === 'Instalments' && v === '10, half-yearly'));
    assert.ok(r.rows.some(([k, v]) => k === 'Rate for each instalment' && v === '5%'));
  });
  test('quarterly matches the textbook formula', () => {
    const r = 0.11 / 4, n = 16, P = 800000, want = P * r * (1 + r) ** n / ((1 + r) ** n - 1);
    assert.equal(emi({ every: 3 }, { P: '800000', R: '11', N: '48' }).main, '₹ ' + want.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  });
  test('yearly at 0% is the loan split evenly', () => assert.equal(emi({ every: 12 }, { P: '300000', R: '0', N: '36' }).main, '₹ 100,000.00'));
  test('tenure must be a whole number of instalment periods', () => assert.match(emi({ every: 6 }, { P: '100000', R: '10', N: '15' }).error, /multiple of 6 months/));
  test('loan amount from a half-yearly instalment goes back to the loan', () => {
    const r = fin().compute('emi', { E: '64752.29', R: '10', N: '60' }, { find: 'loan', every: 6 });
    assert.equal(r.main, '₹ 500,000.02'); // the instalment was rounded to the paisa
  });
  test('tenure from a yearly instalment, in months', () => {
    const r = fin().compute('emi', { P: '300000', R: '10', E: '100000' }, { find: 'tenure', every: 12 });
    assert.equal(r.main, '48 months');
    assert.ok(r.rows.some(([k, v]) => k === 'Instalments' && v === '4, yearly'));
  });
  test('an instalment below the interest is refused, per period', () => {
    assert.match(fin().compute('emi', { P: '100000', R: '12', E: '5000' }, { find: 'tenure', every: 6 }).error, /₹ 6,000.00 a half-year/);
  });
  test('the choice is kept between visits', () => {
    const c = makeCalc({ saved: { 'calculator-finance': JSON.stringify({ every: 3 }) } });
    assert.equal(c.el('fELabel').textContent, 'Instalment (₹ a quarter)');
  });
});

describe('age as of a date', () => {
  const asOf = (Dob, At) => makeCalc().raw.fin.compute('age', { Dob, At }, { ageFind: 'asof' });
  test('the date wheel uses ISO dates and clamps February', () => {
    const date = makeCalc().raw.wheel.KINDS.date;
    const pos = date.split('2024-02-29');
    assert.equal(pos.join(','), '124,1,28');
    assert.equal(date.join([124, 1, 30]), '2024-02-29');
  });
  test('Use today fills the as-of date', () => {
    const c = makeCalc();
    c.raw.setMode('fin');
    const finance = c.el('finance');
    const tab = c.el('tab-age'), today = c.el('aToday');
    tab.closest = () => tab;
    today.closest = () => today;
    finance.listeners.click.forEach(fn => fn({ target: tab }));
    finance.listeners.click.forEach(fn => fn({ target: today }));
    assert.match(c.el('aAt').value, /^\d{4}-\d{2}-\d{2}$/);
  });
  test('shows completed years, months and days', () => {
    const r = asOf('2000-03-15', '2026-12-11');
    assert.equal(r.main, '26 years 8 months 26 days');
  });
  test('handles month ends and leap days', () => {
    assert.equal(asOf('2000-02-29', '2026-03-01').main, '26 years 1 day');
    assert.equal(asOf('2000-01-31', '2026-02-28').main, '26 years 1 month');
  });
  test('the same date is zero days', () => assert.equal(asOf('2000-03-15', '2000-03-15').main, '0 days'));
  test('one year, month or day is singular', () => {
    const basis = (...d) => Object.fromEntries(asOf(...d).rows).Basis;
    assert.equal(basis('2000-01-31', '2026-02-28'), '26 years, 1 month, 0 days');
    assert.equal(basis('2025-12-26', '2026-12-27'), '1 year, 0 months, 1 day');
  });
  test('days are in the language, as the years and months are', () => {
    const c = makeCalc();
    c.raw.setLanguage('bn', true);
    assert.equal(c.raw.fin.compute('age', { Dob: '1985-05-08', At: '2026-12-27' }, { ageFind: 'asof' }).main, '৪১ বছর ৭ মাস ১৯ দিন');
    for (const l of ['hi', 'bn', 'mr', 'te', 'ta', 'gu', 'ur', 'kn', 'or', 'ml', 'pa', 'as']) {
      c.raw.setLanguage(l, false);
      for (const at of ['2026-12-27', '1986-06-09', '1985-05-08']) {
        const r = c.raw.fin.compute('age', { Dob: '1985-05-08', At: at }, { ageFind: 'asof' });
        assert.doesNotMatch(r.main, /[a-z]/i, `${l}: ${r.main}`);
        r.rows.filter(([k]) => k === c.raw.fin.compute('age', { Dob: '1985-05-08', At: '2026-12-27' }, { ageFind: 'asof' }).rows[2][0]).forEach(([, v]) => assert.doesNotMatch(v, /[a-z]/i, `${l}: ${v}`));
      }
    }
  });
  test('waits for both dates and rejects a later birth date', () => {
    assert.ok(asOf('', '2026-12-11').wait);
    assert.match(asOf('2030-01-01', '2026-12-11').error, /before the as-of date/);
  });
});

describe('age at the last instalment', () => {
  const age = (f, today = '2026-12-04') => makeCalc().raw.fin.compute('age', { Start: '', ...f }, { today });
  test('born 15 Mar 1966, 60 months from 4 Dec 2026', () => {
    const r = age({ Dob: '1966-03-15', N: '60' });
    assert.equal(r.main, '65 years 8 months');
    assert.equal(r.sub, 'Last instalment about 4 Dec 2031');
    assert.equal(r.rows[0][1], '60 years 8 months');
    assert.equal(r.rows[1][1], '4 Dec 2026 (today)');
  });
  test('a birthday on the last instalment day counts as a full year', () => assert.equal(age({ Dob: '1970-06-30', Start: '2025-06-30', N: '84' }).main, '62 years'));
  test('a day short of the birthday does not', () => assert.equal(age({ Dob: '1970-07-01', Start: '2025-06-30', N: '84' }).main, '61 years 11 months'));
  test('31 January plus one month is the end of February', () => assert.equal(age({ Dob: '2000-01-01', Start: '2024-01-31', N: '1' }).sub, 'Last instalment about 29 Feb 2024'));
  test('waits for the date of birth and tenure', () => { assert.ok(age({ Dob: '', N: '60' }).wait); assert.ok(age({ Dob: '1970-01-01', N: '' }).wait); });
  test('birth after the loan start is refused', () => assert.ok(age({ Dob: '2030-01-01', N: '12' }).error));
  test('tenure in whole months', () => assert.ok(age({ Dob: '1970-01-01', N: '12.5' }).error));
});

describe('agri: weight and yield', () => {
  const land = () => makeCalc().raw.land;
  test('2.5 tonnes is 25 quintals', () => assert.equal(land().weight('t', { W: '2.5' }).main, '25 quintal'));
  test('quintals show kilograms', () => assert.equal(land().weight('q', { W: '12' }).main, '1,200 kg'));
  test('no maund unless its size is given', () => {
    assert.ok(!land().weight('q', { W: '1' }).rows.some(([k]) => k === 'Maunds'));
    assert.ok(land().weight('md', { W: '1' }).wait);
  });
  test('a 40 kg maund: 1 quintal is 2 maund 20 seer', () => {
    const r = land().weight('q', { W: '1', M: '40' });
    assert.ok(r.rows.some(([k, v]) => k === 'Maund and seer' && v === '2 maund 20 seer'));
  });
  test('seer carries into the maund: 39.9999 kg at 40 kg is 1 maund 0 seer', () => {
    const r = land().weight('kg', { W: '39.9999', M: '40' });
    assert.ok(r.rows.some(([k, v]) => k === 'Maund and seer' && v === '1 maund 0 seer'), JSON.stringify(r.rows));
  });
  test('a 37.3242 kg maund in maunds', () => assert.equal(land().weight('md', { W: '10', M: '37.3242' }).main, '3.7324 quintal'));
  test('20 quintal per hectare is 8.09 quintal per acre', () => assert.equal(land().yield('wb', 'q/ha', { Y: '20' }).main, '8.09 q per acre'));
  test('8 quintal per acre is 19.77 quintal per hectare', () => assert.equal(land().yield('wb', 'q/acre', { Y: '8' }).main, '19.77 q per hectare'));
  test('West Bengal: 8 maund per bigha at 40 kg is 9.68 quintal per acre', () => {
    const r = land().yield('wb', 'md/local', { Y: '8', M: '40' });
    assert.ok(r.rows.some(([k, v]) => k === 'Quintal per acre' && v === '9.68'));
  });
  test('per bigha follows the region: Patna-chain bigha', () => {
    const r = land().yield('patna', 'q/local', { Y: '10' });
    assert.ok(r.rows.some(([k, v]) => k === 'Quintal per acre' && v === '16'));
  });
  test('Punjab: per kanal', () => assert.ok(land().yieldUnits('punjab', {}).list.some(([, n]) => n === 'quintal per kanal')));
  test('Custom region waits for its bigha size', () => assert.ok(land().yield('custom', 'q/local', { Y: '5' }).wait));
});

describe('agri in Hindi and Bengali', () => {
  const inScript = id => { const c = makeCalc(); c.raw.applyNumerals(id); return c.raw.land; };
  test('Bengali digits: West Bengal 1 acre in Bengali words and digits', () => {
    const r = inScript('beng').compute('wb', 'toLocal', { A: '১' });
    assert.equal(r.main, '৩ বিঘা ০ কাঠা ৮ ছটাক');
    assert.equal(r.label, 'স্থানীয় মাপে');
    assert.equal(r.rows.map(([k]) => k).join('|'), 'বর্গফুট|হেক্টর|বর্গমিটার');
  });
  test('Devanagari digits: Patna chain in Hindi', () => {
    const r = inScript('deva').compute('patna', 'toLocal', { A: '1' });
    assert.equal(r.main, '१ बीघा १२ कट्ठा ० धुर');
  });
  test('Hindi: acres and decimals', () => assert.equal(inScript('deva').compute('wb', 'toStd', { u0: '1' }).sub, '० एकड़ ३३.०६ डिसमिल'));
  test('Bengali: maund and seer', () => {
    const r = inScript('beng').weight('q', { W: '1', M: '40' });
    assert.ok(r.rows.some(([k, v]) => k === 'মণ ও সের' && v === '২ মণ ২০ সের'));
  });
  test('Hindi: yield unit names', () => {
    const names = inScript('deva').yieldUnits('wb', {}).list.map(x => x[1]);
    assert.ok(names.includes('क्विंटल प्रति एकड़') && names.includes('क्विंटल प्रति बीघा'));
  });
  test('Bengali: errors and prompts too', () => {
    assert.equal(inScript('beng').compute('wb', 'toStd', { u0: 'x' }).error, 'শুধু সংখ্যা লিখুন');
    assert.equal(inScript('beng').weight('md', { W: '1' }).waitText, 'ওপরে লিখুন ১ মণে কত কেজি');
  });
  test('Gujarati: Gujarati words', () => assert.equal(inScript('gujr').compute('wb', 'toLocal', { A: '1' }).main, '૩ વીઘા ૦ કઠ્ઠા ૮ છટાંક'));
  test('English stays English', () => assert.equal(inScript('latn').compute('wb', 'toLocal', { A: '1' }).main, '3 bigha 0 katha 8 chatak'));
  test('Hindi with Western digits: Hindi words, 1 2 3', () => {
    const c = makeCalc(); c.raw.setLanguage('hi', false);
    assert.equal(c.raw.land.compute('wb', 'toLocal', { A: '1' }).main, '3 बीघा 0 कट्ठा 8 छटाँक');
    assert.equal(c.raw.land.weight('md', { W: '1' }).waitText, 'ऊपर लिखें कि 1 मन में कितने किलो');
  });
  test('Assamese and Urdu', () => {
    const c = makeCalc(); c.raw.setLanguage('as', true);
    assert.equal(c.raw.land.compute('wb', 'toLocal', { A: '1' }).main, '৩ বিঘা ০ কঠা ৮ ছটাক');
    c.raw.setLanguage('ur', false);
    assert.equal(c.raw.land.compute('wb', 'toLocal', { A: '1' }).main, '3 بیگھہ 0 کٹھا 8 چھٹانک');
  });
  test('every language has every entry, filled in', () => {
    const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    const block = html.match(/const AGRI_T = \{\n([\s\S]*?)\n  \};/)[1];
    const langs = Object.fromEntries([...block.matchAll(/^    (\w+): (\{.*\}),$/gm)].map(m => [m[1], JSON.parse(m[2])]));
    assert.deepEqual(Object.keys(langs).join(), 'hi,bn,mr,te,ta,gu,ur,kn,or,ml,pa,as');
    const keys = Object.keys(langs.hi).sort().join('|');
    for (const [l, d] of Object.entries(langs)) {
      assert.equal(Object.keys(d).sort().join('|'), keys, l);
      for (const [k, v] of Object.entries(d)) assert.ok(v && (v !== k || k === 'per'), `${l}: ${k}`);
    }
  });
});

describe('agri: English beneath words not yet checked', () => {
  const page = (id, saved = {}) => makeCalc({ saved: { 'calculator-numerals': JSON.stringify({ id }), 'calculator-land': JSON.stringify({ values: { lU0: '1' } }), ...saved } });
  const texts = el => el.children.map(c => (typeof c === 'string' ? c : c.textContent));
  test('Tamil: the answer has its English beneath', () => {
    const out = page('taml').el('out-land');
    const all = out.children.flatMap(c => [c.textContent, ...(c.children || []).map(x => (typeof x === 'string' ? x : x.textContent))]);
    assert.ok(all.includes('Area'), all.join(' | '));
    assert.ok(all.some(t => /acre/.test(t)), 'English acre line');
    assert.ok(all.some(t => /ஏக்கர்/.test(t)), 'Tamil acre');
  });
  test('Telugu: the region name has its English beneath', () => {
    const c = page('telu');
    assert.equal(c.el('lRegionEn').textContent, 'West Bengal');
    assert.equal(c.el('lRegionEn').hidden, false);
  });
  test('Bengali: no English beneath', () => {
    const c = page('beng');
    assert.equal(c.el('lRegionEn').hidden, true);
    const out = c.el('out-land');
    assert.ok(!out.children.some(x => x.className && x.className.includes('gloss')));
  });
  test('the unit boxes carry English in Kannada', () => assert.deepEqual(texts(page('knda').el('lU0L')).join('|'), 'ಬಿಘಾ|bigha'));
});

describe('language and digits, chosen separately', () => {
  const saved = v => makeCalc({ saved: { 'calculator-numerals': JSON.stringify(v) } });
  const stored = c => JSON.parse(c.storage.get('calculator-numerals'));
  test('an Indian script saved before 2.0.0 becomes its language, with its digits', () => {
    const c = saved({ id: 'beng' });
    assert.equal(c.modeLabels[0], 'সাধারণ');
    assert.equal(c.type('12+3=').display, '১৫');
    assert.equal(stored(c).lang, 'bn'); assert.equal(stored(c).native, true);
  });
  test('Urdu digits saved before 2.0.0 become Urdu', () => assert.equal(saved({ id: 'arabext' }).modeLabels[0], 'بنیادی'));
  test('a world script saved before 2.0.0 becomes English, Western digits', () => {
    for (const id of ['arab', 'hanidec', 'thai', 'khmr']) {
      const c = saved({ id });
      assert.equal(c.modeLabels[0], 'Basic', id);
      assert.equal(c.type('12+3=').display, '15', id);
    }
  });
  test('a language with Western digits stays that way', () => {
    const c = saved({ lang: 'ta', native: false });
    assert.equal(c.modeLabels[0], 'அடிப்படை');
    assert.equal(c.type('1234567=').display, '12,34,567');
  });
  test('first visit on a Hindi phone: Hindi words, Western digits, lakhs', () => {
    const c = makeCalc({ languages: ['hi-IN', 'en-IN'] });
    assert.equal(c.modeLabels[0], 'सामान्य');
    assert.equal(c.type('1234567=').display, '12,34,567');
  });
  test('first visit on an English (India) phone stays English', () => assert.equal(makeCalc({ languages: ['en-IN'] }).modeLabels[0], 'Basic'));
  test('English has no native digits to switch on', () => {
    const c = makeCalc(); c.raw.setLanguage('en', true);
    assert.equal(c.type('12=').display, '12');
    assert.equal(c.el('nativeRow').hidden, true);
  });
  test('the native digits switch shows the language\'s digits', () => {
    const c = makeCalc(); c.raw.setLanguage('te', false);
    assert.equal(c.el('nativeRow').hidden, false);
    assert.equal(c.el('nativeSub').textContent, 'Shows ౧౨౩ instead of 123');
  });
  test('Urdu turns the Agri screen right to left', () => {
    const c = makeCalc(); c.raw.setLanguage('ur');
    assert.equal(c.el('land').dir, 'rtl');
    c.raw.setLanguage('hi');
    assert.equal(c.el('land').dir, 'ltr');
  });
});

describe('finance and calculator messages in the language', () => {
  const inLang = (id, native = false) => { const c = makeCalc(); c.raw.setLanguage(id, native); return c; };
  const emi = { P: '500000', R: '9', N: '60' };
  test('English is unchanged', () => {
    const r = makeCalc().raw.fin.compute('emi', emi, { find: 'emi' });
    assert.equal(r.label, 'EMI');
    assert.equal(r.rows.map(([k]) => k).join('|'), 'Total interest|Total payable');
  });
  test('Hindi: the EMI answer in Hindi words', () => {
    const r = inLang('hi').raw.fin.compute('emi', emi, { find: 'emi' });
    assert.equal(r.label, 'ईएमआई');
    assert.equal(r.rows.map(([k]) => k).join('|'), 'कुल ब्याज|कुल देय');
  });
  test('Bengali digits inside a phrase: EMI per ₹১ lakh', () => {
    const r = inLang('bn', true).raw.fin.compute('flat', { R: '10', N: '12' }, { dir: 'toReducing' });
    assert.equal(r.rows[0][0], '₹১ লাখে ইএমআই');
  });
  test('Bengali: tenure in months, and errors', () => {
    const c = inLang('bn', true);
    assert.equal(c.raw.fin.compute('emi', { P: '100000', R: '12', E: '10000' }, { find: 'tenure' }).main, '১১ মাস');
    assert.equal(c.raw.fin.compute('emi', { P: '1', R: '150', N: '12' }, { find: 'emi' }).error, 'সুদ ০ থেকে ১০০% এর মধ্যে হওয়া উচিত');
  });
  test('Marathi: the age tab with dates in Marathi', () => {
    const r = inLang('mr').raw.fin.compute('age', { Dob: '1980-06-15', Start: '2026-01-10', N: '120' }, {});
    assert.equal(r.label, 'शेवटच्या हप्त्याला वय');
    assert.equal(r.main, '55 वर्षे 6 महिने');
  });
  test('Telugu: labels on screen carry the English beneath', () => {
    const c = inLang('te');
    assert.equal(c.el('fELabel').children.map(x => (typeof x === 'string' ? x : x.textContent)).join('|'), 'ఈఎంఐ (₹ నెలకు)|EMI (₹ a month)');
  });
  test('Urdu turns the Finance screen right to left', () => {
    const c = inLang('ur');
    assert.equal(c.el('finance').dir, 'rtl');
    c.raw.setLanguage('en');
    assert.equal(c.el('finance').dir, 'ltr');
  });
  test('Basic: divide by 0 in Hindi with Devanagari digits', () => {
    const c = inLang('hi', true);
    c.type('5÷0=');
    assert.equal(c.preview, '० से भाग नहीं हो सकता');
  });
  test('Basic: a glossed language shows the English after', () => {
    const c = inLang('ta');
    c.type('5÷0=');
    assert.equal(c.preview, "0-ஆல் வகுக்க முடியாது · Can't divide by 0");
  });
  test('every language has every Finance entry, filled in', () => {
    const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    const block = html.match(/const UI_T = \{\n([\s\S]*?)\n  \};/)[1];
    const langs = Object.fromEntries([...block.matchAll(/^    (\w+): (\{.*\}),$/gm)].map(m => [m[1], JSON.parse(m[2])]));
    assert.equal(Object.keys(langs).join(), 'hi,bn,mr,te,ta,gu,ur,kn,or,ml,pa,as');
    const keys = Object.keys(langs.hi).sort().join('|');
    for (const [l, d] of Object.entries(langs)) {
      assert.equal(Object.keys(d).sort().join('|'), keys, l);
      for (const [k, v] of Object.entries(d)) assert.equal((v.match(/\$\d/g) || []).sort().join(), (k.match(/\$\d/g) || []).sort().join(), `${l}: ${k}`);
    }
    // and every label marked in the Finance screen has an entry
    // (the DSCR tab, an underwriter's cross-check, stays in English)
    const fin = html.slice(html.indexOf('id="finance"'), html.indexOf('id="panel-dscr"'));
    for (const [, k] of fin.matchAll(/data-t[a]?="([^"]+)"/g)) assert.ok(k in langs.hi || ['Convert'].includes(k), k);
  });
});

describe('the digits choice beside Mode', () => {
  const state = c => [c.el('digitLatn').getAttribute('aria-checked'), c.el('digitOwn').getAttribute('aria-checked')].join();
  test('in English it offers Hindi digits, beside 123', () => {
    const c = makeCalc();
    assert.equal(c.el('digitOwn').textContent, '१२३');
    assert.equal(state(c), 'true,false');
  });
  test('in English on a Bengali phone it offers Bengali digits', () => {
    const c = makeCalc({ languages: ['en-IN', 'bn-IN'] });
    assert.equal(c.el('digitOwn').textContent, '১২৩');
  });
  test('choosing them from English switches to that language with its digits, and 123 goes back to English', () => {
    const c = makeCalc({ languages: ['en-IN', 'bn-IN'] });
    c.el('digitOwn').click();
    c.type('12+3=');
    assert.equal(c.display, '১৫');
    assert.equal(state(c), 'false,true');
    c.el('digitLatn').click();
    assert.equal(c.display, '15');
    assert.equal(JSON.parse(c.storage.get('calculator-numerals')).lang, 'en');
  });
  test('in a language chosen in Settings, 123 keeps the language', () => {
    const c = makeCalc(); c.raw.setLanguage('bn', true);
    assert.equal(state(c), 'false,true');
    c.el('digitLatn').click();
    const saved = JSON.parse(c.storage.get('calculator-numerals'));
    assert.deepEqual([saved.lang, saved.native], ['bn', false]);
    assert.equal(c.el('nativeSwitch').checked, false);
  });
  test('the way back to English is remembered between visits', () => {
    const c = makeCalc({ languages: ['en-IN', 'hi-IN'] });
    c.el('digitOwn').click();
    const again = makeCalc({ saved: { 'calculator-numerals': c.storage.get('calculator-numerals') } });
    again.el('digitLatn').click();
    assert.equal(JSON.parse(again.storage.get('calculator-numerals')).lang, 'en');
  });
});

describe('repayment schedule', () => {
  const { FIN, compute } = makeCalc().raw.fin;
  const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
  const sum = (rows, k) => rows.reduce((t, x) => t + x[k], 0);

  test('₹1 lakh at 12% for a year: the first month is ₹1,000 interest, and the loan is cleared', () => {
    const s = FIN.schedule(100000, 12, FIN.emi(100000, 12, 12), 12);
    assert.equal(s.length, 12);
    near(s[0].interest, 1000);
    near(sum(s, 'principal'), 100000, 1e-6);
    assert.equal(s.at(-1).balance, 0);
    s.slice(1).forEach((x, i) => assert.ok(x.balance < s[i].balance, 'the balance falls every month'));
  });
  test('interest in the schedule adds up to the total interest shown', () => {
    const r = compute('emi', { P: '2500000', R: '9', N: '240' }, { find: 'emi' });
    assert.equal(r.schedule.length, 240);
    assert.equal('₹ ' + sum(r.schedule, 'interest').toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','), Object.fromEntries(r.rows)['Total interest']);
  });
  test('quarterly instalments: one row a quarter', () => {
    const r = compute('emi', { P: '500000', R: '10', N: '60' }, { find: 'emi', every: 3 });
    assert.equal(r.schedule.length, 20);
    near(r.schedule[0].interest, 500000 * 0.025);
  });
  test('tenure: the last row is the smaller last EMI', () => {
    const r = compute('emi', { P: '100000', R: '12', E: '10000' }, { find: 'tenure' });
    assert.equal(r.schedule.length, 11);
    assert.equal('₹ ' + r.schedule.at(-1).pay.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/, ','), Object.fromEntries(r.rows)['Last EMI']);
    assert.equal(r.schedule.at(-1).balance, 0);
  });
  test('loan amount: the schedule starts from the loan worked out', () => {
    const r = compute('emi', { E: '10000', R: '10', N: '60' }, { find: 'loan' });
    near(sum(r.schedule, 'principal'), FIN.loan(10000, 10, 60), 1e-6);
  });
  test('at 0% every instalment is all principal', () => {
    const s = FIN.schedule(1200, 0, 100, 12);
    assert.ok(s.every(x => x.interest === 0 && x.principal === 100));
  });
  test('only EMI results have a schedule', () => {
    assert.equal(compute('gst', { A: '1000', G: '18' }, { how: 'add' }).schedule, undefined);
    assert.equal(compute('emi', { P: '', R: '9', N: '240' }, { find: 'emi' }).schedule, undefined);
  });
});

describe('sharing a result', () => {
  test('what was typed, then the answer, then the caution, and no app name or link', () => {
    const { compute, shareText } = makeCalc().raw.fin;
    const r = compute('emi', { P: '2500000', R: '9', N: '240' }, { find: 'emi' });
    const text = shareText(r, [['Loan amount (₹)', '2,500,000'], ['Interest (% a year)', '9']]).replace(/[‎‏]/g, '');
    assert.equal(text.split('\n').slice(0, 4).join('\n'), 'Loan amount (₹): 2,500,000\nInterest (% a year): 9\n\nEMI: ₹ 22,493.15');
    assert.match(text, /\nTotal payable: ₹ 5,398,355\.26\n/);
    assert.ok(text.endsWith("\n\nFor reference only. Not a loan offer. The bank's sanction letter and Key Fact Statement (KFS) are final."), text);
    assert.doesNotMatch(text, /ringcalc|https?:/);
  });
  test('an Agri answer carries the land record caution instead', () => {
    const { shareText } = makeCalc().raw.fin;
    const text = shareText({ label: 'Equals', main: '1 acre' }, [], 'land');
    assert.match(text, /\nFor reference only\. The land record is the official area\.$/);
    assert.doesNotMatch(text, /KFS/);
  });
  test('Bengali: the caution in Bengali alone', () => {
    const c = makeCalc(); c.raw.setLanguage('bn', false);
    const text = c.raw.fin.shareText({ label: 'x', main: '1' }, []);
    assert.match(text, /অনুমোদনপত্র/);
    assert.doesNotMatch(text, /For reference only/);
  });
  test('Tamil, not yet checked: the caution in Tamil, then in English', () => {
    const c = makeCalc(); c.raw.setLanguage('ta', false);
    const lines = c.raw.fin.shareText({ label: 'x', main: '1' }, []).split('\n');
    const i = lines.findIndex(l => l.startsWith('For reference only'));
    assert.ok(i > 0 && /குறிப்புக்கு மட்டும்/.test(lines[i - 1]), lines.join(' | '));
  });
  test('in the chosen language', () => {
    const c = makeCalc();
    c.raw.setLanguage('hi', false);
    const r = c.raw.fin.compute('emi', { P: '100000', R: '12', N: '12' }, { find: 'emi' });
    const text = c.raw.fin.shareText(r, []);
    assert.ok(text.startsWith('ईएमआई: '), text.split('\n')[0]);
    assert.doesNotMatch(text, /ringcalc|https?:/);
  });
});

describe('what Finance keeps on the phone', () => {
  const type = (c, o) => { for (const [id, v] of Object.entries(o)) { c.el(id).value = v; c.el('finance').listeners.input.forEach(fn => fn({ target: c.el(id) })); } };
  const click = (c, id, data = {}) => { const b = c.el(id); Object.assign(b.dataset, data); b.closest = () => b; c.el('finance').listeners.click.forEach(fn => fn({ target: b })); };
  const kept = c => c.storage.get('calculator-finance');
  const person = { aDob: '1985-04-12', aAt: '2026-12-01', aStart: '2025-06-30', aN: '777' }, project = { xL: '15100000', xR: '9.35', xM: '13', xN: '83', xI: '9200000', xC: '14', xV: '36', xF: '1230000', xU1: '61', xU2: '76', xU3: '86', xDep: '1110000', xT: '26' };
  const norms = { xS: '2.5', xSC: '10000000', xSY: '5', xMin: '1.15', xAvg: '1.35' }, sums = { fP: '550000', fR: '8.5', fN: '180', flR: '9', flN: '36', dP: '100000', dD: '45', gA: '999', gG: '5' };
  test('a date of birth and a project\'s figures are never written down; norms and ordinary sums are', () => {
    const c = makeCalc(); type(c, { ...person, ...project, ...norms, ...sums });
    assert.deepEqual(JSON.parse(kept(c)).values, { ...norms, ...sums, dFrom: '', dTo: '' });
    const again = makeCalc({ saved: Object.fromEntries(c.storage) });
    for (const id of Object.keys({ ...person, ...project })) assert.equal(again.el(id).value, '', id);
    for (const [id, v] of Object.entries({ ...norms, ...sums })) assert.equal(again.el(id).value, v, id);
  });
  test('they stay in the boxes while the app is open, whichever calculator is in front', () => {
    const c = makeCalc(); type(c, { ...person, ...project }); click(c, 'tab-gst', { tab: 'gst' }); click(c, 'tab-age', { tab: 'age' });
    assert.equal(c.el('aDob').value, '1985-04-12'); assert.equal(c.el('xL').value, '15100000');
  });
  test('what an earlier version kept is deleted as soon as this one opens', () => {
    const c = makeCalc({ saved: { 'calculator-finance': JSON.stringify({ tab: 'dscr', every: 3, values: { ...person, ...project, ...norms, ...sums, old: 'x' } }) } });
    assert.deepEqual(JSON.parse(kept(c)).values, { ...norms, ...sums });
    assert.equal(c.el('aDob').value, ''); assert.equal(c.el('xL').value, '');
    assert.deepEqual([JSON.parse(kept(c)).tab, JSON.parse(kept(c)).every], ['dscr', 3]);
  });
  test('Use today, a changed choice and the decimal comma write nothing down either', () => {
    const c = makeCalc(); type(c, { ...person, ...project }); click(c, 'aToday'); click(c, 'x', { xevery: '3' }); c.raw.setComma(true);
    assert.deepEqual(Object.keys(JSON.parse(kept(c)).values).filter(id => id in person || id in project), []);
  });
  test('Clear empties the calculator in front, on the phone too, and leaves the others', () => {
    const c = makeCalc(); type(c, { ...sums, ...person }); assert.equal(c.el('finClear').hidden, false);
    click(c, 'finClear');
    assert.deepEqual(['fP', 'fR', 'fN', 'gA', 'aDob'].map(id => c.el(id).value), ['', '', '', '999', '1985-04-12']);
    assert.ok(!/550000/.test(kept(c))); assert.equal(c.el('finClear').hidden, true);
    click(c, 'tab-age', { tab: 'age' }); assert.equal(c.el('finClear').hidden, false); click(c, 'finClear');
    assert.deepEqual(Object.keys(person).map(id => c.el(id).value), ['', '', '', '']);
  });
  test('in DSCR, Clear leaves the subvention terms and the norms, and is not offered for those alone', () => {
    const c = makeCalc(); click(c, 'tab-dscr', { tab: 'dscr' }); type(c, norms); assert.equal(c.el('finClear').hidden, true);
    type(c, project); assert.equal(c.el('finClear').hidden, false); click(c, 'finClear');
    for (const id of Object.keys(project)) assert.equal(c.el(id).value, '', id);
    for (const [id, v] of Object.entries(norms)) assert.equal(c.el(id).value, v, id);
  });
  test('the browser is told not to remember any Finance box itself', () => {
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    const boxes = page.match(/<section class="finance"[\s\S]*?<\/section>/)[0].match(/<input[^>]*>/g);
    assert.ok(boxes.length > 30); assert.deepEqual(boxes.filter(b => !b.includes('autocomplete="off"')), []);
  });
});

describe('the bar of tabs on a narrow phone', () => {
  // DSCR, last of six, starts where the bar's right edge cuts it off
  const setup = (bar, tab) => {
    const c = makeCalc(), b = c.el('tab-dscr'), box = Object.assign(c.el('bar'), { scrollLeft: 0, getBoundingClientRect: () => bar });
    Object.assign(b, { parentElement: box, closest: () => b, getBoundingClientRect: () => ({ left: tab.left - box.scrollLeft, right: tab.right - box.scrollLeft }) });
    b.dataset.tab = 'dscr';
    return { c, box, tap: () => c.el('finance').listeners.click.forEach(fn => fn({ target: b })) };
  };
  const inside = (bar, tab, box) => tab.left - box.scrollLeft >= bar.left && tab.right - box.scrollLeft <= bar.right;
  test('the chosen tab comes into sight, whichever side it is on', () => {
    const bar = { left: 16, right: 344 };
    for (const tab of [{ left: 316, right: 363 }, { left: -20, right: 27 }]) {
      const { box, tap } = setup(bar, tab); tap();
      assert.ok(box.scrollLeft !== 0 && inside(bar, tab, box), String(box.scrollLeft));
    }
  });
  test('one that is already in sight stays put, and typing in a box moves nothing', () => {
    const bar = { left: 16, right: 344 }, a = setup(bar, { left: 290, right: 340 });
    a.tap(); assert.equal(a.box.scrollLeft, 0);
    const b = setup(bar, { left: 316, right: 363 }); b.tap(); b.box.scrollLeft = 0; // swiped back to look at the first tabs
    b.c.el('xL').value = '100'; b.c.el('finance').listeners.input.forEach(fn => fn({ target: b.c.el('xL') }));
    assert.equal(b.box.scrollLeft, 0);
  });
  test('the bars scroll sideways instead of running off the screen, and a long form does not squeeze them flat', () => {
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    const rule = page.match(/\n  \.fin-tabs, \.chips \{([^}]*)\}/)[1];
    assert.match(rule, /overflow-x: auto/); assert.match(rule, /flex-shrink: 0/);
  });
  test('large amounts are set smaller on a narrow phone, upright or sideways, so they stay on one line', () => {
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    // ₹ 99,99,99,999.99 is 9.03 times as wide as its type size, and the card leaves 68px less than the screen
    assert.ok(Number(page.match(/\n  \.fin-out \.big \{[^}]*font-size: min\(34px, calc\(\(100vw - 68px\) \/ ([\d.]+)\)\);/)[1]) >= 9.03);
    assert.match(page, /@media \(orientation: landscape\) and \(max-width: 700px\) \{[^\n]*\.fin-out \.big \{ font-size: 27px; \}/);
  });
});

describe('the scroll wheels for Finance and Agri boxes', () => {
  const { KINDS, FOR } = makeCalc().raw.wheel;
  const round = (kind, v) => KINDS[kind].join(KINDS[kind].split(v), v);

  test('every number box in Finance and Agri has a wheel', () => {
    ['fP', 'fE', 'fR', 'fN', 'flR', 'flN', 'dP', 'dR', 'dD', 'gA', 'gG', 'aN',
      'lcB', 'lcK', 'lcC', 'lM', 'lU0', 'lU1', 'lU2', 'lA', 'lD', 'wV', 'yV'].forEach(id => assert.ok(KINDS[FOR[id]], id));
  });
  test('money turns in crore, lakh and thousand, and keeps the paise', () => {
    assert.deepEqual([...KINDS.money.split(12345678)], [1, 23, 45, 678]);
    assert.equal(round('money', 550000), 550000);
    assert.equal(round('money', 1234.56), 1234.56);
    assert.equal(KINDS.money.join([0, 5, 50, 0], 0), 550000);
  });
  test('a tenure in months turns as years and months', () => {
    assert.deepEqual([...KINDS.months.split(185)], [15, 5]);
    assert.equal(KINDS.months.join([20, 0], 0), 240);
  });
  test('rates turn to the hundredth', () => {
    assert.deepEqual([...KINDS.pct.split(8.65)], [8, 65]);
    assert.equal(round('pct', 10.05), 10.05);
  });
  test('GST offers the usual rates, and keeps an unusual one already typed', () => {
    assert.deepEqual([...KINDS.gst.list(18)], [0, 0.25, 3, 5, 12, 18, 28, 40]);
    assert.equal(round('gst', 18), 18);
    assert.equal(round('gst', 7.5), 7.5);
  });
  test('the drums reach as far as the boxes allow', () => {
    assert.deepEqual([...KINDS.pct.split(75)], [75, 0]);
    assert.equal(round('pct', 100), 100);
    assert.deepEqual([...KINDS.months.split(600)], [50, 0]);
    assert.equal(round('months', 1200), 1200);
    assert.equal(round('days', 10000), 10000);
    assert.equal(round('money', 1234567890), 1234567890);
    assert.equal(round('dec', 1500.25), 1500.25);
    assert.equal(round('big', 2500000), 2500000);
  });
  test('values are rounded before they are split, so 0.996 carries to 1', () => {
    assert.deepEqual([...KINDS.dec.split(0.996)], [1, 0]);
    assert.deepEqual([...KINDS.pct.split(8.999)], [9, 0]);
    assert.equal(round('money', 999.999), 1000);
  });
  test('a quarterly or yearly EMI turns its tenure in whole instalments', () => {
    const { every } = makeCalc().raw.wheel;
    const q = every(3);
    assert.deepEqual([...q.split(14)], [1, 0]);
    assert.deepEqual([...q.split(15)], [1, 1]);
    assert.equal(q.join([1, 1]), 15);
    assert.equal(q.parts().length, 2);
    assert.equal(every(12).parts().length, 1);
    assert.equal(every(12).join([5]), 60);
  });
  test('land and weight boxes keep two decimals', () => {
    assert.equal(round('dec', 3.25), 3.25);
    assert.equal(round('big', 14400), 14400);
    assert.equal(round('big', 2500.5), 2500.5);
  });
});

describe('DSCR for a project loan (AIF)', () => {
  const { compute } = makeCalc().raw.fin;
  // A cold storage: ₹1.5 crore at 9%, a 12-month moratorium with interest paid, 84 months quarterly
  const base = { L: '15000000', R: '9', M: '12', N: '84', S: '3', SC: '20000000', SY: '7', I: '9000000', V: '35', F: '1200000',
    U1: '60', U2: '75', U3: '85', Dep: '1100000', T: '25' };
  const run = (f = {}, opt = {}) => compute('dscr', { ...base, ...f }, { xevery: 3, xmor: 'paid', ...opt });
  test('year by year, worked by hand for repayment year 1', () => {
    const y2 = run().dscrYears[1];
    assert.equal(Math.round(y2.income), 5400000);         // 60% of ₹90 lakh, the first year earning
    assert.equal(Math.round(y2.grossCash), 2310000);      // less 35% running costs and ₹12 lakh fixed; a loss, so no tax
    assert.equal(Math.round(y2.grossDs), 2911515);        // 4 × ₹7,27,878.76
    assert.equal(y2.grossDscr.toFixed(2), '0.79');
  });
  test('the principal repaid adds back to the loan, and the moratorium year has no DSCR', () => {
    const yrs = run().dscrYears;
    assert.equal(Math.round(yrs.reduce((a, Y) => a + Y.principal, 0)), 15000000);
    assert.equal(yrs[0].grossDscr, null);
    assert.equal(Math.round(yrs[0].grossDs), 1350000); // a year's interest at 9%
  });
  test('the answer: average and lowest without subvention, then with it', () => {
    const r = run();
    assert.equal(r.label, 'Average DSCR, without subvention');
    assert.equal(r.main, '1.06');
    assert.equal(r.sub, 'Lowest 0.79, in repayment year 1');
    assert.deepEqual(r.rows[0].join('|'), 'With subvention: average|1.13');
  });
  test('break-even use, rounded up', () => {
    assert.equal(run().rows.find(x => x[0] === 'Use needed every year for DSCR 1.00')[1], '80%');
  });
  test('the bank\'s norms, typed in, flag the years that miss them', () => {
    const r = run({ Min: '1.25', Avg: '1.5' });
    assert.equal(r.rows.find(x => x[0] === 'Average 1.50 needed')[1], 'Not met');
    assert.ok(r.flags.some(f => /under your bank's 1\.25 in repayment years 1, 2/.test(f)), r.flags.join(' | '));
  });
  test('the subvention cliff after year 7 is called out', () => {
    const r = run({ N: '108' }, { xevery: 6 });
    assert.ok(r.flags.some(f => /^Subvention ends after 7 years from the loan's start: DSCR falls from/.test(f)), (r.flags || []).join(' | '));
  });
  test('no subvention: both views agree', () => {
    const r = run({ S: '0' });
    assert.equal(r.rows[0][1], r.main);
  });
  test('interest added in the moratorium makes the loan larger', () => {
    const paid = run().dscrYears.at(-1), added = run({}, { xmor: 'added' }).dscrYears.at(-1);
    assert.ok(added.grossDs > paid.grossDs);
  });
  test('shared: the warnings, each repayment year, and the cross-check caution', () => {
    const { shareText } = makeCalc().raw.fin;
    const text = shareText(run({ Min: '1.25' }), [['Loan amount (₹)', '15,000,000']], 'dscr');
    assert.match(text, /\nAverage DSCR, without subvention: 1\.06\n/);
    assert.match(text, /\n! DSCR is under your bank's 1\.25/);
    assert.match(text, /\n1: 0\.79 \(0\.90\)\n/);
    assert.match(text, /\nA cross-check of the project's own projections, not the appraisal figure\. The bank's approved appraisal is final\.$/);
    assert.doesNotMatch(text, /KFS/);
  });
  test('a moratorium of 13 months leaves no short last year with a full instalment', () => {
    const r = run({ M: '13' });
    const rep = r.dscrYears.filter(Y => Y.grossDscr !== null);
    assert.equal(rep.length, 7);
    assert.ok(rep.every(Y => Y.grossDscr > 0.7), rep.map(Y => Y.grossDscr.toFixed(2)).join(' '));
  });
  test('checks', () => {
    assert.match(run({ N: '85' }).error, /multiple of 3 months/);
    assert.match(run({ U1: '120' }).error, /between 0 and 100/);
    assert.match(run({ S: '12' }).error, /no more than the interest/);
    assert.ok(run({ I: '' }).wait);
  });
});

describe('Appraise: agri financial eligibility, as a credit note sets it out', () => {
  const { compute } = makeCalc().raw.apr;
  const { shareText } = makeCalc().raw.fin;
  // A cash credit case: one income, four existing loans, an urban property (invented figures)
  const base = { Foir: '60', Ltown: '40', I1: '840000', Ask: '3300000', R: '11',
    On1: 'Overdraft', Ot1: 'od', Ol1: '800000', Op1: '790000', Or1: '14', Oc1: 'close',
    On2: 'Property loan', Ol2: '480000', Op2: '450000', Oe2: '9500',
    On3: 'Mudra loan', Ol3: '100000', Op3: '60000', Oa3: '15000',
    On4: 'Consumer loan', Ol4: '40000', Op4: '10500', Oe4: '3800',
    Vk1: 'town', Vv1: '8500000' };
  const run = (over = {}, kind = 'cc') => compute({ ...base, ...over }, { kind });
  const row = (r, re) => { const x = r.rows.find(([k]) => re.test(k)); return x && Number(x[1].replace(/[^0-9.]/g, '')); };

  test('A, B, C and D: the cash credit case worked out line by line', () => {
    const r = run();
    assert.equal(row(r, /^Considerable income/), 840000);
    assert.equal(row(r, /^A: FOIR 60%/), 504000);     // 60% of 8,40,000
    assert.equal(row(r, /^B: /), 139500);             // 0 + 1,14,000 + 15,000 + 10,500
    assert.equal(row(r, /^C: .*interest at 11%/), 363000); // 33,00,000 × 11%
    assert.equal(row(r, /^D: /), 502500);
    assert.equal(row(r, /^A − B/), 364500);
    assert.equal(row(r, /^FOIR assessment/), 59.82);  // 5,02,500 ÷ 8,40,000
    assert.equal(row(r, /^Considering 40% LTV/), 3400000); // 40% of 85,00,000
    assert.equal(r.main.replace(/[^0-9]/g, ''), '3313000'); // 3,64,500 ÷ 11%, to the thousand below
    assert.equal(r.sub, 'Eligible limit, by FOIR. Proposed ₹\u00a03,300,000: within FOIR and LTV');
  });
  test('each existing loan: 12 EMIs, or what is left; OD at limit × rate; closing counts 0; a typed figure stands', () => {
    const o = run().oblTable;
    assert.deepEqual(Array.from(o, x => [x.name, x.annual]), [['Overdraft', 0], ['Property loan', 114000], ['Mudra loan', 15000], ['Consumer loan', 10500]]);
    // The OD continuing: 14% on its 8 lakh limit
    assert.equal(run({ Oc1: 'run' }).oblTable[0].annual, 112000);
    // No limit: on what is outstanding
    assert.equal(run({ Oc1: 'run', Ol1: '' }).oblTable[0].annual, 110600);
    const r = run();
    assert.ok(r.flags.some(f => /^Counted as 0, as they close with this loan: Overdraft/.test(f)));
    assert.ok(r.flags.some(f => /^Annual obligation typed, not worked out: Mudra loan/.test(f)));
  });
  test('no headroom, short of FOIR, and above the security are each said', () => {
    assert.ok(run().flags.some(f => /within 1 point of 60%: no headroom/.test(f)));
    const r = run({ Ask: '3800000' });
    assert.ok(r.flags.some(f => /^FOIR: A − B is ₹\s364,500, short of C by ₹\s53,500 a year/.test(f)), r.flags.join('\n'));
    assert.match(r.sub, /above FOIR and LTV$/); // 38 lakh is above the 34 lakh the property carries too
    const s = run({ Vv1: '7500000' }); // 40% of 75 lakh: 30 lakh
    assert.equal(s.main.replace(/[^0-9]/g, ''), '3000000');
    assert.match(s.sub, /^Eligible limit, by LTV.*above LTV$/);
  });
  test('a term loan: C is 12 EMIs, and the income supports the loan whose EMIs are A − B', () => {
    const r = run({ N: '120' }, 'term');
    const emi = r.C / 12;
    assert.ok(Math.abs(emi - 3300000 * (0.11 / 12) / (1 - (1 + 0.11 / 12) ** -120)) < 1e-6);
    assert.ok(Math.abs(r.onFoir * (0.11 / 12) / (1 - (1 + 0.11 / 12) ** -120) * 12 - 364500) < 1e-3);
    assert.match(run({ N: '' }, 'term').waitText, /tenure/);
  });
  test('more income, considerable income, more property, an existing charge and an FD', () => {
    assert.equal(row(run({ I2: '100000' }), /^Total income/), 940000);
    const c = run({ Ic: '700000' });
    assert.equal(row(c, /^A: /), 420000);
    assert.ok(c.flags.some(f => /Considerable income is 83.33% of the whole income/.test(f)));
    assert.equal(run({ Ic: '900000' }).error, 'Considerable income should be no more than the whole income');
    const p = run({ Vk2: 'agri', Vv2: '1000000', Lagri: '50', Vc1: '500000' });
    assert.equal(p.onLtv, 3400000 - 500000 + 500000);
    assert.ok(p.flags.some(f => /SARFAESI does not apply to agricultural land/.test(f)));
    assert.match(run({ Vk2: 'agri', Vv2: '1000000' }).waitText, /LTV for agricultural land/);
    const fd = run({ Fd: '300000', Lfd: '90' });
    assert.equal(fd.onLtv, 3400000 + 270000);
    assert.match(run({ Fd: '300000' }).waitText, /share of an FD/);
  });
  test('waits for what it needs; a blank is never taken as 0', () => {
    assert.match(compute({}, {}).waitText, /income/);
    assert.match(run({ Foir: '' }).waitText, /FOIR/);
    assert.match(run({ Oe2: '' }).waitText, /Loan 2: fill in the EMI/);
    assert.match(run({ Or1: '', Oc1: 'run' }).waitText, /Loan 1: fill in the limit and the rate/);
    assert.ok(!run({ Or1: '' }).wait); // closing: no rate needed
    assert.match(run({ Ask: '' }).waitText, /limit proposed/);
    assert.match(run({ Ltown: '' }).waitText, /LTV for urban/);
    assert.match(run({ Vv1: '' }).waitText, /property valuation/);
    assert.equal(run({ I1: 'abc' }).error, 'Numbers only, please');
    assert.equal(run({ I1: '9'.repeat(400) }).error, 'Number too large');
    assert.equal(run({ Foir: '120' }).error, 'FOIR should be between 0 and 100%');
  });
  test('existing obligations above A: not eligible, and why', () => {
    const r = run({ Oa3: '600000' });
    assert.equal(r.main, 'Not eligible');
    assert.equal(r.sub, 'Existing obligations use up the FOIR');
  });
  test('Not eligible says what is short: the FOIR, the charges or the security', () => {
    const why = over => { const r = run(over); assert.equal(r.main, 'Not eligible'); return r.sub.replace(/\s/g, ' '); };
    assert.equal(why({ Oa3: '379450' }), 'The FOIR leaves room for less than ₹ 1,000'); // 50 a year is left
    assert.equal(why({ Vc1: '3400000' }), 'The existing charges use up the security');
    assert.equal(why({ Vv1: '2000' }), 'The security supports less than ₹ 1,000');
  });
  test('shared: the facility, A to D, the loans, the caution and the date', () => {
    const t = shareText(run(), [['Proposed facility', 'Cash credit']], 'lap');
    assert.match(t, /^Proposed facility: Cash credit/);
    assert.match(t, /A: FOIR 60%: ₹\s504,000/);
    assert.match(t, /Overdraft \(closes\): 790,000; 0/);
    assert.match(t, /the bureau report and credit appraisal/);
    assert.match(t, /As on \d+ \w+ \d{4}$/);
  });
  test("no bank's norms are built in, and only the norms are kept on the phone", () => {
    const c = makeCalc(), apr = c.el('appraise'), type = (id, val) => { c.el(id).value = val; apr.listeners.input.forEach(fn => fn({ target: c.el(id) })); };
    assert.deepEqual(['qFoir', 'qLtown', 'qLgp', 'qLagri', 'qLfd'].map(id => c.el(id).value), ['', '', '', '', '']);
    type('qI1', '840000'); type('qVv1', '8500000'); type('qFoir', '60'); type('qLtown', '40');
    const kept = c.storage.get('calculator-appraise');
    assert.ok(!/840000|8500000/.test(kept), kept);
    assert.deepEqual(JSON.parse(kept).norms, { qFoir: '60', qLtown: '40' });
    const again = makeCalc({ saved: { 'calculator-appraise': kept } });
    assert.equal(again.el('qFoir').value, '60');
    assert.equal(again.el('qI1').value, '');
    // An earlier build's LTVs by kind carry over; its case figures do not
    const old = makeCalc({ saved: { 'calculator-appraise': JSON.stringify({ ltv: { gp: '40', town: '60', agri: '' }, norms: { qFoir: '50', qMv: '123' }, values: { qOt: '777' } }) } });
    assert.deepEqual(['qFoir', 'qLtown', 'qLgp'].map(id => old.el(id).value), ['50', '60', '40']);
    assert.ok(!/123|777/.test(old.storage.get('calculator-appraise')));
  });
  test('Excel: what is written reads back, and a file Excel saved (compressed, shared strings) reads too', async () => {
    const { write, read, zip } = makeCalc().raw.apr.xlsx;
    const book = await read(write([{ name: 'One', rows: [['a & <b>', 12.5, null, { v: 'bold', b: true }], [], ['₹ 2,44,000', -3]] }, { name: 'Two', rows: [['x']] }]));
    assert.deepEqual(Object.keys(book), ['One', 'Two']);
    assert.deepEqual(book.One.map(r => [...r]), [['a & <b>', '12.5', '', 'bold'], [], ['₹ 2,44,000', '-3']]);
    const { deflateRawSync } = await import('node:zlib');
    const te = s => new TextEncoder().encode(s);
    const files = [
      ['xl/workbook.xml', '<workbook xmlns:r="x"><sheets><sheet name="Case" sheetId="1" r:id="rId3"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId3" Type="ws" Target="/xl/worksheets/sheet7.xml"/></Relationships>'],
      ['xl/sharedStrings.xml', '<sst><si><t>Key</t></si><si><r><t>q</t></r><r><t xml:space="preserve">A1</t></r></si></sst>'],
      ['xl/worksheets/sheet7.xml', '<worksheet><sheetData><row r="2"><c r="A2" t="s"><v>0</v></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3"><v>3.0000000000000004</v></c></row></sheetData></worksheet>']];
    const xl = await read(zip(files.map(([name, x]) => ({ name, data: te(x) })), b => new Uint8Array(deflateRawSync(b))));
    assert.deepEqual(xl.Case.map(r => [...r]), [[], ['Key'], ['qA1', '', '3']]);
    await assert.rejects(read(te('not a zip at all')));
  });
  test('Excel: a case exports laid out as a credit note, and opens back the same; norms asked about', async () => {
    const c = makeCalc(), apr = c.el('appraise'), type = (id, val) => { c.el(id).value = val; apr.listeners.input.forEach(fn => fn({ target: c.el(id) })); };
    const sel = (id, val) => { c.el(id).value = val; apr.listeners.change.forEach(fn => fn({ target: Object.assign(c.el(id), { tagName: 'SELECT' }) })); };
    const { book, load, xlsx } = c.raw.apr;
    for (const [k, v] of Object.entries(base)) if (!/^(Ot|Oc|Vk)\d$/.test(k)) type('q' + k, v);
    sel('qOt1', 'od'); sel('qOc1', 'close'); type('qRef', 'WB-07');
    const before = c.el('out-lap').children.find(x => x.className === 'big').textContent;
    const b = book({ y: 2026, m: 12, d: 14 });
    assert.equal(b.name, 'Appraise WB-07 2026-12-14.xlsx');
    const back = await xlsx.read(xlsx.write(b.sheets));
    assert.deepEqual(Object.keys(back), ['Summary', 'Case', 'Norms']);
    const sum = back.Summary.map(r => r.join(' | ')).join('\n');
    for (const re of [/FOIR 60% --- A \| 504000/, /Existing obligation --- B \| 139500/, /Proposed obligations --- C \| 363000/, /Total obligation --- D \| 502500/,
      /A - B \(Eligible FOIR Amt\) \| 364500/, /Eligible limit \| 3313000/, /FOIR assessment \(in %\) \| 59.82/, /Overdraft \(Closure\) \| OD \/ CC \| 800000 \| 790000 \|  \| 14 \| 0/,
      /Considering 40% LTV \| 3400000/, /personal reference, not official figures/]) assert.match(sum, re);
    assert.ok(!/WB-07|840000/.test(c.storage.get('calculator-appraise')));
    // New case, change a norm, then open the file: the case comes back; asked about the norm
    apr.listeners.click.forEach(fn => fn({ target: Object.assign(c.el('qClear'), { closest: () => c.el('qClear') }) }));
    assert.equal(c.el('qI1').value, '');
    type('qFoir', '55');
    let asked = null;
    const r = load(back, ch => { asked = Array.from(ch, x => [...x]); return false; });
    assert.equal(r.ok, 'Case WB-07 reopened and worked out again, with your norms');
    assert.deepEqual(asked, [['FOIR (%)', '55', '60']]);
    assert.deepEqual(['qI1', 'qOt1', 'qOc1', 'qOn2', 'qOe2', 'qRef'].map(id => c.el(id).value), ['840000', 'od', 'close', 'Property loan', '9500', 'WB-07']);
    load(back, () => true);
    assert.equal(c.el('out-lap').children.find(x => x.className === 'big').textContent, before);
  });
  test('Excel: a file from elsewhere, an earlier Appraise file, or a word for a number is refused; so is a reference like an account number', () => {
    const { load, refProblem } = makeCalc().raw.apr;
    assert.match(load({ Sheet1: [['hello']] }, () => false).error, /Not an Appraise file/);
    assert.match(load({ Case: [['ringcalc Appraise: indicative eligibility for a loan against property'], ['Key', 'Field', 'Value']] }, () => false).error, /earlier Appraise/);
    assert.match(load({ Case: [['ringcalc Appraise: agri appraisal, financial eligibility'], ['Key', 'Field', 'Value'], ['qI1', 'Income', 'eight lakh']] }, () => false).error, /Income: applicant \(₹ a year\): "eight lakh"/);
    assert.match(refProblem('5010 0123 4567'), /not a proposal, account/);
    assert.match(refProblem('1234/5678'), /not a proposal/);
    assert.equal(refProblem('WB-07'), '');
  });

  // The form as a person fills it in. 60,000 a month of EMIs on 12,00,000 a year: over a FOIR of 50%
  const over = { Foir: '50', Ltown: '62.5', I1: '1200000', Ask: '1000000', R: '10.25', Vv1: '6000000', On1: '2,5 t truck', Oe1: '60,000' };
  const fill = fields => { const c = makeCalc(), apr = c.el('appraise'); for (const [k, v] of Object.entries(fields)) { c.el('q' + k).value = v; apr.listeners.input.forEach(fn => fn({ target: c.el('q' + k) })); } return c; };
  const answer = c => c.el('out-lap').children.find(x => x.className === 'big').textContent;
  const box = c => ['qOe1', 'qR', 'qLtown', 'qOn1'].map(id => c.el(id).value);
  test('turning the decimal comma on or off keeps every figure: an EMI of 60,000 does not become 60', () => {
    const c = fill(over);
    assert.equal(answer(c), 'Not eligible');
    c.raw.setLanguage('bn', true); // Appraise stays in 1-2-3 digits
    c.raw.setComma(true);
    assert.equal(answer(c), 'Not eligible');
    assert.deepEqual(box(c), ['60000', '10,25', '62,5', '2,5 t truck']);
    // the norms are kept in the new style too, so they read the same at the next visit
    assert.equal(makeCalc({ saved: Object.fromEntries(c.storage) }).el('qLtown').value, '62,5');
    c.raw.setComma(false);
    assert.equal(answer(c), 'Not eligible');
    assert.deepEqual(box(c), ['60000', '10.25', '62.5', '2,5 t truck']);
  });
  test('Excel: a case opens the same whichever decimal sign either phone uses, and a serial keeps its zeros', async () => {
    for (const [from, to] of [[false, true], [true, false], [true, true], [false, false]]) {
      const a = fill({ ...over, Ref: '007' }), b = makeCalc(), what = `${from} to ${to}`;
      a.raw.setComma(from); b.raw.setComma(to);
      const { book, xlsx } = a.raw.apr, file = await xlsx.read(xlsx.write(book({ y: 2026, m: 12, d: 27 }).sheets));
      assert.equal(file.Case.find(r => r[0] === 'qOe1')[2], '60000', what);
      assert.match(b.raw.apr.load(file, () => true).ok, /^Case 007 reopened/);
      assert.equal(answer(b), 'Not eligible', what);
      assert.deepEqual(box(b), to ? ['60000', '10,25', '62,5', '2,5 t truck'] : ['60000', '10.25', '62.5', '2,5 t truck'], what);
    }
  });
  test('Excel: figures typed with commas, as an older file has them, are read as they were meant', () => {
    const head = [['ringcalc Appraise: agri appraisal, financial eligibility'], ['Key', 'Field', 'Value']];
    const open = (x, comma) => { const c = makeCalc(); c.raw.setComma(comma); const r = c.raw.apr.load({ Case: [...head, ['qOe1', '', x]] }, () => false); return r.error ? 'refused' : c.raw.fin.parseIn(c.el('qOe1').value); };
    for (const comma of [false, true]) {
      for (const [x, want] of [['60,000', 60000], ['12,00,000', 1200000], ['1,200,000.50', 1200000.5], ['62,5', 62.5], ['1.234,5', 1234.5], ['12.00.000', 1200000],
        ['62.125', 62.125], ['৬০,০০০', 60000], ['1,23,4567', 1234567], ['5000,000', 'refused'], ['sixty', 'refused']]) assert.equal(open(x, comma), want, `${x}, decimal comma ${comma}`);
    }
  });
  test("Excel: the file's norms are compared as numbers, and a word for a norm is refused", () => {
    const head = [['ringcalc Appraise: agri appraisal, financial eligibility'], ['Key', 'Field', 'Value']];
    const c = fill({ Ltown: '62.5' }); c.raw.setComma(true);
    let asked = 0;
    const load = x => c.raw.apr.load({ Case: [...head, ['qI1', '', '1200000']], Norms: [...head, ['qLtown', '', x]] }, () => { asked++; return true; });
    assert.ok(load('62.5').ok); assert.equal(asked, 0);
    assert.ok(load('55.5').ok); assert.equal(asked, 1); assert.equal(c.el('qLtown').value, '55,5');
    assert.match(load('sixty').error, /LTV: urban \(%\): "sixty"/); assert.equal(c.el('qLtown').value, '55,5');
  });
  test('Appraise shows 1-2-3 digits with Bengali digits on, and keeps lakh grouping', () => {
    const c = makeCalc(); c.raw.setLanguage('bn', true); c.raw.setLakh(true);
    const apr = c.el('appraise'), type = (id, val) => { c.el(id).value = val; apr.listeners.input.forEach(fn => fn({ target: c.el(id) })); };
    for (const [k, v] of Object.entries({ I1: '840000', Ask: '3300000', R: '11', Vv1: '8500000', Ltown: '40', Foir: '60' })) type('q' + k, v);
    const big = c.el('out-lap').children.find(x => x.className === 'big');
    assert.ok(big && /^₹\s[0-9,]+$/.test(big.textContent) && /\d\d,\d\d,\d{3}/.test(big.textContent), big && big.textContent);
  });
});

describe('graph: the maths behind the curves', () => {
  const g = makeCalc().raw.graph;
  // A view 600 pixels wide and 400 high, 20 units across, unless given
  const view = (x0 = -10, x1 = 10, y0 = -10, y1 = 10) => ({ x0, x1, y0, y1 });
  // Types the keys into y₁ and returns its function
  const typedFn = (ks, angle) => { const c = makeCalc(); c.raw.setMode('grf'); if (angle) c.keys('angle'); c.keys(ks); return c.raw.graph.fn(c.state.tokens); };
  const C = ks => typedFn(ks);
  const look = (ks, v = view(), angle) => {
    const f = typedFn(ks, angle), p = g.plot(f, v, 600, 400);
    return { f, p, ...g.features(f, p, v) };
  };
  const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
  const X = 'const:x';

  test('x² − 4x + 3: roots 1 and 3, lowest point (2, −1), crosses the y-axis at 3', () => {
    const r = look([X, 'post:²', '-', '4', X, '+', '3']);
    assert.deepEqual([...r.roots.map(t => t.x)], [1, 3]);
    assert.equal(r.turns.length, 1); assert.equal(r.turns[0].kind, 'min');
    near(r.turns[0].x, 2, 1e-7); near(r.turns[0].y, -1);
    assert.equal(r.yint.y, 3);
    assert.equal(r.p.segs.length, 1); // one unbroken curve
  });
  test('(x − 2)² touches the x-axis at 2: one root, marked as touching', () => {
    const r = look(['(', X, '-', '2', ')', 'post:²']);
    assert.equal(r.roots.length, 1); near(r.roots[0].x, 2, 1e-7); assert.ok(r.roots[0].touch);
  });
  test('x² + 0.0000000001 stays above the axis: no root, however close', () => {
    const r = look([X, 'post:²', '+', ...'0.0000000001']);
    assert.equal(r.roots.length, 0);
    near(r.turns[0].y, 1e-10);
  });
  test('1 ÷ x is broken at 0, not joined across it by a line', () => {
    const r = look(['1', '÷', X]);
    assert.equal(r.p.segs.length, 2);
    assert.ok(r.p.segs[0][r.p.segs[0].length - 2] < 0 && r.p.segs[1][0] > 0);
    assert.equal(r.roots.length, 0);
  });
  test('√x starts at 0 exactly, and has its root there', () => {
    const r = look(['fn:sqrt', X]);
    assert.equal(r.p.segs.length, 1);
    assert.ok(Math.abs(r.p.segs[0][0]) < 1e-9, String(r.p.segs[0][0]));
    assert.equal(r.roots.length, 1); assert.ok(Math.abs(r.roots[0].x) < 1e-9);
  });
  test('tan x in degrees breaks at ±90° and ±270°, with roots every 180°', () => {
    const r = look(['fn:tan', X], view(-360, 360, -10, 10));
    assert.equal(r.p.segs.length, 5);
    assert.deepEqual([...r.roots.map(t => Math.round(t.x))], [-360, -180, 0, 180, 360]);
    r.roots.forEach(t => assert.ok(Math.abs(t.x - Math.round(t.x)) < 1e-9));
  });
  test('tan x in radians: no false roots at the breaks, where it jumps from +∞ to −∞', () => {
    const r = look(['fn:tan', X], view(-10, 10, -10, 10), 'rad');
    r.roots.forEach(t => assert.ok(Math.abs(Math.sin(t.x)) < 1e-9, `${t.x} is not a root`));
    assert.equal(r.roots.length, 7); // −3π to 3π
  });
  test('x³ − x: roots −1, 0, 1 and turns at ±1/√3', () => {
    const r = look([X, 'post:³', '-', X]);
    assert.deepEqual([...r.roots.map(t => Math.round(t.x * 1e9) / 1e9)], [-1, 0, 1]);
    assert.equal(r.turns.length, 2);
    near(Math.abs(r.turns[0].x), 1 / Math.sqrt(3), 1e-7);
  });
  test('sin(1 ÷ x) finishes quickly, however fast it waves near 0', () => {
    const t = Date.now();
    const r = look(['fn:sin', '1', '÷', X, ')'], view(-1, 1, -2, 2), 'rad');
    assert.ok(Date.now() - t < 2000);
    assert.ok(r.p.segs.length >= 1);
  });
  test('x² meets x + 2 at (−1, 1) and (2, 4)', () => {
    const v = view(), p = g.crossings(C([X, 'post:²']), C([X, '+', '2']), v, 600);
    assert.equal(p.length, 2);
    near(p[0].x, -1); near(p[0].y, 1); near(p[1].x, 2); near(p[1].y, 4);
  });
  test('x meets √x at 0, where √x begins, and at 1', () => {
    const p = g.crossings(C([X]), C(['fn:sqrt', X]), view(), 600);
    assert.equal(p.length, 2);
    assert.ok(Math.abs(p[0].x) < 1e-9); near(p[1].x, 1);
  });
  test('a sum without x is a level line; x outside Graph mode is not allowed', () => {
    const f = C(['2', '+', '3']);
    assert.equal(f.usesX, false); assert.equal(f(7), 5);
    const c = makeCalc(); c.keys(X);
    assert.ok(!c.state.tokens.some(t => t.v === 'x'));
  });
  test('the axis labels: steps of 1, 2 or 5, degrees, and fractions of π', () => {
    assert.deepEqual([...g.ticks(-10, 10, 600).ticks.map(t => t.v)], [-10, -5, 0, 5, 10]);
    assert.equal(g.ticks(0.1, 0.4, 600).step, 0.05);
    assert.ok(g.ticks(-360, 360, 600, 'deg').ticks.some(t => t.text.replace(/[‎‏]/g, '') === '90°'));
    const pi = g.ticks(-7, 7, 600, 'pi').ticks.map(t => t.text.replace(/[‎‏]/g, ''));
    assert.ok(pi.includes('π') && pi.includes('−2π'), pi.join(' '));
    assert.equal(g.piText(Math.PI / 2, 1e-12), 'π/2');
    assert.equal(g.piText(1, 1e-12), '');
  });
  test('values are shown only to the digits that are known', () => {
    assert.equal(g.num(2.0000000312, 1e-7), '2');
    assert.equal(g.num(0.57735026919, 1e-9), '0.57735027');
    assert.equal(g.num(1e-17, 1e-15), '0'); // nearer 0 than can be known
    assert.equal(g.num(1e-17, 0).replace('−', '-'), '1e-17'); // known exactly
  });
});

describe('graph mode', () => {
  const X = 'const:x';
  test('sideways on a phone, the graph has a column to itself', () => {
    // The fake page has no layout, so this only guards the rules; the look is checked in a browser
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    const css = page.slice(page.indexOf('@media (orientation: landscape) and (max-height: 540px) {\n    [data-mode="grf"] .face {'));
    assert.match(css.slice(0, 600), /grid-template-areas: "bar display display" "tape display display" "tape sci keys"/);
    assert.match(page, /\[data-mode="grf"\] \.keys \.key \{ aspect-ratio: auto; height: clamp\(34px, 6vh, 56px\)/); // upright: all nine rows fit
    assert.match(page, /@media \(orientation: landscape\) \{ \[data-mode="grf"\] \.graph \{ min-height: 0; \} \}/);
  });
  test('upright on a small phone, the sum and the sliders are held to a height', () => {
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    assert.match(page, /\[data-mode="grf"\] \.display \{ padding-bottom: 6px; max-height: 126px; \}/);
    assert.match(page, /\[data-mode="grf"\] \.g-stage \{ min-height: 68px; container-type: size; \}/);
    assert.match(page, /@container \(max-height: 146px\)/);
  });
  test('the note about the rates can leave out its opening words on a small phone', () => {
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    assert.match(page, /\.cur-foot p:not\(\.old\) \.cur-mid \{ display: none; \}/); // never when the rates are old
  });
  test('on a small phone, a long sum in Currency or Convert keeps to its height', () => {
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    for (const h of [130, 96, 76]) assert.ok(page.includes(`:is([data-mode="cur"], [data-mode="con"]) .display { max-height: ${h}px;`), String(h));
  });
  test('Graph comes after Scientific, and M moves on to Currency', () => {
    const c = makeCalc(); c.raw.setMode('sci');
    c.keydown('m'); assert.equal(c.state.mode, 'grf');
    c.keydown('m'); assert.equal(c.state.mode, 'cur');
  });
  test('the sum on the calculator is put aside while drawing, and is back after', () => {
    const c = makeCalc(); c.type('12+3');
    c.raw.setMode('grf');
    assert.equal(c.display, '0');
    c.keys(X, 'post:²');
    assert.equal(c.display, 'x²');
    c.raw.setMode('basic');
    assert.equal(c.display, '12+3'.replace('+', ' + '));
    c.raw.setMode('grf');
    assert.equal(c.display, 'x²');
  });
  test('the scientific keys work in Graph mode; x types nowhere else', () => {
    const c = makeCalc(); c.raw.setMode('grf');
    assert.equal(c.el('sciWrap').inert, false);
    assert.equal(c.el('graph').inert, false);
    c.raw.setMode('sci');
    assert.equal(c.el('graph').inert, true);
    c.keys('2', X);
    assert.equal(c.display, '2');
  });
  test('x on the keyboard types x in Graph mode, and × everywhere else', () => {
    const c = makeCalc(); c.raw.setMode('grf');
    c.keydown('x'); c.keydown('+'); c.keydown('X');
    assert.equal(c.display, 'x + x');
    const b = makeCalc(); b.type('2'); b.keydown('x');
    assert.equal(b.state.tokens.at(-1).v, '×');
  });
  test('= fits the view; it adds nothing to history and keeps the curve', () => {
    const c = makeCalc(); c.raw.setMode('grf');
    c.keys(X, 'post:²', '=');
    assert.equal(c.display, 'x²');
    assert.equal(c.storage.get('calculator-history'), undefined);
    const st = c.raw.graph.state();
    assert.ok(st.view.uy > 0 && st.view.ux > 0);
  });
  test('three curves: each chip picks the one being typed into', () => {
    const c = makeCalc(); c.raw.setMode('grf');
    c.keys(X);
    c.el('gFns').children[1].click();
    c.keys('2', X);
    assert.equal(c.el('prevText').textContent, 'y₂ =');
    const st = c.raw.graph.state();
    assert.deepEqual(st.fns[0], [{ t: 'const', v: 'x', neg: false }]);
    assert.equal(st.fns[1].length, 2);
    assert.equal(st.active, 1);
  });
  test('the line under the sum says what the curve does, in words', () => {
    const c = makeCalc(); c.raw.setMode('grf');
    c.keys(X, 'post:²', '-', '4');
    const s = c.raw.graph.summary();
    assert.match(s, /crosses the x-axis at −2 and 2/);
    assert.match(s, /lowest point \(0, −4\)/);
  });
  test('the curves and view are kept between visits; damaged ones are dropped', () => {
    const c = makeCalc(); c.raw.setMode('grf'); c.keys(X, 'post:²');
    {
      const saved = c.storage.get('calculator-graph');
      assert.ok(saved && JSON.parse(saved).fns[0].length === 2);
      const d = makeCalc({ saved: { 'calculator-graph': saved, 'calculator-mode': JSON.stringify({ mode: 'grf' }) } });
      assert.equal(d.display, 'x²');
      const bad = JSON.stringify({ fns: [[{ t: 'const', v: 'alert(1)' }], 'nope'], active: 7, view: { cx: 'a' } });
      const e = makeCalc({ saved: { 'calculator-graph': bad, 'calculator-mode': JSON.stringify({ mode: 'grf' }) } });
      assert.equal(e.display, '0');
      assert.equal(e.raw.graph.state().active, 0);
    }
  });
});

describe('loan charts under an EMI', () => {
  const c = makeCalc(), F = c.raw.fin;
  const loan = (P, R, N, opt = {}) => F.compute('emi', { P: String(P), R: String(R), N: String(N), E: opt.E ? String(opt.E) : '' }, { find: opt.find || 'emi', every: opt.every || 1 });
  const chart = (r, view) => { const x = r.chart; return F.chartData(view, x.P, x.R, x.E, x.k, x.p, x.schedule); };
  // Worked out here from the textbook formula, not the app's own
  const emiOf = (P, R, n) => { const r = R / 1200, g = (1 + r) ** n; return P * r * g / (g - 1); };
  const r = loan(1000000, 8.5, 240);
  const E = Math.round(emiOf(1e6, 8.5, 240) * 100) / 100;
  const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

  test('every EMI, loan amount and tenure answer carries its chart', () => {
    assert.equal(r.chart.E, E); assert.equal(r.chart.k, 240); assert.equal(r.chart.schedule.length, 240);
    const t = loan(1000000, 8.5, '', { find: 'tenure', E: 8678.23 });
    assert.equal(t.chart.k, 240);
    const l = loan('', 8.5, 240, { find: 'loan', E: 8678.23 });
    near(l.chart.P, 1e6, 1);
  });
  test('balance: from the loan to 0, with interest paid so far rising to the total', () => {
    const d = chart(r, 'balance');
    assert.equal(d.xs.length, 241); assert.equal(d.xs[0], 0); assert.equal(d.xs[240], 20);
    assert.equal(d.series[0].ys[0], 1e6); assert.equal(d.series[0].ys[240], 0);
    const totalInterest = r.schedule.reduce((a, s) => a + s.pay, 0) - 1e6;
    near(d.series[1].ys[240], totalInterest);
  });
  test('balance: half repaid at the first EMI that leaves half or less', () => {
    // Balance after i EMIs: P(1+r)^i − E((1+r)^i − 1)/r
    const rr = 8.5 / 1200, bal = i => 1e6 * (1 + rr) ** i - E * ((1 + rr) ** i - 1) / rr;
    let i = 1; while (bal(i) > 5e5) i++;
    const d = chart(r, 'balance');
    assert.equal(d.mark.i, i);
    assert.match(d.summary, new RegExp(`Half is repaid after ${Math.floor(i / 12)} years ${i % 12} months`));
  });
  test('interest split: the first EMI, and the one where principal overtakes interest', () => {
    const d = chart(r, 'split');
    near(d.series[0].ys[0], 1e6 * 8.5 / 1200);       // interest on the whole loan
    near(d.series[1].ys[0], E - 1e6 * 8.5 / 1200);
    // Principal ≥ interest once the balance is at most E / 2r
    const rr = 8.5 / 1200, bal = i => 1e6 * (1 + rr) ** i - E * ((1 + rr) ** i - 1) / rr;
    let i = 0; while (bal(i) > E / (2 * rr)) i++;
    assert.equal(d.mark.i, i); // the (i + 1)th EMI
    assert.match(d.summary, new RegExp(`From EMI ${i + 1},`));
    d.xs.forEach((_, j) => near(d.series[0].ys[j] + d.series[1].ys[j], r.schedule[j].pay));
  });
  test('a short loan pays more principal than interest from the first EMI', () => {
    assert.match(chart(loan(100000, 12, 12), 'split').summary, /From the first instalment, more of each goes to the loan/);
  });
  test('by tenure: this tenure is marked, with 5 years either side', () => {
    const d = chart(r, 'tenure');
    assert.equal(d.xs[d.mark.i], 20);
    near(d.series[0].ys[d.mark.i], emiOf(1e6, 8.5, 240));
    const j = d.xs.indexOf(15);
    near(d.series[0].ys[j], emiOf(1e6, 8.5, 180));
    assert.match(d.summary, /Over 15 years: ₹ 9,847\.40 a month/);
  });
  test('by tenure: an odd tenure (150 months) is a point of its own', () => {
    const d = chart(loan(500000, 9, 150), 'tenure');
    assert.equal(d.xs[d.mark.i], 12.5);
    assert.ok(d.xs.every((x, j) => !j || x > d.xs[j - 1]));
  });
  test('by rate: 0% to 20%, this rate marked, and what 1% more costs', () => {
    const d = chart(r, 'rate');
    assert.equal(d.xs[0], 0); assert.equal(d.xs.at(-1), 20); assert.equal(d.xs[d.mark.i], 8.5);
    near(d.series[0].ys[0], 1e6 / 240); // no interest: the loan in equal parts
    const up = emiOf(1e6, 9.5, 240) - emiOf(1e6, 8.5, 240);
    assert.match(d.summary, new RegExp(`adds about ₹ ${up.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} a month`));
  });
  test('quarterly instalments: one point each, called instalments', () => {
    const q = loan(1000000, 8.5, 240, { every: 3 }), d = chart(q, 'split');
    assert.equal(d.xs.length, 80);
    assert.equal(d.xs[3], 1); // the 4th quarterly instalment is at a year
    assert.match(d.tip(0)[0], /^instalment 1/);
  });
  test('the tip reads the values at a point', () => {
    const t = chart(r, 'balance').tip(12);
    assert.match(t[0], /^After 1 year \(EMI 12\)/);
    assert.equal(t[1][0], 'Balance'); assert.equal(t[1][1].replace(/[‎‏]/g, ''), `₹ ${r.schedule[11].balance.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`);
  });
  test('short amounts on the axis', () => {
    assert.equal(F.moneyShort(0), '₹0');
    assert.equal(F.moneyShort(500000), '₹500k');
    assert.equal(F.moneyShort(1500000), '₹1.5M');
    assert.equal(F.moneyShort(250), '₹250');
  });
  test('a damaged saved chart choice does not stop Finance working', () => {
    const bad = makeCalc({ saved: { 'calculator-finance': JSON.stringify({ chart: '<b>nope' }) } });
    assert.equal(bad.raw.fin.compute('emi', { P: '100000', R: '9', N: '12' }, {}).chart.k, 12);
  });
});

describe('graph: equations, polar curves and sliders', () => {
  const X = 'const:x', Y = 'const:y', T = 'const:θ';
  // Types keys into curve 1 in Graph mode; returns the calculator, the graph API and the function
  const typedIn = (keys, rad) => {
    const c = makeCalc(); c.raw.setMode('grf'); if (rad) c.keys('angle'); c.keys(keys);
    return { c, g: c.raw.graph, f: c.raw.graph.fn(c.state.tokens) };
  };
  const view = { x0: -10, x1: 10, y0: -20 / 3, y1: 20 / 3 };
  const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);

  test('what kind of curve: y = f(x), polar with θ, an equation with =', () => {
    assert.equal(typedIn([X, 'post:²']).f.kind, 'y');
    assert.equal(typedIn(['2', T]).f.kind, 'polar');
    assert.equal(typedIn([X, 'rel', Y]).f.kind, 'eq');
  });
  test('mixed letters are explained, not drawn', () => {
    const { c, f } = typedIn([Y, '+', X]);
    assert.equal(f, null);
    assert.match(c.preview, /add = to make an equation/);
    assert.ok(c.previewIsError);
    assert.match(typedIn([T, '+', X]).c.preview, /polar curve uses θ alone/);
    assert.match(typedIn([X, 'rel', T]).c.preview, /An equation uses x and y/);
  });
  test('= closes open brackets, and only one = goes in', () => {
    const { c } = typedIn(['fn:sin', X, 'rel', Y, 'rel', '2']);
    assert.equal(c.display, 'sin(x) = y × 2'); // the second = is refused; a number after a letter multiplies
  });
  test('letters and = do nothing outside Graph mode', () => {
    const c = makeCalc(); c.raw.setMode('sci'); c.keys('2', Y, 'rel', 'const:a');
    assert.equal(c.display, '2');
  });
  test('a letter before a function gets a dot: a·sin, not asin', () => {
    assert.equal(typedIn(['const:a', 'fn:sin', T, ')']).c.display, 'a·sin(θ)');
  });

  test('the circle x² + y² = 25: every drawn point is on it, and it crosses the axes at ±5', () => {
    const { g, f } = typedIn([X, 'post:²', '+', Y, 'post:²', 'rel', '2', '5']);
    const { lines } = g.implicit(f, view, 600, 400);
    assert.ok(lines.length > 400);
    for (let k = 0; k < lines.length; k += 2) near(Math.hypot(lines[k], lines[k + 1]), 5, 1e-5);
    const ax = g.implicitAxes(f, view, 600);
    assert.deepEqual([...ax.xs.map(r => r.x)], [-5, 5]);
    assert.deepEqual([...ax.ys.map(r => r.x)], [-5, 5]);
  });
  test('y = 1 ÷ x as an equation: no line drawn across x = 0', () => {
    const { g, f } = typedIn([Y, 'rel', '1', '÷', X]);
    const { lines } = g.implicit(f, view, 600, 400);
    assert.ok(lines.length > 100);
    for (let k = 0; k < lines.length; k += 4) assert.ok(lines[k] * lines[k + 2] >= 0, `a line crosses x = 0 at ${lines[k]}, ${lines[k + 2]}`);
    for (let k = 0; k < lines.length; k += 2) near(lines[k] * lines[k + 1], 1, 1e-4);
  });
  test('a circle touching the x-axis: the touch point is found once', () => {
    const { g, f } = typedIn([X, 'post:²', '+', '(', Y, '-', '5', ')', 'post:²', 'rel', '2', '5']);
    const xs = g.implicitAxes(f, view, 600).xs;
    assert.equal(xs.length, 1); assert.equal(xs[0].x, 0); assert.ok(xs[0].touch);
  });
  test('a dense equation finishes quickly', () => {
    const { g, f } = typedIn(['fn:sin', X, Y, ')', 'rel', '0', '.', '5']);
    const t = Date.now(); g.implicit(f, view, 600, 400);
    assert.ok(Date.now() - t < 2000);
  });

  test('polar r = 2 cos θ (degrees) is the circle through the origin, one turn', () => {
    const { g, f } = typedIn(['2', 'fn:cos', T, ')']);
    const turns = g.polarTurns(f);
    assert.equal(turns, 1);
    const p = g.polar(f, view, 600, 400, turns);
    p.segs.forEach(s => { for (let k = 0; k < s.length; k += 2) near(Math.hypot(s[k] - 1, s[k + 1]), 1, 1e-12); });
    const fe = g.polarFeatures(f, turns);
    assert.deepEqual([...fe.zeros.map(z => z.x)], [90, 270]);
    assert.equal(fe.far.x, 0); assert.equal(fe.far.y, 2);
  });
  test('a rose r = 2 sin 3θ (radians): one turn, through the origin every π/3, farthest at π/6', () => {
    const { g, f } = typedIn(['2', 'fn:sin', '3', T, ')'], true);
    const fe = g.polarFeatures(f, g.polarTurns(f));
    assert.equal(fe.zeros.length, 6);
    fe.zeros.forEach((z, k) => near(z.x, k * Math.PI / 3, 1e-9));
    near(fe.far.x, Math.PI / 6, 1e-7); near(fe.far.y, 2);
  });
  test('r = sec θ is the line x = 1, broken where it runs off', () => {
    const { g, f } = typedIn(['1', '÷', 'fn:cos', T, ')'], true);
    const p = g.polar(f, view, 600, 400, g.polarTurns(f));
    assert.ok(p.segs.length >= 2);
    p.segs.forEach(s => { for (let k = 0; k < s.length; k += 2) near(s[k], 1, 1e-9); });
  });
  test('a spiral r = θ never repeats: three turns', () => {
    const { g, f } = typedIn([T], true);
    assert.equal(g.polarTurns(f), 3);
  });

  test('a slider letter is read each time: moving a moves the curve', () => {
    const { g, f } = typedIn(['const:a', X]);
    assert.deepEqual([...f.params], ['a']);
    g.env.a = 3; assert.equal(f(2), 6);
    g.env.a = -0.5; assert.equal(f(2), -1);
    g.env.a = 1;
  });
  test('the summary says what a polar curve and an equation do', () => {
    const c = makeCalc(); c.raw.setMode('grf');
    c.keys(X, 'post:²', '+', Y, 'post:²', 'rel', '4');
    c.el('gFns').children[1].click();
    c.keys('2', 'fn:sin', '3', T, ')');
    const s = c.raw.graph.summary();
    assert.match(s, /curve 1 crosses the x-axis at −2 and 2; the y-axis at −2 and 2/);
    assert.match(s, /r₂ is a polar curve, θ from 0 to 360°; it passes through the origin at θ = 0°, 60°, 120°, 180°, 240° and 300°; farthest from it: r = 2, at θ = 30°/);
    assert.equal(c.el('prevText').textContent, 'r₂ =');
    c.el('gFns').children[0].click();
    assert.equal(c.el('prevText').textContent, 'Curve 1:');
  });
  test('sliders and their values are kept; damaged ones are dropped', () => {
    const c = makeCalc(); c.raw.setMode('grf'); c.keys('const:b', X);
    const saved = JSON.parse(c.storage.get('calculator-graph'));
    assert.deepEqual(saved.params.b, { v: 1, lo: -10, hi: 10 });
    saved.params.b = { v: 2.5, lo: -3, hi: 3 }; saved.params.a = { v: 'x', lo: 5, hi: 1 };
    const d = makeCalc({ saved: { 'calculator-graph': JSON.stringify(saved), 'calculator-mode': JSON.stringify({ mode: 'grf' }) } });
    assert.equal(d.raw.graph.env.b, 2.5);
    assert.equal(d.raw.graph.env.a, 1);
    assert.equal(d.display, 'bx');
  });
  test('saved curves with letters and = come back; unknown letters are dropped', () => {
    const good = [{ t: 'const', v: 'x' }, { t: 'rel' }, { t: 'const', v: 'y' }];
    const bad = [{ t: 'const', v: 'z' }];
    const d = makeCalc({ saved: { 'calculator-graph': JSON.stringify({ fns: [good, bad, []] }), 'calculator-mode': JSON.stringify({ mode: 'grf' }) } });
    const st = d.raw.graph.state();
    assert.equal(st.fns[0].length, 3); assert.equal(st.fns[1].length, 0);
  });
});

describe('graph mode, with time passing between keys and fingers on the glass', () => {
  const X = 'const:x', Y = 'const:y', T = 'const:θ';
  const graph = (opt = {}) => { const c = makeCalc(opt); c.raw.setMode('grf'); return c.wait(); };
  const slowly = (c, ks) => { ks.forEach(k => c.keys(k).wait()); return c; };
  const types = c => JSON.parse(c.storage.get('calculator-graph')).fns[0].map(t => t.v || t.fn || t.t).join(' ');

  test('a polar curve typed after a number: no error, the right words, every key saved', () => {
    const c = slowly(graph(), ['2', 'fn:sin', '3', T, ')']);
    assert.match(c.preview, /^polar, θ from 0 to 360° · through the origin .* · farthest r = 2 at θ = 30°$/);
    assert.equal(types(c), '2 sin 3 θ )');
  });
  test('changing a curve from one kind to another at any speed never stops with an error', () => {
    const kinds = [[X, 'post:²'], [Y, 'rel', X], ['2', T], ['5']];
    for (const a of kinds) for (const b of kinds) {
      const c = slowly(graph(), a);
      c.keys('clear', ...b);
      assert.doesNotMatch(c.preview, /NaN|undefined/);
      c.wait();
      assert.notEqual(c.preview, '');
    }
  });
  test('the line under the sum never describes the curve as it was before the last key', () => {
    const c = slowly(graph(), ['2']);
    assert.equal(c.preview, 'a level line at 2');
    c.keys('5');
    assert.equal(c.preview, '');
    assert.equal(c.wait().preview, 'a level line at 25');
  });
  test('going back to a curve before its points were worked out still works them out', () => {
    const c = slowly(graph(), ['2']);
    c.keys('5', 'back').wait();
    assert.equal(c.preview, 'a level line at 2');
  });

  const finger = (c, type, id, x, y = 200) => c.send('gCanvas', type, { pointerId: id, clientX: x, clientY: y });
  const pinched = () => {
    const c = slowly(graph(), [X]), start = c.raw.graph.state().view.ux;
    finger(c, 'pointerdown', 1, 280); finger(c, 'pointerdown', 2, 320);
    finger(c, 'pointermove', 1, 200); finger(c, 'pointermove', 2, 400);
    const v = c.raw.graph.state().view;
    assert.ok(Math.abs(start / v.ux - 5) < 1e-9);
    return { c, v };
  };
  test('either finger can lift first after a pinch: the zoom stays, and the other drags from there', () => {
    for (const [up, stays, x] of [[2, 1, 200], [1, 2, 400]]) {
      const { c, v } = pinched();
      finger(c, 'pointerup', up, up === 2 ? 400 : 200);
      finger(c, 'pointermove', stays, x - 10);
      const w = c.raw.graph.state().view;
      assert.equal(w.ux, v.ux);
      assert.ok(Math.abs(w.cx - (v.cx + 10 * v.ux)) < 1e-9);
      finger(c, 'pointerup', stays, x - 10);
      assert.equal(c.raw.graph.state().view.ux, v.ux);
    }
  });
  test('a finger put back after a pinch starts a new pinch from the view as it is', () => {
    const { c, v } = pinched();
    finger(c, 'pointerup', 2, 400); finger(c, 'pointerdown', 2, 300); finger(c, 'pointermove', 2, 400);
    assert.ok(Math.abs(c.raw.graph.state().view.ux - v.ux / 2) < 1e-12);
  });

  test('a past answer goes into the curve as Ans does; the curve is kept, and so are the others', () => {
    const c = makeCalc(); c.type('12×3=');
    c.raw.setMode('grf'); c.keys(X, '+');
    c.el('histBtn').click();
    c.el('histList').children[0].children[0].click();
    assert.equal(c.display, 'x + 36');
    assert.equal(c.state.justEvaluated, false);
    c.el('gFns').children[1].click();
    c.keys(X); c.el('gFns').children[0].click(); c.keys('+', '1');
    assert.equal(c.display, 'x + 36 + 1');
    c.raw.setMode('basic');
    assert.equal(c.display, '36');
  });

  test('after a click on the graph + − 0 = type; reached with Tab, they zoom and reset', () => {
    const c = slowly(graph(), [X]);
    c.pointAt('gCanvas');
    const before = c.raw.graph.state().view;
    ['+', '-', '0', '=', 'Enter'].forEach(key => assert.equal(c.send('gCanvas', 'keydown', { key }), false, key));
    assert.deepEqual(c.raw.graph.state().view, before);
    assert.equal(c.send('gCanvas', 'keydown', { key: 'ArrowLeft' }), true); // arrows type nothing, so they still move it
    c.keydown('Tab');
    const ux = c.raw.graph.state().view.ux;
    assert.equal(c.send('gCanvas', 'keydown', { key: '+' }), true);
    assert.ok(c.raw.graph.state().view.ux < ux);
  });

  test("leaving Graph mode ends a slider's sweep, and one press starts it again", () => {
    const c = graph({ frames: true }); c.keys('const:a', X).wait();
    const a = () => c.raw.graph.state().params.a.v, play = () => c.el('gParams').children[0].children[3].click();
    play(); c.frame(100).frame(100);
    assert.notEqual(a(), 1);
    c.raw.setMode('basic'); const kept = a(); c.frame(500);
    assert.equal(a(), kept);
    assert.equal(kept, Math.round(kept * 10) / 10); // ends on a value that reads cleanly
    c.raw.setMode('grf'); play(); c.frame(300).frame(300);
    assert.notEqual(a(), kept);
  });

  // An equation typed key by key: its line under the sum, and the points drawn
  const eq = ks => {
    const c = slowly(graph(), ks), g = c.raw.graph;
    const { lines } = g.implicit(g.fn(g.state().fns[0]), { x0: -10, x1: 10, y0: -6.7, y1: 6.63 }, 600, 400);
    const pts = []; for (let k = 0; k < lines.length; k += 2) pts.push([lines[k], lines[k + 1]]);
    return { c, pts };
  };
  test('(x − y)² = 0 is the line y = x, though the two sides never cross', () => {
    for (const lead of [[], ['0', '-']]) {
      const { c, pts } = eq([...lead, '(', X, '-', Y, ')', 'post:²', 'rel', '0']);
      assert.ok(pts.length > 100);
      pts.forEach(([x, y]) => assert.ok(Math.abs(x - y) < 1e-3, `${x}, ${y}`));
      assert.ok(Math.min(...pts.map(p => p[1])) < -6.6 && Math.max(...pts.map(p => p[1])) > 6.5);
      assert.equal(c.preview, 'the x-axis at 0 · the y-axis at 0');
    }
  });
  test('(x² + y² − 25)² = 0 and ∛(x² + y² − 25) = 0 are the whole circle', () => {
    const circle = [X, 'post:²', '+', Y, 'post:²', '-', '2', '5', ')'];
    for (const ks of [['(', ...circle, 'post:²', 'rel', '0'], ['fn:cbrt', ...circle, 'rel', '0']]) {
      const { c, pts } = eq(ks);
      // Within a pixel of the circle, and in every 5° of it
      pts.forEach(([x, y]) => assert.ok(Math.abs(Math.hypot(x, y) - 5) < 0.034, `${x}, ${y}`));
      assert.equal(new Set(pts.map(([x, y]) => Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI / 36)) % 72)).size, 72);
      assert.equal(c.preview, 'the x-axis at −5 and 5 · the y-axis at −5 and 5');
    }
  });
  test('coming close to 0 is not touching it, and a break is still not drawn', () => {
    assert.equal(eq(['(', X, '-', Y, ')', 'post:²', '+', '.', '0', '1', 'rel', '0']).pts.length, 0);
    const near = eq([X, 'post:²', '+', ...'.000000001', 'rel', '0']); // x² + 0.000000001 = 0 has no points
    assert.equal(near.pts.length, 0); assert.equal(near.c.preview, 'no points in view');
    const { pts } = eq([Y, 'rel', '1', '÷', X]);
    pts.forEach(([x, y]) => assert.ok(Math.abs(x * y - 1) < 0.05, `${x}, ${y}`));
  });
  test('touching without crossing is found however it is written', () => {
    const forms = [[X, 'post:²', '-', '2', X, Y, '+', Y, 'post:²', 'rel', '0'], ['fn:sqrt', '(', X, '-', Y, ')', 'post:²', ')', 'rel', '0']];
    for (const ks of forms) { const { pts } = eq(ks); assert.ok(pts.length > 100); pts.forEach(([x, y]) => assert.ok(Math.abs(x - y) < 1e-3, `${x}, ${y}`)); }
  });
  test('a curve that is level along the grid is not searched all the way across', () => {
    const c = slowly(graph(), [X, 'post:²', 'rel', '0']), g = c.raw.graph;
    const { evals } = g.implicit(g.fn(g.state().fns[0]), { x0: -10, x1: 10, y0: -6.7, y1: 6.63 }, 600, 400);
    assert.ok(evals < 20000, String(evals));
  });
  test('xy = 0 runs along both axes, x² = 0 along one', () => {
    assert.equal(eq([X, Y, 'rel', '0']).c.preview, 'runs along the x-axis and the y-axis');
    const { c, pts } = eq([X, 'post:²', 'rel', '0']);
    assert.equal(c.preview, 'runs along the y-axis · the x-axis at 0');
    assert.ok(pts.length > 50 && pts.every(([x]) => Math.abs(x) < 1e-3));
  });
});

describe('loan charts after finding a tenure', () => {
  const F = makeCalc().raw.fin;
  const chart = (view, P, R, E, every = 1) => {
    const r = F.compute('emi', { P: String(P), R: String(R), E: String(E), N: '' }, { find: 'tenure', every }), x = r.chart;
    return { r, d: F.chartData(view, x.P, x.R, x.E, x.k, x.p, x.schedule) };
  };
  const plain = s => s.replace(/[\u200e\u200f]/g, '');
  test('this loan is the EMI that was typed, with the interest in the answer', () => {
    for (const [P, R, E, every] of [[1000000, 10, 15000], [500000, 12, 40000], [100000, 0, 9000], [1000000, 9, 60000, 3]]) for (const view of ['tenure', 'rate']) {
      const { r, d } = chart(view, P, R, E, every), i = d.mark.i;
      assert.equal(d.series[0].ys[i], E);
      const interest = r.rows.find(([k]) => k === 'Total interest')[1];
      assert.equal(d.tip(i)[2][1], interest);
      assert.match(plain(d.summary), new RegExp(`^₹ ${E.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} a `));
    }
  });
  test('it sits on the curve: more time or a lower rate is always a smaller EMI', () => {
    for (const [P, R, E] of [[1000000, 10, 15000], [500000, 12, 40000]]) {
      const t = chart('tenure', P, R, E).d, q = chart('rate', P, R, E).d;
      t.xs.forEach((x, j) => { if (j) { assert.ok(x > t.xs[j - 1]); assert.ok(t.series[0].ys[j] < t.series[0].ys[j - 1]); } });
      q.xs.forEach((x, j) => { if (j) assert.ok(q.series[0].ys[j] > q.series[0].ys[j - 1]); });
    }
  });
});

describe('currency mode', () => {
  const HOUR = 3600e3, NOW = Date.now();
  // 25 currencies, as a source gives them: how many for 1 US dollar
  const table = { USD: 1, INR: 90, EUR: 0.9, GBP: 0.75, AED: 3.6725, JPY: 150, KWD: 0.3, IDR: 18000, BDT: 120, AUD: 1.5, CAD: 1.4, CHF: 0.8, CNY: 7, SGD: 1.3, THB: 34,
    MYR: 4, NPR: 144, LKR: 300, PKR: 280, SAR: 3.75, QAR: 3.64, OMR: 0.385, BHD: 0.376, ZAR: 18, SEK: 10 };
  const er = (t = NOW - HOUR, rates = table) => ({ result: 'success', base_code: 'USD', time_last_update_unix: t / 1000, time_next_update_unix: t / 1000 + 86400, rates });
  const ca = (t = NOW, rates = table) => ({ date: new Date(t).toISOString().slice(0, 10), usd: { btc: 0.00001, xau: 0.0004, ...Object.fromEntries(Object.entries(rates).map(([k, v]) => [k.toLowerCase(), v])) } });
  // A network whose answers are by host; one that isn't given fails. asked lists what was sent
  const net = (answers = { 'open.er-api.com': er() }) => {
    const asked = [];
    const fetch = async (url, opt) => { asked.push({ url, opt }); const a = answers[new URL(url).host]; if (!a) throw new TypeError('Failed to fetch'); return { ok: true, json: async () => JSON.parse(JSON.stringify(a)) }; };
    return { fetch, asked, answers };
  };
  const open = async (n = net(), saved = {}) => { const c = makeCalc({ fetch: n.fetch, saved }); c.raw.setMode('cur'); await c.raw.cur.load(); return c; };
  const row = (c, code) => c.el('curList').children[c.raw.cur.state().list.indexOf(code)];
  const amt = (c, code) => row(c, code).children[1].children[0].textContent.replace(/[\u200e\u200f]/g, '');
  const status = c => c.el('curStatus').children.map(x => (typeof x === 'string' ? x : x.textContent)).join('');

  test('opens on 1 US dollar in four others, at the latest rates', async () => {
    const c = await open();
    assert.deepEqual(['USD', 'INR', 'EUR', 'GBP', 'AED'].map(k => amt(c, k)), ['1', '90.00', '0.90', '0.75', '3.67']);
    assert.match(row(c, 'INR').children[1].children[1].textContent, /^1 USD = 90$/);
  });
  test('every currency follows each key, and sums work', async () => {
    const c = await open();
    c.type('100'); assert.equal(amt(c, 'INR'), '9,000.00');
    c.type('×3'); assert.equal(amt(c, 'INR'), '27,000.00'); assert.equal(amt(c, 'USD'), '300');
    c.type('+50%'); assert.equal(amt(c, 'EUR'), '405.00');
    c.keys('clear'); assert.equal(amt(c, 'INR'), '0.00');
    c.type('5÷0'); assert.equal(amt(c, 'INR'), '—');
    c.keys('clear'); c.type('5'); c.keys('neg'); assert.equal(amt(c, 'INR'), '−450.00');
  });
  test('tap another currency: it starts from its amount, and the next digit starts afresh', async () => {
    const c = await open(); c.type('100');
    row(c, 'INR').children[1].click();
    assert.equal(c.display, '9,000'); assert.equal(amt(c, 'USD'), '100.00');
    assert.equal(row(c, 'USD').children[1].children[1].textContent, '1 USD = 90'); // not 1 INR = 0.0111
    c.type('45'); assert.equal(c.display, '45'); assert.equal(amt(c, 'USD'), '0.50');
  });
  test('rates between two currencies that are not the dollar go through it', async () => {
    const c = await open(); row(c, 'GBP').children[1].click(); c.type('3');
    assert.equal(amt(c, 'INR'), '360.00'); // 3 ÷ 0.75 × 90
  });
  test('decimals: none for yen, three for Kuwaiti dinar, four figures under 1', () => {
    const { text } = makeCalc().raw.cur;
    assert.equal(text(1234.5, 'JPY'), '1235'); assert.equal(text(1.23456, 'KWD'), '1.235');
    assert.equal(text(1 / 18000, 'USD'), '0.00005556'); assert.equal(text(0.5, 'USD'), '0.50'); assert.equal(text(0, 'USD'), '0.00');
    assert.equal(text(1e-30, 'USD'), '0.00');
  });
  test('lakh grouping and Indian digits', async () => {
    const c = await open(); c.type('10000');
    c.raw.setLakh(true); assert.equal(amt(c, 'INR'), '9,00,000.00');
    c.raw.applyNumerals('deva'); assert.equal(amt(c, 'INR'), '९,००,०००.००');
  });

  test('add, change, swap and remove currencies; two always stay', async () => {
    const c = await open(), list = () => c.raw.cur.state().list.join();
    const send = (el, v) => { el.value = v; (el.listeners.change || []).forEach(f => f({ target: el })); };
    send(c.el('curAdd'), 'BDT'); assert.equal(list(), 'USD,INR,EUR,GBP,AED,BDT'); assert.equal(amt(c, 'BDT'), '120.00');
    send(row(c, 'EUR').children[0].children[2], 'JPY'); assert.equal(list(), 'USD,INR,JPY,GBP,AED,BDT');
    send(row(c, 'JPY').children[0].children[2], 'INR'); assert.equal(list(), 'USD,JPY,INR,GBP,AED,BDT');
    row(c, 'USD').children[2].click(); // the one being typed into
    assert.equal(c.raw.cur.state().active, 'JPY'); assert.equal(c.display, '150');
    ['JPY', 'GBP', 'AED', 'BDT'].forEach(k => { const r = row(c, k); if (r) r.children[2].click(); });
    assert.equal(c.raw.cur.state().list.length, 2);
  });
  test('the drop-downs list major currencies first, and every currency once', async () => {
    const c = await open(), groups = el => el.children.filter(x => x.label).map(g => [g.label, g.children.map(o => o.value)]);
    const usd = groups(row(c, 'USD').children[0].children[2]);
    assert.deepEqual(usd.map(g => g[0]), ['Major currencies', 'Gulf and neighbours', 'All others']);
    assert.equal(usd[0][1].slice(0, 5).join(), 'USD,EUR,GBP,INR,JPY');
    const all = usd.flatMap(g => g[1]);
    assert.equal(all.length, Object.keys(table).length); assert.equal(new Set(all).size, all.length);
    const add = groups(c.el('curAdd')).flatMap(g => g[1]);
    assert.equal(add[0], 'JPY'); assert.ok(!add.includes('USD')); // those in the list aren't offered again
    const none = await open(net({})); // before any rates: all of them, for choosing
    const every = groups(row(none, 'USD').children[0].children[2]).flatMap(g => g[1]);
    assert.deepEqual([...every].sort(), [...none.raw.cur.codes].sort());
  });
  test("the calculator's sum waits, and the amount is kept between visits", async () => {
    const n = net(), c = makeCalc({ fetch: n.fetch }); c.type('7+8');
    c.raw.setMode('cur'); await c.raw.cur.load(); c.type('250');
    c.raw.setMode('grf'); assert.equal(c.display, '0'); c.raw.setMode('basic'); assert.equal(c.display, '7 + 8');
    c.raw.setMode('cur'); assert.equal(c.display, '250');
    const d = makeCalc({ saved: Object.fromEntries(c.storage) });
    assert.equal(d.display, '250'); assert.equal(amt(d, 'INR'), '22,500.00'); // no network needed
  });

  test('privacy: the requests never say how much, or which currencies', async () => {
    const n = net({ 'api.frankfurter.dev': { base: 'USD', rates: {} } }), c = await open(n);
    c.type('98765'); row(c, 'GBP').children[1].click(); await c.raw.cur.load(true); await c.raw.cur.openTrend();
    assert.equal(n.asked.length, 5);
    n.asked.forEach(({ url, opt }) => {
      assert.doesNotMatch(url, /98765|INR|GBP|EUR|AED/i);
      assert.equal(opt.credentials, 'omit'); assert.equal(opt.referrerPolicy, 'no-referrer'); assert.equal(opt.body, undefined);
    });
  });
  test('nothing is asked for until the mode is opened, and only when newer rates are due', async () => {
    const n = net(), c = makeCalc({ fetch: n.fetch });
    assert.equal(n.asked.length, 0);
    c.raw.setMode('cur'); await c.raw.cur.load(); c.raw.setMode('basic'); c.raw.setMode('cur');
    assert.equal(n.asked.length, 1);
    const due = { t: NOW - 30 * HOUR, next: NOW - 6 * HOUR, src: 'er', r: table }, m = net();
    await open(m, { 'calculator-rates': JSON.stringify(due) });
    assert.equal(m.asked.length, 1);
  });
  test('the second source is used when the first fails, and its crypto and metals are left out', async () => {
    const n = net({ 'cdn.jsdelivr.net': ca() }), c = await open(n);
    assert.equal(n.asked.length, 2); assert.equal(amt(c, 'INR'), '90.00');
    assert.match(status(c), /Rates by currency-api$/);
    assert.equal(c.raw.cur.state().rates.r.BTC, undefined); assert.equal(c.raw.cur.state().rates.r.XAU, undefined);
  });
  test('a stale first source gives way to a newer second one', async () => {
    const c = await open(net({ 'open.er-api.com': er(NOW - 100 * HOUR, { ...table, INR: 80 }), 'cdn.jsdelivr.net': ca() }));
    assert.equal(amt(c, 'INR'), '90.00');
  });
  test('no network: the last rates stay, with their date and how old they are', async () => {
    const c = await open(net({}), { 'calculator-rates': JSON.stringify({ t: NOW - 5 * 24 * HOUR, next: NOW - 4 * 24 * HOUR, src: 'er', r: table }) });
    assert.equal(amt(c, 'INR'), '90.00');
    assert.match(status(c), /^5 days old: mid-market rates of \d+ \w+ \d{4}, couldn't update · Rates by Exchange Rate API$/);
  });
  test('no network and no rates: no amounts are made up', async () => {
    const c = await open(net({}));
    assert.equal(amt(c, 'INR'), '—'); assert.match(status(c), /^No rates yet\. Connect to the internet/);
    row(c, 'INR').children[1].click(); c.type('12'); assert.equal(c.display, '12');
  });
  test('damaged or wrong tables are refused, and so are damaged saved ones', async () => {
    for (const bad of [{}, null, er(NOW, { USD: 1 }), er(NOW, { ...table, INR: '90' }), er(NOW, { ...table, USD: 2 }), er(NOW + 90 * HOUR), { ...er(), base_code: 'EUR' }, { ...er(), result: 'error' }]) {
      assert.equal(amt(await open(net({ 'open.er-api.com': bad })), 'INR'), '—');
    }
    const c = await open(net({ 'open.er-api.com': er(NOW, { ...table, EUR: -1 }) }));
    assert.equal(amt(c, 'EUR'), '—'); assert.equal(amt(c, 'INR'), '90.00');
    const d = await open(net({}), { 'calculator-rates': '{"t":1', 'calculator-currency': JSON.stringify({ list: ['<b>', 'INR', 'INR'], tokens: [{ t: 'x' }] }) });
    assert.equal(d.raw.cur.state().list.join(), 'USD,INR,EUR,GBP,AED');
  });
  const lastGood = (days = 1.25, r = table) => ({ 'calculator-rates': JSON.stringify({ t: NOW - days * 24 * HOUR, next: NOW - HOUR, src: 'er', r }) });
  test('a rate that jumps by more than a tenth is used only if the other source says the same', async () => {
    // the other source has it right: its rates are used
    const a = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 75 }), 'cdn.jsdelivr.net': ca() }), c = await open(a, lastGood());
    assert.equal(a.asked.length, 2); assert.equal(amt(c, 'INR'), '90.00'); assert.match(status(c), /Rates by currency-api$/);
    // both say so: the rupee did fall
    const d = await open(net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 120 }), 'cdn.jsdelivr.net': ca(NOW, { ...table, INR: 121 }) }), lastGood());
    assert.equal(amt(d, 'INR'), d.raw.cur.state().rates.src === 'er' ? '120.00' : '121.00');
    // any major currency counts, not only the rupee
    const e = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, EUR: 1.1 }), 'cdn.jsdelivr.net': ca() }), f = await open(e, lastGood());
    assert.equal(amt(f, 'EUR'), '0.90');
    // an ordinary day needs one source
    const g = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 91.2, JPY: 146 }) }), h = await open(g, lastGood());
    assert.equal(g.asked.length, 1); assert.equal(amt(h, 'INR'), '91.20');
  });
  test('two sources that disagree, or no second one: the last good rates stay, and it says why', async () => {
    for (const second of [{ 'cdn.jsdelivr.net': ca(NOW, { ...table, INR: 200 }) }, {}]) {
      const n = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 75 }), ...second }), c = await open(n, lastGood());
      assert.equal(n.asked.length, 2); assert.equal(amt(c, 'INR'), '90.00');
      assert.match(status(c), /^Mid-market rates of \d+ \w+ \d{4}, kept: newer ones look wrong · Rates by Exchange Rate API$/);
      assert.equal(JSON.parse(c.storage.get('calculator-rates')).r.INR, 90);
      await c.raw.cur.load(true); assert.match(c.el('hudText').textContent, /new rates look wrong/i);
      // and when they come right, they are used
      n.answers['open.er-api.com'] = er(NOW - HOUR, { ...table, INR: 90.4 }); await c.raw.cur.load(true);
      assert.equal(amt(c, 'INR'), '90.40'); assert.doesNotMatch(status(c), /kept/);
    }
  });
  test('newer rates that look wrong are mentioned even when the other source has only older ones', async () => {
    const n = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 75 }), 'cdn.jsdelivr.net': ca(NOW - 72 * HOUR) }), c = await open(n, lastGood());
    assert.equal(amt(c, 'INR'), '90.00'); assert.match(status(c), /, kept: newer ones look wrong · /);
    await c.raw.cur.load(true); assert.match(c.el('hudText').textContent, /new rates look wrong/i);
    // older ones from both are simply not newer
    const d = await open(net({ 'open.er-api.com': er(NOW - 60 * HOUR), 'cdn.jsdelivr.net': ca(NOW - 72 * HOUR) }), lastGood());
    assert.doesNotMatch(status(d), /kept|couldn't/); await d.raw.cur.load(true); assert.match(d.el('hudText').textContent, /^These are the latest/);
  });
  test('a pop-up that says something failed has no tick beside it', async () => {
    const n = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 75 }) }), c = await open(n, lastGood()), ticked = () => !c.el('hud').classList.contains('failed');
    await c.raw.cur.load(true); assert.equal(ticked(), false); // they look wrong
    n.answers['open.er-api.com'] = null; await c.raw.cur.load(true);
    assert.equal(c.el('hudText').textContent, "Couldn't get new rates"); assert.equal(ticked(), false);
    n.answers['open.er-api.com'] = er(NOW - HOUR, { ...table, INR: 90.4 }); await c.raw.cur.load(true);
    assert.equal(c.el('hudText').textContent, 'Rates updated'); assert.equal(ticked(), true);
    const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    assert.match(page, /\.hud\.failed svg \{ display: none; \}/);
    for (const m of page.matchAll(/hud\(("Couldn't [^"]*")([^;]*)/g)) assert.match(m[2], /^, true\)/, `${m[1]} is shown with a tick`);
  });
  test('after months away a larger move is no surprise', async () => {
    const n = net({ 'open.er-api.com': er(NOW - HOUR, { ...table, INR: 104 }) }), c = await open(n, lastGood(60));
    assert.equal(n.asked.length, 1); assert.equal(amt(c, 'INR'), '104.00');
  });
  test('on the first visit, and in saved rates, a slipped decimal is refused', async () => {
    const slipped = { ...table, INR: 9.29 };
    assert.equal(amt(await open(net({ 'open.er-api.com': er(NOW - HOUR, slipped) })), 'INR'), '—');
    assert.equal(amt(await open(net({ 'open.er-api.com': er(NOW - HOUR, slipped), 'cdn.jsdelivr.net': ca() })), 'INR'), '90.00');
    assert.equal(amt(await open(net({}), lastGood(1.25, slipped)), 'INR'), '—');
  });

  const past = { base: 'USD', rates: { '2026-12-24': { INR: 92, EUR: 0.8 }, '2026-10-01': { INR: 80, EUR: 0.8 }, '2026-12-01': { INR: 90, EUR: 0.9 }, '2026-12-10': { INR: 94, EUR: 0.8 } } };
  test('trend: days in order, a pair worked out, and a month counted from the last day', () => {
    const { readTrend, trendOf, trendSummary } = makeCalc().raw.cur, days = readTrend(past);
    assert.deepEqual([...trendOf(days, 'USD', 'INR', 30).map(p => p.v)], [90, 94, 92]);
    assert.equal(trendOf(days, 'USD', 'INR', 92).length, 4);
    assert.equal(trendOf(days, 'EUR', 'INR', 30)[0].v, 100);
    assert.equal(trendOf(days, 'USD', 'AED', 92).length, 0);
    assert.equal(trendSummary(trendOf(days, 'USD', 'INR', 30), 'USD', 'INR'), 'USD is up 2.22% against INR since 1 Dec 2026. Highest 94 on 10 Dec 2026, lowest 90 on 1 Dec 2026.');
    assert.match(trendSummary(trendOf(days, 'INR', 'USD', 30), 'INR', 'USD'), /^INR is down 2\.17% against USD/);
    [null, {}, { base: 'EUR', rates: past.rates }, { base: 'USD', rates: {} }].forEach(j => assert.equal(readTrend(j), null));
  });
  test('trend: a currency the bank has no rates for is named', async () => {
    const c = await open(net({ 'open.er-api.com': er(), 'api.frankfurter.dev': past }));
    row(c, 'AED').children[1].click(); await c.raw.cur.openTrend();
    assert.ok(c.el('curTrendBody').children.some(x => /has no rates for AED\.$/.test(x.textContent)));
  });
});

describe('convert mode', () => {
  const open = (kind, saved = {}) => { const c = makeCalc({ saved }); c.raw.setMode('con'); if (kind) c.raw.con.set(kind); return c; };
  const at = (c, u) => c.el('conList').children[c.raw.con.state().list.indexOf(u)];
  const amt = (c, u) => at(c, u).children[1].children[0].textContent.replace(/[\u200e\u200f]/g, '');
  const rate = (c, u) => at(c, u).children[1].children[1].textContent;
  const note = c => c.el('conStatus').textContent;
  const send = (el, v) => { el.value = v; el.listeners.change.forEach(f => f({ target: el })); };
  const { kinds: K, convert } = makeCalc().raw.con;
  const near = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(b), 1e-12), `${m}: ${a}, not ${b}`);

  test('all 14 kinds, each opening on a sound list of its own units', () => {
    assert.equal(Object.values(K).map(k => k.name).join(), 'Length,Area,Weight,Temperature,Volume,Speed,Time,Data,Fuel,Power,Energy,Pressure,Angle,Force');
    for (const id in K) {
      const c = open(id), s = c.raw.con.state();
      assert.ok(s.list.length >= 3 && s.list.every(u => K[id].units[u]), id);
      s.list.forEach(u => assert.match(amt(c, u), /^−?[\d,.]+$/, `${id} ${u}`));
      const n = K[id].groups.reduce((a, g) => a + Object.keys(g[1]).length, 0);
      assert.equal(n, Object.keys(K[id].units).length, `${id}: a unit is in two groups`);
      assert.equal(new Set(Object.values(K[id].units).map(u => u[0])).size, n, `${id}: two units share a short name`);
    }
  });
  test('known values, from outside the app', () => {
    [['length', 1, 'in', 'mm', 25.4], ['length', 1, 'mi', 'ft', 5280], ['length', 1, 'chain', 'yd', 22], ['length', 1, 'chain', 'link', 100], ['length', 1, 'nmi', 'm', 1852], ['length', 1, 'hath', 'in', 18],
      ['area', 1, 'acre', 'sqft', 43560], ['area', 1, 'acre', 'dec', 100], ['area', 1, 'ha', 'sqm', 10000], ['area', 1, 'acre', 'sqm', 4046.8564224], ['area', 1, 'acre', 'guntha', 40], ['area', 1, 'bigha', 'katha', 20], ['area', 1, 'katha', 'chatak', 16], ['area', 1, 'sqmi', 'acre', 640], ['area', 1, 'sqkm', 'ha', 100], ['area', 1, 'sqm', 'sqcm', 10000], ['area', 1, 'sqft', 'sqin', 144],
      ['weight', 1, 'q', 'kg', 100], ['weight', 1, 'lb', 'oz', 16], ['weight', 1, 'st', 'lb', 14], ['weight', 1, 'ust', 'lb', 2000], ['weight', 1, 'ukt', 'lb', 2240], ['weight', 1, 'lb', 'g', 453.59237], ['weight', 8, 'tola', 'ozt', 3], ['weight', 1, 'g', 'ct', 5],
      ['temp', 100, 'c', 'f', 212], ['temp', 0, 'c', 'k', 273.15], ['temp', -40, 'f', 'c', -40], ['temp', 98.6, 'f', 'c', 37], ['temp', -459.67, 'f', 'k', 0],
      ['volume', 1, 'm3', 'l', 1000], ['volume', 1, 'usgal', 'cuin', 231], ['volume', 1, 'cuft', 'cuin', 1728], ['volume', 1, 'usgal', 'floz', 128], ['volume', 1, 'bbl', 'usgal', 42], ['volume', 1, 'ukgal', 'ukpt', 8], ['volume', 1, 'usgal', 'uspt', 8], ['volume', 1, 'cup', 'tbsp', 16], ['volume', 1, 'tbsp', 'tsp', 3],
      ['speed', 36, 'kmh', 'ms', 10], ['speed', 1, 'mph', 'kmh', 1.609344], ['speed', 1, 'knot', 'kmh', 1.852], ['speed', 60, 'mph', 'fts', 88],
      ['time', 1, 'wk', 'h', 168], ['time', 1, 'yr', 'day', 365], ['time', 1, 'yr', 'mon', 12], ['time', 1, 's', 'ms', 1000],
      ['data', 1, 'gib', 'mib', 1024], ['data', 1, 'gb', 'mb', 1000], ['data', 1, 'gib', 'byte', 1073741824], ['data', 1, 'mb', 'mbit', 8], ['data', 1, 'tib', 'gib', 1024], ['data', 1, 'pb', 'tb', 1000],
      ['fuel', 20, 'kml', 'l100', 5], ['fuel', 5, 'l100', 'kml', 20], ['fuel', 1, 'kml', 'usmpg', 2.352145833], ['fuel', 1, 'kml', 'ukmpg', 2.824809363], ['fuel', 1, 'mil', 'kml', 1.609344],
      ['power', 1, 'hp', 'w', 745.6998715822702], ['power', 1, 'ps', 'w', 735.49875], ['power', 1, 'tr', 'btuh', 12000], ['power', 1, 'tr', 'w', 3516.8528420667],
      ['energy', 1, 'kwh', 'mj', 3.6], ['energy', 1, 'kcal', 'kj', 4.184], ['energy', 1, 'btu', 'j', 1055.05585262], ['energy', 1, 'kwh', 'wh', 1000],
      ['pressure', 1, 'atm', 'mbar', 1013.25], ['pressure', 1, 'bar', 'psi', 14.503773773], ['pressure', 1, 'kgcm', 'bar', 0.980665], ['pressure', 1, 'atm', 'mmhg', 759.99989],
      ['angle', 180, 'deg', 'rad', Math.PI], ['angle', 1, 'turn', 'grad', 400], ['angle', 1, 'deg', 'asec', 3600], ['angle', 1, 'deg', 'amin', 60],
      ['force', 1, 'kgf', 'n', 9.80665], ['force', 1, 'n', 'dyn', 1e5], ['force', 1, 'lbf', 'n', 4.4482216152605], ['force', 1, 'tf', 'kgf', 1000]]
      .forEach(([k, v, a, b, want]) => assert.ok(Math.abs(convert(k, v, a, b) - want) <= 2e-8 * Math.max(1, Math.abs(want)), `${v} ${a} is ${convert(k, v, a, b)} ${b}, not ${want}`));
  });
  test('every pair of units converts there and back', () => {
    for (const k in K) for (const a in K[k].units) for (const b in K[k].units) near(convert(k, convert(k, 7, a, b), b, a), 7, `${k} ${a} ${b}`);
  });
  test('area agrees with Agri', () => {
    const c = makeCalc();
    assert.equal(c.raw.land.compute('wb', 'toLocal', { A: '1' }).main, '3 bigha 0 katha 8 chatak');
    near(convert('area', 1, 'acre', 'chatak'), 3 * 320 + 8, 'acre');
  });

  test('every unit follows each key and sum, and any can be typed into', () => {
    const c = open('length');
    assert.deepEqual(['ft', 'm', 'in', 'cm', 'yd'].map(u => amt(c, u)), ['1', '0.3048', '12', '30.48', '0.33333']);
    c.type('10+5'); assert.equal(amt(c, 'in'), '180'); assert.equal(note(c), '= 15 ft 0 in');
    at(c, 'm').children[1].click(); assert.equal(c.display, '4.572');
    c.type('1.75'); assert.equal(amt(c, 'cm'), '175'); assert.equal(note(c), '= 5 ft 8.9 in');
    c.keys('clear'); c.type('5÷0'); assert.equal(amt(c, 'cm'), '—');
  });
  test('temperature: its formula beneath, below zero with ±, and colder than possible', () => {
    const c = open('temp');
    assert.equal(amt(c, 'f'), '77'); assert.equal(rate(c, 'f'), '°C × 1.8 + 32');
    c.type('40'); c.keys('neg'); assert.equal(amt(c, 'f'), '−40'); assert.equal(note(c), '');
    c.type('0'); assert.match(note(c), /Colder/);
  });
  test('fuel: L/100 km goes the other way, and 0 km/L has none', () => {
    const c = open('fuel'); c.type('20');
    assert.equal(amt(c, 'l100'), '5'); assert.equal(rate(c, 'l100'), '1 km/L = 100 L/100 km');
    c.type('+0'); c.keys('clear'); c.type('0'); assert.equal(amt(c, 'l100'), '—');
  });
  test('mixed units: time and angle, carrying over', () => {
    const { mixed } = makeCalc().raw.con, c = open('time');
    at(c, 'min').children[1].click(); c.type('1590'); assert.equal(note(c), '= 1 d 2 h 30 min');
    const a = open('angle'); a.type('12.5'); assert.equal(note(a), '= 12° 30′ 0″');
    const fi = v => mixed(v, [[' ft', 12], [' in', 1]], true);
    assert.equal(fi(23.999), '2 ft 0 in'); assert.equal(fi(0), '0 ft 0 in'); assert.equal(fi(-18), '−1 ft 6 in'); assert.equal(fi(5.29), '0 ft 5.29 in');
  });
  test('very small and very large amounts', () => {
    const { text } = makeCalc().raw.con;
    assert.equal(text(convert('length', 1, 'mm', 'mi')), '0.00000062137'); assert.equal(text(convert('length', 125.5, 'ft', 'mi')), '0.023769');
    assert.equal(text(0), '0'); assert.equal(text(100), '100'); assert.equal(text(-2.5), '-2.5'); assert.equal(text(0.99999999), '1');
    const c = open('data'); send(c.el('conAdd'), 'bit'); send(c.el('conAdd'), 'pb'); c.type('999999999');
    assert.equal(amt(c, 'bit'), '7.9999e18'.replace('7.9999', '8')); at(c, 'bit').children[1].click(); assert.equal(c.display, '0');
    const d = open('data'); at(d, 'tb').children[1].click(); assert.equal(d.display, '0.001'); assert.equal(amt(d, 'gb'), '1');
  });

  test('the kind drop-down: each keeps its own units and amount, also between visits', () => {
    const c = open(); assert.equal(c.el('conKind').children.length, 14);
    c.type('42'); send(c.el('conKind'), 'weight'); assert.equal(c.el('conKindName').textContent, 'Weight'); assert.equal(c.display, '1');
    c.type('50'); assert.equal(amt(c, 'q'), '0.5');
    send(c.el('conAdd'), 'tola'); send(c.el('conKind'), 'length'); assert.equal(c.display, '42');
    c.raw.setMode('cur'); assert.equal(c.display, '1'); c.raw.setMode('basic'); assert.equal(c.display, '0');
    const d = makeCalc({ saved: Object.fromEntries(c.storage) }); d.raw.setMode('con');
    assert.equal(d.display, '42'); send(d.el('conKind'), 'weight'); assert.equal(d.display, '50'); assert.ok(d.raw.con.state().list.includes('tola'));
  });
  test('unit drop-downs: change, swap, add and remove', () => {
    const c = open('length'), list = () => c.raw.con.state().list.join();
    const all = at(c, 'ft').children[0].children[2].children.flatMap(g => g.children.map(o => o.value));
    assert.deepEqual([...all].sort(), Object.keys(K.length.units).sort());
    send(at(c, 'm').children[0].children[2], 'hath'); assert.equal(list(), 'ft,hath,in,cm,yd'); assert.match(note(c), /vary by place$/);
    send(at(c, 'ft').children[0].children[2], 'in'); assert.equal(list(), 'in,hath,ft,cm,yd');
    at(c, 'ft').children[2].click(); assert.equal(list(), 'in,hath,cm,yd');
    send(c.el('conAdd'), 'chain'); assert.equal(list(), 'in,hath,cm,yd,chain');
  });
  test('nothing is sent, and damaged saved lists fall back', () => {
    let asked = 0;
    const c = makeCalc({ fetch: async () => { asked++; throw new Error('no'); } }); c.raw.setMode('con'); c.type('5'); assert.equal(asked, 0);
    for (const v of ['{', 'null', '5', '{"kind":"x"}', '{"kind":"__proto__"}', '{"kind":"constructor"}', '{"kinds":{"length":{"list":["x","ft"]}}}', '{"kinds":{"length":{"list":"ft"}}}']) {
      const s = open(null, { 'calculator-convert': v }).raw.con.state();
      assert.equal(`${s.kind} ${s.list}`, 'length ft,m,in,cm,yd', v);
    }
  });
});

describe('colours, theme by theme', () => {
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const css = page.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  // A theme's colours as the browser works them out: each rule for the page or that theme, later ones winning
  const coloursOf = theme => {
    const vars = {}, mine = [':root', '[data-theme]', `[data-theme="${theme}"]`];
    for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (sel.split(',').some(x => mine.includes(x.trim()))) for (const [, k, v] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) vars[k] = v.trim();
    }
    const get = k => { const m = /^var\((--[\w-]+)\)$/.exec(vars[k]); return m ? get(m[1]) : vars[k]; };
    return get;
  };
  const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const theme of makeCalc().raw.themes) {
    test(`${theme}: buttons, small coloured text and errors can be read`, () => {
      const c = coloursOf(theme);
      for (const [ink, on] of [['--btn-ink', '--btn'], ['--accent', '--shell'], ['--err', '--shell'], ['--muted', '--shell'], ['--ink', '--shell'], ['--k-fn-ink', '--k-fn']]) {
        const r = contrast(c(ink), c(on));
        assert.ok(r >= 4.5, `${ink} ${c(ink)} on ${on} ${c(on)}: ${r.toFixed(2)}`);
      }
    });
  }
  test("Midnight's indigo and violet stay in Midnight", () => {
    const [btn, accent] = ['--btn', '--accent'].map(k => coloursOf('midnight')(k));
    for (const t of makeCalc().raw.themes.filter(x => x !== 'midnight')) { assert.notEqual(coloursOf(t)('--btn'), btn, t); assert.notEqual(coloursOf(t)('--accent'), accent, t); }
  });
});

describe('every translation is written in its own script', () => {
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const SCRIPT = { hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', as: 'Bengali', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', ur: 'Arabic', kn: 'Kannada', or: 'Oriya', ml: 'Malayalam', pa: 'Gurmukhi' };
  for (const [lang, script] of Object.entries(SCRIPT)) {
    test(`${lang}: ${script}`, () => {
      const own = new RegExp(`\\p{Script=${script}}|\\p{Script=Latin}|\\p{Script=Greek}|\\p{Script=Common}|\\p{Script=Inherited}`, 'u');
      // Its line in each table of words (hi: [...] or hi: {...}), and its entry in the list of languages
      const lines = page.split('\n').filter(l => new RegExp(`^\\s+${lang}: [\\[{]|\\{ id: '${lang}',`).test(l));
      assert.ok(lines.length >= 4, String(lines.length));
      const stray = lines.flatMap(l => [...l].filter(ch => !own.test(ch)).map(ch => `${ch} (U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`));
      assert.deepEqual(stray, []);
    });
  }
});

describe('the documents keep up with the app', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const page = read('public/index.html');
  const modes = [...page.match(/<select id="modeSelect"[\s\S]*?<\/select>/)[0].matchAll(/<option[^>]*>([^<]+)</g)].map(m => m[1]);
  for (const f of ['README.md', 'PRODUCT.md', 'CONTRIBUTING.md', '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/feature_request.yml']) {
    test(`${f} names every mode`, () => { assert.equal(modes.length, 8); assert.deepEqual(modes.filter(m => !read(f).includes(m)), []); });
  }
  test('the Guide names every Finance calculator, and counts them', () => {
    const tabs = [...page.matchAll(/id="tab-\w+" data-tab="\w+"[^>]*>([^<]+)</g)].map(m => m[1]).filter((x, i, a) => a.indexOf(x) === i);
    const line = read('docs/GUIDE.md').match(/^Choose \*\*Finance\*\* from the Mode menu\..*$/m)[0];
    const fin = [...page.match(/aria-label="Finance calculator">([\s\S]*?)<\/div>/)[1].matchAll(/role="tab"[^>]*>([^<]+)</g)].map(m => m[1]);
    assert.ok(fin.every(t => tabs.includes(t)));
    assert.deepEqual(fin.filter(t => !line.includes(`**${t}**`)), []);
    assert.match(line, new RegExp(`\\b${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][fin.length]} calculators`));
  });
  test('every document that promises privacy says that Currency goes online', () => {
    for (const f of ['README.md', 'PRODUCT.md', 'SECURITY.md', 'docs/GUIDE.md']) assert.match(read(f), /Currency mode( alone)? (uses|downloads)|Only Currency mode uses the internet/, f);
    assert.doesNotMatch(read('README.md'), /Nothing leaves your device/);
  });
  test('Appraise is for personal reference, in the documents and in the file it exports', () => {
    for (const f of ['README.md', 'PRODUCT.md', 'public/index.html']) assert.doesNotMatch(read(f), /for bank use|credit teams|discuss with sales/i, f);
    assert.match(page, /APR_CAUTION = 'For personal reference, not official figures\./);
  });
});
