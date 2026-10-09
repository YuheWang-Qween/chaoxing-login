import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Exercise real route handlers, permission checks and paginated history with isolated external services.
async function main() {
  const require = createRequire(import.meta.url);
  type Plugin = NonNullable<import('tsup').Options['esbuildPlugins']>[number];
  type BuildOptions = Parameters<Plugin['setup']>[0]['initialOptions'];
  const esbuild: { build: (options: BuildOptions) => Promise<unknown> } = require(require.resolve('esbuild', { paths: [require.resolve('tsup')] }));
  const dir = await mkdtemp(path.join(tmpdir(), 'mentor-conversation-check-'));
  try {
    await esbuild.build({
      stdin: { contents: `export { GET, POST } from './src/app/api/projects/[id]/ai/route'; export { state } from 'mentor-test-boundary';`, resolveDir: process.cwd(), loader: 'ts' },
      bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'routes.cjs'), tsconfig: 'tsconfig.json',
      plugins: [{ name: 'mentor-test-boundaries', setup(build) {
        build.onResolve({ filter: /^(mentor-test-boundary|@\/lib\/(session|data|supabase-client)|coze-coding-dev-sdk)$/ }, (args) => ({ path: args.path, namespace: 'test' }));
        build.onLoad({ filter: /.*/, namespace: 'test' }, (args) => {
          if (args.path === 'mentor-test-boundary') return { contents: `export const state={session:null,rows:[],calls:[],ranges:[],saveError:null,readError:false,streamError:false,gate:null};` };
          if (args.path === '@/lib/session') return { contents: `import {state} from 'mentor-test-boundary'; export async function getAppSession(){return state.session} export const unauthorized=()=>Response.json({error:'unauthorized'},{status:401});` };
          if (args.path === '@/lib/data') return { contents: `
            export {listAiMessages} from './src/lib/data';
            import {SAMPLE_TASK} from './src/lib/seed-content';
            export const getTask=async()=>SAMPLE_TASK;
            export const getStudentProject=async(id)=>({id,taskId:'t1',studentId:id==='p1'?'student-1':'student-2',status:'build'});
            export const getLatestIdea=async()=>null;
            export const getLatestRequirement=async()=>null;
            export const getCurrentGraph=async()=>null;
            export const countFailedExecutions=async()=>0;
            export const logLearningEvent=async()=>{};
          `, resolveDir: process.cwd() };
          if (args.path === '@/lib/supabase-client') return { contents: `
            import {state} from 'mentor-test-boundary';
            export function getSupabaseAdminClient(){return {from(table){
              if(table!=='ai_messages')throw Error('Unexpected table');
              let project;
              const query={select(){return query},eq(key,value){project=value;return query},order(){return query},async range(start,end){
                state.ranges.push([project,start,end]);
                return {data:state.rows.filter(row=>row.project_id===project).slice(start,end+1),error:state.readError?{code:'failed'}:null};
              },insert(value){return {select(){return {async single(){
                if(state.saveError===value.role)return {data:null,error:{code:'failed'}};
                const row={...value,id:'saved-'+state.rows.length,created_at:new Date().toISOString()};state.rows.push(row);return {data:row,error:null};
              }}}}}};return query;
            }}};
          ` };
          return { contents: `
            import {state} from 'mentor-test-boundary'; export class Config{} export const HeaderUtils={extractForwardHeaders(){return {}}};
            export class LLMClient{async *stream(messages){state.calls.push(messages);yield {content:'沿用之前的约定。'};if(state.gate)await state.gate;if(state.streamError)throw Error('simulated interruption');yield {content:'请检查条件分支。'};}}
          ` };
        });
      } }],
    });
    type Row = { id: string; project_id: string; role: string; phase: string; content: string; created_at: string };
    const { GET, POST, state } = require(path.join(dir, 'routes.cjs')) as {
      GET: (request: Request, params: { params: Promise<{ id: string }> }) => Promise<Response>;
      POST: (request: Request, params: { params: Promise<{ id: string }> }) => Promise<Response>;
      state: { session: null | { userId: string; profile: { role: string } }; rows: Row[]; calls: { role: string; content: string }[][]; ranges: [string, number, number][]; saveError: string | null; readError: boolean; streamError: boolean; gate: Promise<void> | null };
    };
    const params = (id = 'p1') => ({ params: Promise.resolve({ id }) });
    const request = () => new Request('http://localhost/api/projects/p1/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: '继续刚才的分析', phase: 'build', helpLevel: 4 }) });
    const get = () => GET(new Request('http://localhost/api/projects/p1/ai'), params());
    assert.equal((await get()).status, 401);
    assert.equal((await POST(request(), params())).status, 401);
    state.session = { userId: 'student-1', profile: { role: 'student' } };
    assert.equal((await GET(request(), params('p2'))).status, 403);
    assert.equal((await POST(request(), params('p2'))).status, 403);

    state.rows = Array.from({ length: 406 }, (_, index) => ({ id: 'history-' + index, project_id: index === 405 ? 'p2' : 'p1', role: index % 2 ? 'assistant' : 'user', phase: index < 300 ? 'analysis' : 'build', content: '历史-' + index, created_at: new Date(index * 1000).toISOString() }));
    const history = await (await get()).json() as { messages: Row[]; maxAllowedLevel: number };
    assert.equal(history.messages.length, 405, 'History must not stop after 200 messages');
    assert.equal(history.messages.at(-1)?.content, '历史-404');
    assert.equal(history.maxAllowedLevel, 5);
    assert.deepEqual(state.ranges.map((range) => range[1]), [0, 200, 400]);
    const reply = await (await POST(request(), params())).text();
    assert.equal(state.calls[0].length, 407, 'All project phases must reach the model');
    assert(state.calls[0].some((message) => message.content === '历史-0'));
    assert(!state.calls[0].some((message) => message.content === '历史-405'), 'Never cross project boundaries');
    assert.equal(state.rows.at(-2)?.role, 'user');
    assert.equal(state.rows.at(-1)?.role, 'assistant');
    assert(reply.includes('"assistantMessageId"'));
    assert.equal((await (await get()).json() as { messages: Row[] }).messages.length, 407, 'Reload must recover saved messages');

    state.session = { userId: 'teacher-1', profile: { role: 'teacher' } };
    assert.equal((await get()).status, 200);
    assert.equal((await POST(request(), params())).status, 403);
    state.session = { userId: 'student-1', profile: { role: 'student' } };
    state.readError = true;
    assert.equal((await get()).status, 500, 'Failed reads must not masquerade as empty history');
    state.readError = false;
    state.saveError = 'user';
    const callsBefore = state.calls.length;
    assert.equal((await POST(request(), params())).status, 500);
    assert.equal(state.calls.length, callsBefore, 'Do not generate if the user message was not saved');
    state.saveError = 'assistant';
    const unsaved = await (await POST(request(), params())).text();
    assert(unsaved.includes('未能保存'));
    assert(!unsaved.includes('"type":"done"'), 'Do not acknowledge an unsaved reply');
    state.saveError = null;
    state.streamError = true;
    const interrupted = await (await POST(request(), params())).text();
    assert(interrupted.includes('"type":"error"'));
    assert(state.rows.at(-1)?.content.includes('本次回复中断'), 'Partial replies must be persisted');
    state.streamError = false;

    let release!: () => void;
    state.gate = new Promise<void>((resolve) => { release = resolve; });
    const disconnected = await POST(request(), params());
    const reader = disconnected.body!.getReader();
    await reader.read();
    await reader.cancel();
    release();
    for (let attempt = 0; attempt < 50 && state.rows.at(-1)?.role !== 'assistant'; attempt++) await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(state.rows.at(-1)?.content, '沿用之前的约定。请检查条件分支。', 'Leaving the page must not cancel persistence');
    console.log('Mentor checks passed: cross-phase context, >200 messages, reload, permissions, save failures, interrupted reply and disconnected browser.');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

void main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
