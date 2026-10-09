import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { ExampleTaskContent } from '../workflow/example-review';
import type { WorkflowExample } from '../workflow/examples';

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function key(): string {
  const secret = process.env.TASK_EXAMPLE_SIGNING_SECRET || process.env.COZE_SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('配套示例审核签名未配置');
  return secret;
}
function signature(payload: string) {
  return createHmac('sha256', key()).update(`task-example-v1:${payload}`).digest('base64url');
}
export function signExampleDraft(task: ExampleTaskContent, example: WorkflowExample, teacherId: string): string {
  const payload = Buffer.from(JSON.stringify({ task: digest(task), example: digest(example), teacherId, expires: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64url');
  return `${payload}.${signature(payload)}`;
}
export function verifyExampleDraft(receipt: unknown, task: ExampleTaskContent, example: WorkflowExample, teacherId: string): void {
  if (typeof receipt !== 'string' || receipt.length > 2000) throw new Error('请先生成并审核配套示例');
  const [payload, supplied, extra] = receipt.split('.');
  if (!payload || !supplied || extra) throw new Error('示例审核凭据无效，请重新生成');
  const expected = Buffer.from(signature(payload));
  const actual = Buffer.from(supplied);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error('示例审核凭据无效，请重新生成');
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Record<string, unknown>;
  if (data.teacherId !== teacherId || data.task !== digest(task) || data.example !== digest(example)) throw new Error('项目或示例已变化，请重新生成并审核');
  if (typeof data.expires !== 'number' || data.expires <= Date.now()) throw new Error('示例审核已过期，请重新生成并审核');
}
