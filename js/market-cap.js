(() => {
    'use strict';
    const { scenario } = globalThis.MyCoinStarterMath;
    const $ = (id) => document.getElementById(id);
    const form = $('ci-form'),
        fields = form.elements;
    const input = (name) => fields.namedItem(name);
    const set = (key, value) => ($(key).textContent = value);
    const hosted = document.querySelector('[property="og:url"]').content;
    const nodes = [...form.querySelectorAll('input,select')];
    const fmt = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 10 });
    function num(n) {
        return n !== 0 && (Math.abs(n) < 1e-8 || Math.abs(n) >= 1e16) ? n.toExponential(6) : fmt.format(n);
    }
    let state;
    function active() {
        return nodes.filter((e) => !e.disabled);
    }
    function showMode() {
        const mode = input('mode').value;
        for (const id of ['price', 'cap', 'compare']) {
            const box = $(id + '-fields');
            box.hidden = mode !== id;
            for (const field of box.querySelectorAll('input')) field.disabled = box.hidden;
        }
        set('price-label', mode === 'compare' ? 'Coin A price per token' : 'Current price per token');
    }
    function update() {
        showMode();
        state = null;
        const p = {};
        for (const e of active()) {
            if (e.type === 'number') {
                if (e.value === '' && !e.required && !e.validity.badInput) continue;
                p[e.name] = e.valueAsNumber;
            } else p[e.name] = e.value;
        }
        try {
            if (!form.checkValidity())
                throw new RangeError('Enter positive numbers for the selected scenario.');
            state = { p, r: scenario(p) };
        } catch (err) {
            if (!(err instanceof RangeError)) throw err;
            set('ci-error', err.message);
        }
        $('ci-error').hidden = !!state;
        document.querySelector('.results').hidden = !state;
        if (!state) return;
        const { r } = state;
        const symbol = new Intl.NumberFormat('en-US', { style: 'currency', currency: p.currency })
            .formatToParts(1)
            .find((x) => x.type === 'currency').value;
        const money = (n) =>
            symbol +
            (/\w$/.test(symbol) ? ' ' : '') +
            (n >= 0.01 && n < 1e8 && !Number.isInteger(n) ? num(n).replace(/^(.*\.\d)$/, '$10') : num(n));
        const reverse = p.mode === 'price',
            compare = p.mode === 'compare';
        const heading = reverse
            ? 'Required market cap'
            : compare
              ? 'Coin A price at Coin B’s market cap'
              : 'Implied token price';
        const primary = money(reverse ? r.futureCap : r.futurePrice);
        set('ci-horizon', heading);
        set('ci-total', primary);
        set('ci-unit', p.currency);
        set(
            'secondary',
            reverse ? 'Target token price' : compare ? 'Coin B market cap' : 'Target market cap',
        );
        set('secondary-value', money(reverse ? r.futurePrice : r.futureCap));
        set('multiple', num(r.multiple) + '×');
        set('change', (r.change > 0 ? '+' : '') + num(r.change) + '%');
        const bars = [
            [compare ? 'Coin A' : 'Current', r.currentCap],
            [compare ? 'Coin B' : 'Scenario', r.futureCap],
        ];
        const max = Math.max(r.currentCap, r.futureCap);
        $('bars').replaceChildren();
        for (const [label, value] of bars) {
            const row = document.createElement('div'),
                b = document.createElement('b'),
                bar = document.createElement('div'),
                fill = document.createElement('span');
            row.className = 'ci-row';
            b.textContent = money(value);
            row.append(label, b);
            bar.className = 'bar';
            fill.style.width = (value / max) * 100 + '%';
            bar.append(fill);
            $('bars').append(row, bar);
        }
        set(
            'effect',
            money(r.futureCap) +
                ' ÷ ' +
                num(r.futureSupply) +
                ' circulating tokens = ' +
                money(r.futurePrice) +
                ' per token.',
        );
        set('message', 'Shared links include the values you enter.');
        $('rows').replaceChildren();
        const milestones = [];
        for (const factor of [0.5, 2, 5, 10]) {
            const price = p.price * factor,
                cap = price * r.futureSupply;
            if (!Number.isFinite(cap) || !cap || !Number.isFinite(price) || !price) continue;
            const tr = $('rows').insertRow(),
                button = document.createElement('button');
            button.type = 'button';
            button.textContent = factor + '×';
            button.onclick = () => {
                input('mode').value = 'price';
                input('targetPrice').value = String(price);
                update();
                $('ci-result').scrollIntoView({ block: 'nearest' });
            };
            tr.insertCell().append(button);
            tr.insertCell().textContent = money(price);
            tr.insertCell().textContent = money(cap);
            milestones.push([factor, price, cap]);
        }
        Object.assign(state, { heading, primary, bars, max, money, milestones });
    }
    function restore() {
        if (location.hash.startsWith('#scenario=')) {
            const params = new URLSearchParams(location.hash.slice(10));
            for (const e of nodes) {
                const fallback = e.tagName === 'SELECT' ? e.options[0].value : e.defaultValue;
                e.value = params.get(e.name) ?? fallback;
                if (e.value === '' || !e.validity.valid || (e.type === 'number' && e.valueAsNumber <= 0))
                    e.value = fallback;
            }
        }
        update();
    }
    form.oninput = update;
    form.onsubmit = (e) => {
        e.preventDefault();
        if (state) $('ci-result').scrollIntoView();
    };
    form.onreset = () => {
        if (location.hash.startsWith('#scenario=')) {
            try {
                history.replaceState(null, '', location.href.split('#')[0]);
            } catch {
                location.hash = '';
            }
        }
        setTimeout(update, 0);
    };
    window.addEventListener('hashchange', restore);
    for (const button of document.querySelectorAll('[data-cap]'))
        button.onclick = () => {
            input('target').value = Number(button.dataset.cap);
            update();
        };
    $('ci-link').onclick = async () => {
        if (!state) return;
        const url = new URL(location.protocol === 'file:' ? hosted : location.href);
        url.search = '';
        url.hash = 'scenario=' + new URLSearchParams(state.p);
        try {
            await navigator.clipboard.writeText(url.href);
            set('message', 'Scenario link copied. Anyone with the link can see your inputs.');
        } catch {
            window.prompt('Copy your scenario link. It includes your inputs.', url.href);
        }
    };
    function download(blob, name) {
        if (!blob) {
            set('message', 'Export unavailable.');
            return;
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'MyCoinStarter-market-cap-' + name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    $('ci-csv').onclick = () => {
        if (!state) return;
        const { p, r, milestones } = state;
        const rows = [
            ['Input', 'Value'],
            ...Object.entries(p),
            [],
            ['Result', 'Value'],
            ...Object.entries(r),
            [],
            ['Price multiple', 'Token price', 'Required market cap'],
            ...milestones,
        ];
        download(
            new Blob(['\ufeff', rows.map((row) => row.join(',')).join('\r\n')], {
                type: 'text/csv;charset=utf-8',
            }),
            p.currency + '.csv',
        );
    };
    const brandAsset =
        'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%0A%20%20%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2218%22%20fill%3D%22%23116b56%22%2F%3E%0A%20%20%3Cg%20transform%3D%22translate(9.6%209.6)%20scale(1.4)%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%222.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%0A%20%20%20%20%3Cpath%20d%3D%22M5%2010%2016%204l11%206-11%206L5%2010Zm0%206%2011%206%2011-6M5%2022l11%206%2011-6%22%2F%3E%0A%20%20%3C%2Fg%3E%0A%3C%2Fsvg%3E%0A';
    $('ci-image').onclick = async () => {
        if (!state) return;
        const { p, r, money, primary, heading, bars, max } = state;
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 800;
        const c = canvas.getContext('2d');
        function rect(x, y, w, h, color) {
            c.fillStyle = color;
            c.fillRect(x, y, w, h);
        }
        function print(text, x, y, size, color = '#fff', width = 1080) {
            c.fillStyle = color;
            c.font = 'bold ' + size + 'px system-ui, sans-serif';
            c.fillText(text, x, y, width);
        }
        const mint = '#a2f4c8';
        rect(0, 0, 1200, 800, '#073b32');
        print('MyCoinStarter  /  Market Cap Calculator', 128, 78, 32, mint, 1000);
        print(heading + ' · ' + p.currency, 60, 166, 32);
        print(primary, 60, 262, 82, mint);
        print(
            'Price multiple   ' + num(r.multiple) + '×     /     Price change   ' + num(r.change) + '%',
            60,
            322,
            29,
        );
        bars.forEach(([label, value], i) => {
            const y = 408 + i * 126;
            print(label + ' market cap', 60, y, 26);
            c.textAlign = 'right';
            print(money(value), 1140, y, 29, '#fff', 690);
            c.textAlign = 'left';
            rect(60, y + 22, 1080, 26, '#246356');
            rect(60, y + 22, (1080 * value) / max, 26, i ? mint : '#ffc067');
        });
        print(
            'Token price   ' +
                money(p.price) +
                '  →  ' +
                money(r.futurePrice) +
                '     /     Future supply   ' +
                num(r.futureSupply),
            60,
            661,
            26,
        );
        print('Hypothetical scenario only.  ·  mycoinstarter.com', 60, 751, 24, mint);
        const logo = new Image();
        logo.src = brandAsset;
        try {
            await logo.decode();
            c.drawImage(logo, 60, 36, 48, 48);
        } catch {}
        canvas.toBlob((blob) => download(blob, p.currency + '.png'), 'image/png');
    };
    restore();
})();
