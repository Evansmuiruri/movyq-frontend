/**
 * Match item names read from a photo or heard by voice ("sugar", "2kg flour") to products in the catalogue.
 * Returns { matched: [{ product, quantity, unit_price, heard }], unmatched: [{ name, quantity, unit_price }] }.
 */
const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'for', 'pcs', 'pc', 'piece', 'pieces', 'packet', 'packets', 'pkt']);

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const tokens = (s) => norm(s).split(' ').filter((t) => t && !STOP.has(t));

// Plural-insensitive, so "breads" finds "Bread"
const stem = (t) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t);

function score(heard, product) {
    const a = norm(heard);
    const b = norm(product.name);
    if (!a || !b) return 0;
    if (a === b) return 1;
    const ta = tokens(heard).map(stem);
    const tb = tokens(product.name).map(stem);
    if (ta.length === 0 || tb.length === 0) return 0;
    const shared = ta.filter((t) => tb.includes(t)).length;
    if (shared === 0) {
        // partial word, e.g. "suga" -> "sugar"
        const partial = ta.some((t) => t.length >= 4 && tb.some((u) => u.startsWith(t) || t.startsWith(u)));
        return partial ? 0.45 : 0;
    }
    // everything said is in the product name -> strong; weaken when the product name has much more
    return (shared / ta.length) * 0.7 + (shared / tb.length) * 0.3;
}

export function matchProducts(items, products, { threshold = 0.5 } = {}) {
    const matched = [];
    const unmatched = [];
    for (const it of items || []) {
        let best = null;
        let bestScore = 0;
        for (const p of products || []) {
            const s = score(it.name, p);
            if (s > bestScore) { best = p; bestScore = s; }
        }
        if (best && bestScore >= threshold) {
            matched.push({ product: best, quantity: Number(it.quantity) || 1, unit_price: it.unit_price, heard: it.name });
        } else {
            unmatched.push({ name: it.name, quantity: Number(it.quantity) || 1, unit_price: it.unit_price });
        }
    }
    return { matched, unmatched };
}
