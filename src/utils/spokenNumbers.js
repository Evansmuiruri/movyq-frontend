/**
 * Spoken numbers -> digits ("two thousand five hundred" -> "2500"; Swahili "elfu mbili" with locale "sw").
 * Mirrors Backend/src/utils/entryParser.js, which is where it is tested.
 */
const EN_UNITS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const EN_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const EN_SCALES = { hundred: 100, thousand: 1000, million: 1000000 };

const SW_SMALL = {
    moja: 1, mbili: 2, tatu: 3, nne: 4, tano: 5, sita: 6, saba: 7, nane: 8, tisa: 9, kumi: 10,
    ishirini: 20, thelathini: 30, arobaini: 40, hamsini: 50, sitini: 60, sabini: 70, themanini: 80, tisini: 90,
};
const SW_SCALES = { mia: 100, elfu: 1000 };

const isEnNumberWord = (w) => w in EN_UNITS || w in EN_TENS || w in EN_SCALES;

/** Convert one run of English number words to a number. */
function englishRunToNumber(words) {
    let total = 0;
    let current = 0;
    for (const w of words) {
        if (w === 'and') continue;
        if (w in EN_UNITS) current += EN_UNITS[w];
        else if (w in EN_TENS) current += EN_TENS[w];
        else if (w === 'hundred') current = (current || 1) * 100;
        else if (w in EN_SCALES) { total += (current || 1) * EN_SCALES[w]; current = 0; }
    }
    return total + current;
}

/** Convert one run of Swahili number words to a number. */
function swahiliRunToNumber(words) {
    const ws = words;
    let total = 0;
    let i = 0;
    const isSmall = (w) => w in SW_SMALL;

    // "kumi na tano" -> 15 (tens/units joined by "na", stopping before a scale word)
    const readSmall = () => {
        let value = 0;
        while (i < ws.length) {
            if (isSmall(ws[i])) { value += SW_SMALL[ws[i]]; i += 1; }
            else break;
            if (ws[i] === 'na' && isSmall(ws[i + 1])) i += 1; else break;
        }
        return value;
    };

    while (i < ws.length) {
        const w = ws[i];
        if (w === 'na') { i += 1; continue; }
        if (w in SW_SCALES) {
            i += 1;
            const coefficient = isSmall(ws[i]) ? readSmall() : 1;
            total += SW_SCALES[w] * coefficient;
        } else if (isSmall(w)) {
            total += readSmall();
        } else {
            i += 1;
        }
    }
    return total;
}

/**
 * Replace spoken-number phrases in `text` with digits. English is always handled;
 * Swahili number words are only converted when locale is "sw" (so a name like "Mia" is safe).
 */
function normalizeNumbers(text, locale = 'en') {
    const tokens = String(text || '').split(/(\s+)/); // keep whitespace tokens
    const out = [];
    const swahili = String(locale).toLowerCase().startsWith('sw');

    const wordOf = (t) => t.toLowerCase().replace(/[^a-z-]/g, '');
    const isNum = (t) => {
        const w = wordOf(t);
        if (!w) return false;
        if (w.includes('-')) return w.split('-').every((p) => isEnNumberWord(p));
        return isEnNumberWord(w) || (swahili && (w in SW_SMALL || w in SW_SCALES));
    };

    let i = 0;
    while (i < tokens.length) {
        const t = tokens[i];
        if (/^\s+$/.test(t) || !isNum(t)) { out.push(t); i += 1; continue; }

        // Gather a run of number words (allowing "and" / "na" connectors between them)
        const words = [];
        let j = i;
        let lastNumIndex = i;
        while (j < tokens.length) {
            const tk = tokens[j];
            if (/^\s+$/.test(tk)) { j += 1; continue; }
            const w = wordOf(tk);
            if (isNum(tk)) {
                words.push(...w.split('-').filter(Boolean));
                lastNumIndex = j;
                j += 1;
            } else if ((w === 'and' || (swahili && w === 'na')) && j + 1 < tokens.length) {
                // only a connector if a number word follows
                let k = j + 1;
                while (k < tokens.length && /^\s+$/.test(tokens[k])) k += 1;
                if (k < tokens.length && isNum(tokens[k])) { words.push(w); j = k; } else break;
            } else break;
        }

        const swahiliRun = swahili && words.some((w) => w in SW_SMALL || w in SW_SCALES);
        const value = swahiliRun ? swahiliRunToNumber(words) : englishRunToNumber(words);
        // A lone "one" / "ten" inside ordinary sentences is still a number; keep it as digits
        out.push(String(value));
        i = lastNumIndex + 1;
    }
    return out.join('');
}

export { normalizeNumbers };
