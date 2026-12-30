// Pure, browser-local scenario calculations. No price data or network requests.
function calculateMarketCap({ price, supply, futureSupply = supply, mode = 'cap', target }) {
    if (
        ![price, supply, futureSupply, target].every(
            (v) => typeof v === 'number' && Number.isFinite(v) && v > 0,
        )
    ) {
        throw new RangeError('Enter positive, finite prices, supplies and target values.');
    }
    if (mode !== 'cap' && mode !== 'price') throw new RangeError('Choose a valid scenario type.');
    const currentCap = price * supply;
    const futureCap = mode === 'cap' ? target : target * futureSupply;
    const futurePrice = mode === 'price' ? target : target / futureSupply;
    const multiple = futurePrice / price;
    const change = (multiple - 1) * 100;
    if (
        ![currentCap, futureCap, futurePrice, multiple].every((v) => Number.isFinite(v) && v > 0) ||
        !Number.isFinite(change)
    ) {
        throw new RangeError('These values are outside the supported numeric range.');
    }
    return { currentCap, futureCap, futurePrice, multiple, change, futureSupply };
}

function scenario(inputs) {
    const { mode, targetPrice, otherPrice, otherSupply } = inputs;
    if (mode === 'compare') {
        if (![otherPrice, otherSupply].every((n) => Number.isFinite(n) && n > 0))
            throw new RangeError('Enter positive values for Coin B.');
        return calculateMarketCap({ ...inputs, mode: 'cap', target: otherPrice * otherSupply });
    }
    if (mode === 'price') return calculateMarketCap({ ...inputs, target: targetPrice });
    return calculateMarketCap(inputs);
}
const math = { calculateMarketCap, scenario };
if (typeof module !== 'undefined' && module.exports) module.exports = math;
else globalThis.MyCoinStarterMath = Object.freeze(math);
