import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { questionsHttp } from '../src/lib/questions/server/http.mjs';

let directory;
const call = async url => {
  let result;
  const path = url.split('?')[0];
  await questionsHttp({ method: 'GET', url }, path, { directory, reply: (status, body) => (result = { status, body }) });
  return result;
};

describe('question files: 18_ prefix', () => {
  before(async () => {
    directory = await mkdtemp(join(tmpdir(), 'questions-'));
    await writeFile(join(directory, 'sample.txt'), 'Q1\n');
    await writeFile(join(directory, '18_adult.md'), 'Q2\n');
  });
  after(() => rm(directory, { recursive: true, force: true }));

  it('hides 18_ files without the flag', async () => {
    assert.deepEqual((await call('/api/questions')).body.files.map(f => f.name), ['sample.txt']);
    await assert.rejects(call('/api/questions/18_adult.md'), { status: 404 });
    assert.equal((await call('/api/questions/sample.txt')).body.content, 'Q1\n');
  });

  it('lists and serves 18_ files with adult=1', async () => {
    const names = (await call('/api/questions?adult=1')).body.files.map(f => f.name).sort();
    assert.deepEqual(names, ['18_adult.md', 'sample.txt']);
    assert.equal((await call('/api/questions/18_adult.md?adult=1')).body.content, 'Q2\n');
  });
});
