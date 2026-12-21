const assert = require('node:assert/strict');
const test = require('node:test');
const receipts = require('../receipts');

// Simulate PDF.js and pdf-lib with synthetic text and page indices.
async function run(texts, entries = new Map()) {
    const file = new Blob(['original']);
    const reader = {
        getDocument: () => ({
            promise: Promise.resolve({
                numPages: texts.length,
                getPage: number => ({
                    getTextContent: () => ({items: [{str: texts[number - 1]}]}),
                    cleanup() {}
                })
            }),
            destroy() {}
        })
    };
    const writer = {
        PDFDocument: {
            load: () => ({getPageCount: () => texts.length}),
            create: () => ({
                copyPages: (_, indices) => indices,
                addPage(index) { this.index = index; },
                save() { return new Uint8Array([this.index]); }
            })
        }
    };
    const results = await receipts.process(file, reader, () => writer, () => {});
    const names = results.map(result => receipts.store(entries, result));
    return {names, entries, file, results};
}

test('preserves original single receipts and attachments', async () => {
    for (const texts of [['OP: 012 REF'], ['4000 OP 012 Concepto:', 'Anexo']]) {
        const {entries, file} = await run(texts);
        assert.equal(entries.get('012.pdf'), file);
    }
});

test('splits by page and avoids collisions across the whole batch', async () => {
    const {entries} = await run(['OP 001']);
    const {names} = await run(['4000 OP 001 Concepto:', '4100 op001', 'OP 002 REF'], entries);
    assert.deepEqual(names, ['001_2.pdf', '001_3.pdf', '002.pdf']);
    names.forEach((name, i) => assert.deepEqual(entries.get(name), new Uint8Array([i])));
});

test('retains missing and ambiguous pages for review', async () => {
    const {names, results} = await run(['Concepto: OP 42', 'Concepto: pago', 'OP 5 OP 6']);
    assert.deepEqual(names, ['42.pdf', 'REVISAR_PAGINA_002.pdf', 'REVISAR_PAGINA_003.pdf']);
    assert.match(results[1].status, /sin OP/);
    assert.match(results[2].status, /varias OP/);
    assert.equal((await run(['sin referencia'])).entries.size, 0);
});
