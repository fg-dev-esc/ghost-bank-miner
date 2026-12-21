const receipts = (() => {
    function inspect(text) {
        const matches = [...text.matchAll(/\bOP[\s.:\-]*(\d+)\b/gi)];
        const ids = new Set(matches.map(match => match[1]));
        const op = ids.size === 1 ? matches[0][1] : null;
        return {
            op,
            hasOperation: ids.size > 0,
            hasConcept: /\bConcepto\s*:/i.test(text),
            extractedText: op
                ? text.slice(Math.max(0, matches[0].index - 50), matches[0].index + matches[0][0].length + 50)
                : matches.map(match => match[0]).join(', ') || 'N/A',
            status: op ? 'Exitoso' : ids.size ? 'Revisar: varias OP' : 'Revisar: sin OP'
        };
    }

    async function process(file, reader, loadWriter, progress) {
        // PDF.js can transfer its input buffer to the worker.
        const task = reader.getDocument({data: new Uint8Array(await file.arrayBuffer())});
        const pages = [];
        try {
            const pdf = await task.promise;
            for (let number = 1; number <= pdf.numPages; number++) {
                progress(number, pdf.numPages);
                const page = await pdf.getPage(number);
                const content = await page.getTextContent();
                pages.push(inspect(content.items.map(item => item.str).join(' ')));
                page.cleanup();
            }
        } finally {
            await task.destroy();
        }

        // Keep ordinary receipts with continuation pages intact.
        const split = pages.slice(1).some(page =>
            page.hasOperation || (page.hasConcept && pages[0].hasConcept)
        );
        if (!split) {
            return [{...pages[0], data: pages[0].op ? file : null}];
        }
        if (!pages.some(page => page.op)) return pages.map((page, i) => ({...page, number: i + 1}));

        const {PDFDocument} = await loadWriter();
        const source = await PDFDocument.load(await file.arrayBuffer());
        if (source.getPageCount() !== pages.length) throw new Error('Cantidad de páginas inconsistente');
        const results = [];
        for (const [index, page] of pages.entries()) {
            const output = await PDFDocument.create();
            const [copy] = await output.copyPages(source, [index]);
            output.addPage(copy);
            results.push({...page, number: index + 1, data: await output.save()});
        }
        return results;
    }

    function store(entries, result) {
        if (!result.data) return 'N/A';
        const base = result.op || `REVISAR_PAGINA_${String(result.number).padStart(3, '0')}`;
        let name = `${base}.pdf`;
        let suffix = 2;
        while (entries.has(name)) name = `${base}_${suffix++}.pdf`;
        entries.set(name, result.data);
        return name;
    }

    return {inspect, process, store};
})();

if (typeof module !== 'undefined') module.exports = receipts;
