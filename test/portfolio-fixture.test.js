const assert = require('node:assert/strict');
const { access, readFile } = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');
const receipts = require('../receipts');

const root = path.join(__dirname, '..');

test('portfolio files and synthetic operation fixtures are valid', async () => {
  await access(path.join(root, 'ARCHITECTURE.md'));
  await access(path.join(root, 'legacy', 'README.md'));

  const fixture = JSON.parse(
    await readFile(path.join(__dirname, 'fixtures', 'synthetic', 'operation-cases.json'), 'utf8')
  );

  assert.equal(fixture.synthetic, true);
  fixture.cases.forEach((item) => {
    assert.equal(receipts.inspect(item.text).op, item.operationId);
    assert.equal(item.outputName, `${item.operationId}.pdf`);
  });
});
