# MyCoinStarter – Market Cap Calculator

A standalone, lightweight edition of the [Market Cap Calculator](https://mycoinstarter.com/crypto-market-cap-calculator) from [MyCoinStarter](https://mycoinstarter.com/).

MyCoinStarter is a free educational platform for crypto investors, offering investment guides, financial calculators, portfolio planning, exchange comparisons and daily crypto news.

## Features

- Estimate a token price from a target market cap or work backwards from a target price.
- Compare two cryptocurrencies using their prices and circulating supplies.
- Model token unlocks and burns, compare valuations and explore price multiples.
- Switch between 18 currencies (display only, not conversion).
- Export a CSV or PNG and copy a shareable scenario link.

## Getting started

Download or clone this project and open `index.html` in your browser. No installation, build, backend, dependencies, API keys or accounts are needed. It also works offline. To host it, serve the repository root as a static website (for example on GitHub Pages or SourceForge project web hosting).

All calculations run in the browser. Shared scenarios include the values you enter; an offline copy creates a compatible link to the GitHub Pages edition of this calculator.

## Development

The application uses plain HTML, CSS and JavaScript. Run the tests with Node.js:

```bash
node --test tests/*.test.mjs
```

All prices and supplies are manual inputs. The examples are hypothetical and exclude fees and taxes. This tool does not provide investment advice.

## Project Links

- [MyCoinStarter](https://mycoinstarter.com/) — Official website and investment tools.
- [GitHub](https://github.com/mycoinstarter/mycoinstarter-market-cap-calculator) — Source code and development.

## License

MIT for the standalone source code. Brand assets and trademarks are not granted under the software license; see [asset notice](assets/NOTICE.md).
