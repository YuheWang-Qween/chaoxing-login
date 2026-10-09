import assert from 'node:assert/strict';
import { PROJECT_EXAMPLES, getProjectExample } from '../src/lib/workflow/project-examples';
import { SAMPLE_TASK, EXTRA_TASKS } from '../src/lib/seed-content';
import { WORKFLOW_EXAMPLES } from '../src/lib/workflow/examples';
import { executeGraph } from '../src/lib/workflow/engine';
import { validateGraph } from '../src/lib/workflow/validator';

let casesChecked = 0;
const examples = [...WORKFLOW_EXAMPLES, ...PROJECT_EXAMPLES];
for (const example of examples) {
  assert.deepEqual(validateGraph(example.graph), [], `${example.title} must be structurally valid`);
  const original = JSON.stringify(example.graph);
  const coveredBranches = new Set<string>();
  for (const testCase of example.cases) {
    const result = executeGraph(example.graph, testCase.inputs);
    assert.equal(result.status, 'success', `${example.title}: ${testCase.label}: ${result.error?.message}`);
    assert.deepEqual(result.outputs.map((output) => output.text), testCase.outputs, `${example.title}: ${testCase.label}`);
    assert.equal(result.trace.at(-1)?.nodeId, 'end', 'Every case should terminate');
    for (const entry of result.trace) if (entry.branch) coveredBranches.add(`${entry.nodeId}:${entry.branch}`);
    casesChecked++;
  }
  for (const node of example.graph.nodes) {
    if (node.type === 'condition') {
      assert.ok(coveredBranches.has(`${node.id}:true`), `${example.title}: true branch not tested`);
      assert.ok(coveredBranches.has(`${node.id}:false`), `${example.title}: false branch not tested`);
    }
    if (node.type === 'input') {
      for (const invalid of ['', 'not-a-number']) {
        const result = executeGraph(example.graph, { ...example.cases[0].inputs, [node.id]: invalid });
        assert.equal(result.status, 'error', `${example.title}: invalid input must be reported`);
        assert.equal(result.error?.nodeId, node.id);
      }
    }
  }
  assert.equal(JSON.stringify(example.graph), original, 'Running an example must not mutate its template');
}
const expectedIds = ['learning-feedback', 'loan-reminder', 'measurement-calculation', 'code-verification'];
for (const [index, task] of [SAMPLE_TASK, ...EXTRA_TASKS].entries()) {
  const match = getProjectExample(task);
  assert.equal(match.example.id, expectedIds[index], `${task.title} must have its own relevant example`);
  assert.equal(match.kind, 'related');
  assert.ok(match.reason.length > 0);
}
const newTask = { title: '校园工具', scene: '校园', problem: '', requirements: '', recommendedFeatures: [] };
assert.equal(getProjectExample(newTask).example.id, 'check-in');
assert.equal(getProjectExample(newTask).kind, 'foundation');
assert.equal(getProjectExample({ ...newTask, requirements: '计算活动总用时' }).example.id, 'practice-time');
assert.equal(getProjectExample({ ...newTask, requirements: '按区间分档' }).example.id, 'reading-progress');
assert.equal(getProjectExample({ ...newTask, requirements: '达到阈值后提醒' }).example.id, 'focus-break');
assert.equal(getProjectExample({ ...newTask, title: '图书借阅', requirements: '也参考数学练习的反馈' }).example.id, 'loan-reminder');
console.log(`Validated ${examples.length} examples, ${casesChecked} cases, every condition branch and invalid numeric inputs.`);
