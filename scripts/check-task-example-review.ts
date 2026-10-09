import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PROJECT_EXAMPLES } from '../src/lib/workflow/project-examples';
import { getProjectExample } from '../src/lib/workflow/project-examples';
import { SAMPLE_TASK } from '../src/lib/seed-content';
import { checkWorkflowExample, normalizeExampleTask, parseWorkflowExample } from '../src/lib/workflow/example-review';
import { signExampleDraft, verifyExampleDraft } from '../src/lib/ai/example-receipt';
import { generateTaskExample } from '../src/lib/ai/task-example';

async function main() {
  const fixture = structuredClone(PROJECT_EXAMPLES[0]);
  for (const node of fixture.graph.nodes) fixture.notes[node.id] ??= '连接下一步，核对输入和输出。';
  const example = parseWorkflowExample(fixture);
  const task = normalizeExampleTask(SAMPLE_TASK);
  checkWorkflowExample(example);
  for (const broken of [null, {}, { ...fixture, graph: { ...fixture.graph, nodes: [...fixture.graph.nodes, fixture.graph.nodes[0]] } }]) {
    assert.throws(() => parseWorkflowExample(broken));
  }
  const badTarget = structuredClone(fixture); badTarget.graph.edges[0].target = 'missing';
  assert.throws(() => parseWorkflowExample(badTarget), /不存在/);
  const badOutput = structuredClone(example); badOutput.cases[0].outputs = ['错误预期'];
  assert.throws(() => checkWorkflowExample(badOutput), /预期/);
  const missingBranch = structuredClone(example); missingBranch.cases = missingBranch.cases.slice(0, 2);
  assert.throws(() => checkWorkflowExample(missingBranch), /覆盖/);
  const oldKey = process.env.TASK_EXAMPLE_SIGNING_SECRET;
  process.env.TASK_EXAMPLE_SIGNING_SECRET = 'test-only-example-signing-key';
  const receipt = signExampleDraft(task, example, 'teacher-1');
  verifyExampleDraft(receipt, task, example, 'teacher-1');
  assert.throws(() => verifyExampleDraft(receipt, task, example, 'teacher-2'), /变化/);
  assert.throws(() => verifyExampleDraft(receipt, { ...task, requirements: '新的要求' }, example, 'teacher-1'), /变化/);
  assert.throws(() => verifyExampleDraft(receipt, task, { ...example, title: '替换示例' }, 'teacher-1'), /变化/);
  assert.throws(() => verifyExampleDraft(receipt + 'x', task, example, 'teacher-1'), /无效/);
  const now = Date.now;
  try { Date.now = () => now() + 25 * 60 * 60 * 1000; assert.throws(() => verifyExampleDraft(receipt, task, example, 'teacher-1'), /过期/); }
  finally { Date.now = now; }
  let attempts = 0;
  const generated = await generateTaskExample(task, '', async () => ++attempts === 1 ? '{"invalid":true}' : JSON.stringify(fixture));
  assert.equal(attempts, 2); assert.equal(generated.title, fixture.title);
  await assert.rejects(() => generateTaskExample(task, '', async () => 'not json'), /未通过/);
  const selected = getProjectExample({ ...SAMPLE_TASK, approvedExample: { example, reviewedBy: 'teacher-1', reviewedAt: new Date().toISOString(), source: 'ai' } });
  assert.equal(selected.kind, 'reviewed'); assert.deepEqual(selected.example, example);

  // Bundle the real route handlers, replacing only external auth, database and LLM boundaries.
  const require = createRequire(import.meta.url);
  type Plugin = NonNullable<import('tsup').Options['esbuildPlugins']>[number];
  type BuildOptions = Parameters<Plugin['setup']>[0]['initialOptions'];
  const esbuild: { build: (options: BuildOptions) => Promise<unknown> } = require(require.resolve('esbuild', { paths: [require.resolve('tsup')] }));
  const dir = await mkdtemp(path.join(tmpdir(), 'task-example-routes-'));
  try {
    await esbuild.build({
      stdin: { contents: `export { POST as publish } from './src/app/api/tasks/route'; export { POST as generate } from './src/app/api/tasks/example/route'; export { state } from 'review-test-boundary';`, resolveDir: process.cwd(), loader: 'ts' },
      bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'routes.cjs'), tsconfig: 'tsconfig.json',
      plugins: [{ name: 'review-test-boundaries', setup(build) {
        build.onResolve({ filter: /^(review-test-boundary|@\/lib\/session|@\/lib\/supabase-client|coze-coding-dev-sdk|next\/server)$/ }, (args) => ({ path: args.path, namespace: 'test' }));
        build.onLoad({ filter: /.*/, namespace: 'test' }, (args) => {
          if (args.path === 'review-test-boundary') return { contents: `export const state={session:null,inserted:[],llm:'',dbError:null};` };
          if (args.path === 'next/server') return { contents: `export const NextResponse=Response;` };
          if (args.path === '@/lib/session') return { contents: `import {state} from 'review-test-boundary'; export async function getAppSession(){return state.session} export const unauthorized=()=>Response.json({error:'unauthorized'},{status:401}); export const forbiddenTeacherOnly=()=>Response.json({error:'forbidden'},{status:403});` };
          if (args.path === '@/lib/supabase-client') return { contents: `import {state} from 'review-test-boundary'; export function getSupabaseAdminClient(){return {from(){return {insert(value){if(!state.dbError)state.inserted.push(value);return {select(){return {async single(){return {data:state.dbError?null:{id:'task-1'},error:state.dbError}}}}}}}}}}` };
          return { contents: `import {state} from 'review-test-boundary'; export class Config{} export const HeaderUtils={extractForwardHeaders(){return {}}}; export class LLMClient{async invoke(){return {content:state.llm}}}` };
        });
      } }],
    });
    const routes = require(path.join(dir, 'routes.cjs')) as {
      publish: (request: Request) => Promise<Response>; generate: (request: Request) => Promise<Response>;
      state: { session: null | { userId: string; profile: { role: string; displayName: string } }; inserted: Record<string, unknown>[]; llm: string; dbError: null | { code: string } };
    };
    const request = (body: unknown) => new Request('http://localhost/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    for (const handler of [routes.publish, routes.generate]) assert.equal((await handler(request(task))).status, 401);
    routes.state.session = { userId: 'student-1', profile: { role: 'student', displayName: 'Student' } };
    for (const handler of [routes.publish, routes.generate]) assert.equal((await handler(request(task))).status, 403);
    routes.state.session = { userId: 'teacher-1', profile: { role: 'teacher', displayName: 'Teacher' } };
    assert.equal((await routes.publish(request(null))).status, 400);
    assert.equal((await routes.generate(request(null))).status, 400);
    routes.state.llm = JSON.stringify(fixture);
    const generation = await routes.generate(request(task)); assert.equal(generation.status, 200);
    const draft = await generation.json();
    assert.equal(routes.state.inserted.length, 0, 'Generating must never publish');
    const payload = { ...task, example: draft.example, exampleReceipt: draft.receipt, exampleReviewed: true };
    assert.equal((await routes.publish(request(task))).status, 400);
    assert.equal((await routes.publish(request({ ...payload, exampleReviewed: false }))).status, 400);
    assert.equal((await routes.publish(request({ ...payload, requirements: 'changed' }))).status, 400);
    assert.equal((await routes.publish(request({ ...payload, example: { ...draft.example, title: 'tampered' } }))).status, 400);
    assert.equal(routes.state.inserted.length, 0, 'Unreviewed or stale examples must never publish');
    assert.equal((await routes.publish(request(payload))).status, 200);
    assert.equal(routes.state.inserted.length, 1);
    const stored = routes.state.inserted[0].approved_example as { reviewedBy: string; example: unknown };
    assert.equal(stored.reviewedBy, 'teacher-1'); assert.deepEqual(stored.example, draft.example);
    routes.state.dbError = { code: 'PGRST204' };
    const unavailable = await routes.publish(request(payload)); assert.equal(unavailable.status, 500);
    assert.match((await unavailable.json()).error, /尚未发布/);
    routes.state.llm = '{}'; assert.equal((await routes.generate(request(task))).status, 502);
  } finally {
    await rm(dir, { recursive: true, force: true });
    if (oldKey === undefined) delete process.env.TASK_EXAMPLE_SIGNING_SECRET;
    else process.env.TASK_EXAMPLE_SIGNING_SECRET = oldKey;
  }
  console.log('Passed: AI repair/failure, graph/case validation, teacher-only routes, review gate, signed version binding, expiry, atomic publication, stored example priority and database failure. External services mocked.');
}
void main();
