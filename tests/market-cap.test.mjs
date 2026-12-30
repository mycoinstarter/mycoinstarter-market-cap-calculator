import { test } from 'node:test';
import assert from 'node:assert/strict';
import math from '../js/market-cap-math.js';
const { calculateMarketCap: calculate, scenario } = math;
const base = { price: 0.01, supply: 1e10, target: 1e9 };
test('market cap target with unchanged supply', () => {
    const r = calculate(base);
    assert.equal(r.currentCap, 1e8);
    assert.equal(r.futureCap, 1e9);
    assert.equal(r.futurePrice, 0.1);
    assert.equal(r.multiple, 10);
    assert.equal(r.change, 900);
});
test('doubling the supply halves implied future price at fixed cap', () => {
    const r = calculate({ ...base, futureSupply: 2e10 });
    assert.equal(r.futurePrice, 0.05);
    assert.equal(r.multiple, 5);
    assert.equal(r.change, 400);
});
test('price target requires greater cap with increased supply', () => {
    const r = calculate({ ...base, mode: 'price', target: 0.1, futureSupply: 2e10 });
    assert.equal(r.futureCap, 2e9);
    assert.equal(r.futurePrice, 0.1);
});
test('constant capitalization with supply growth implies a price decrease', () => {
    const r = calculate({ ...base, target: 1e8, futureSupply: 2e10 });
    assert.equal(r.futurePrice, 0.005);
    assert.equal(r.change, -50);
});
test('supply reduction can increase price at fixed cap', () => {
    const r = calculate({ ...base, target: 1e8, futureSupply: 5e9 });
    assert.equal(r.futurePrice, 0.02);
    assert.equal(r.change, 100);
});
test('tiny prices stay nonzero', () => {
    const r = calculate({ price: 1e-12, supply: 1e15, target: 1e4 });
    assert.equal(r.futurePrice, 1e-11);
    assert.ok(Math.abs(r.multiple - 10) < 1e-12);
});
test('reject invalid inputs, including zero and non-finite values', () => {
    for (const key of ['price', 'supply', 'futureSupply', 'target'])
        for (const bad of [0, -1, NaN, Infinity, '10', null])
            assert.throws(() => calculate({ ...base, [key]: bad }), RangeError);
    assert.throws(() => calculate({ ...base, mode: 'wrong' }), RangeError);
});
test('reject arithmetic overflow and underflow', () => {
    assert.throws(() => calculate({ price: 1e300, supply: 1e300, target: 1 }), RangeError);
    assert.throws(() => calculate({ price: 1e-300, supply: 1e-300, target: 1 }), RangeError);
    assert.throws(() => calculate({ ...base, target: 1e-300, futureSupply: 1e300 }), RangeError);
});
test('price/cap conversion is reversible for 1000 deterministic scenarios', () => {
    for (let i = 1; i <= 1000; i++) {
        const price = i / 100000,
            supply = 1e6 + i * 1193,
            futureSupply = supply * (1 + i / 500),
            target = i * 1388123;
        const r = calculate({ price, supply, futureSupply, target });
        const back = calculate({ price, supply, futureSupply, mode: 'price', target: r.futurePrice });
        assert.ok(Math.abs(back.futureCap - target) / target < 1e-12);
    }
});
test('match a second coin with dilution', () => {
    const r = scenario({ ...base, mode: 'compare', futureSupply: 2e10, otherPrice: 2, otherSupply: 5e8 });
    assert.equal(r.futurePrice, 0.05);
    assert.equal(r.futureCap, 1e9);
    assert.equal(r.multiple, 5);
});
test('comparison rejects invalid price and supply', () => {
    for (const bad of [0, -1, Infinity, NaN])
        assert.throws(
            () => scenario({ ...base, mode: 'compare', otherPrice: bad, otherSupply: bad }),
            RangeError,
        );
});
test('reverse mode uses price instead of cap', () =>
    assert.equal(scenario({ ...base, mode: 'price', targetPrice: 2 }).futureCap, 2e10));
