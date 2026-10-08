import 'dotenv/config';
import { getSupabaseAdminClient, loadEnv } from '../src/lib/supabase-client';
import {
  SEED_CHAPTERS,
  SEED_EXERCISES,
  SEED_KNOWLEDGE_POINTS,
  SAMPLE_TASK,
  TEXTBOOK,
} from '../src/lib/seed-content';

async function main() {
  loadEnv();
  const db = getSupabaseAdminClient();

  const { data: existing } = await db
    .from('textbooks')
    .select('id')
    .eq('isbn', TEXTBOOK.isbn)
    .maybeSingle();
  let textbook_id = existing?.id as string | undefined;

  if (!textbook_id) {
    const { data: created, error } = await db
      .from('textbooks')
      .insert({ ...TEXTBOOK, is_active: true })
      .select('id')
      .single();
    if (error) throw error;
    textbook_id = created.id as string;
  }
  console.log('textbook ready:', textbook_id);

  const { data: chapterRows } = await db
    .from('chapters')
    .select('id, chapter_no')
    .eq('textbook_id', textbook_id);
  const chapterByNo = new Map<number, string>();
  for (const row of chapterRows ?? []) chapterByNo.set(row.chapter_no, row.id);

  for (const ch of SEED_CHAPTERS) {
    if (chapterByNo.has(ch.chapterNo)) {
      await db
        .from('chapters')
        .update({ title: ch.title, description: ch.description, sort_order: ch.chapterNo })
        .eq('id', chapterByNo.get(ch.chapterNo)!);
    } else {
      const { data, error } = await db
        .from('chapters')
        .insert({
          textbook_id,
          chapter_no: ch.chapterNo,
          title: ch.title,
          description: ch.description,
          is_unlocked: ch.isUnlocked,
          sort_order: ch.chapterNo,
        })
        .select('id')
        .single();
      if (error) throw error;
      chapterByNo.set(ch.chapterNo, data.id as string);
    }
  }
  console.log('chapters ready:', chapterByNo.size);

  const { data: kpRows } = await db
    .from('knowledge_points')
    .select('id, code, chapter_id');
  const kpByCode = new Map<string, string>();
  const chapterIdByCode = new Map<string, string>();
  for (const row of kpRows ?? []) kpByCode.set(row.code, row.id);

  for (const kp of SEED_KNOWLEDGE_POINTS) {
    const chapter_id = chapterByNo.get(kp.chapterNo)!;
    chapterIdByCode.set(kp.code, chapter_id);
    const payload = {
      chapter_id,
      code: kp.code,
      title: kp.title,
      concept: kp.concept,
      plain_explanation: kp.plainExplanation,
      thinking_skill: kp.thinkingSkill,
      edu_case: kp.eduCase,
      node_type: kp.nodeType,
      sort_order: SEED_KNOWLEDGE_POINTS.indexOf(kp) + 1,
    };
    if (kpByCode.has(kp.code)) {
      await db.from('knowledge_points').update(payload).eq('id', kpByCode.get(kp.code)!);
    } else {
      const { error } = await db.from('knowledge_points').insert(payload);
      if (error) throw error;
    }
  }
  console.log('knowledge points ready:', SEED_KNOWLEDGE_POINTS.length);

  const { data: exerciseRows } = await db
    .from('exercises')
    .select('id, chapter_id, question');
  const existingQuestions = new Set(
    (exerciseRows ?? []).map((r: { question: string }) => r.question),
  );
  let insertedExercises = 0;
  for (const ex of SEED_EXERCISES) {
    if (existingQuestions.has(ex.question)) continue;
    const { error } = await db.from('exercises').insert({
      chapter_id: chapterByNo.get(ex.chapterNo)!,
      knowledge_code: ex.knowledgeCode,
      type: ex.type,
      question: ex.question,
      options: ex.options,
      answer: ex.answer,
      explanation: ex.explanation,
      sort_order: SEED_EXERCISES.indexOf(ex) + 1,
    });
    if (error) throw error;
    insertedExercises++;
  }
  console.log('exercises ready: inserted', insertedExercises, 'of', SEED_EXERCISES.length);

  const { data: taskRows } = await db
    .from('project_tasks')
    .select('id')
    .eq('title', SAMPLE_TASK.title)
    .maybeSingle();
  const taskPayload = {
    title: SAMPLE_TASK.title,
    scene: SAMPLE_TASK.scene,
    background: SAMPLE_TASK.background,
    problem: SAMPLE_TASK.problem,
    target_users: SAMPLE_TASK.targetUsers,
    requirements: SAMPLE_TASK.requirements,
    recommended_features: SAMPLE_TASK.recommendedFeatures,
    knowledge_scope: SAMPLE_TASK.knowledgeScope,
    completion_criteria: SAMPLE_TASK.completionCriteria,
    rubric: SAMPLE_TASK.rubric,
    publisher_name: SAMPLE_TASK.publisherName,
    status: 'published',
    publisher_id: null,
  };
  if (!taskRows) {
    const { error } = await db.from('project_tasks').insert(taskPayload);
    if (error) throw error;
    console.log('sample task created');
  } else {
    await db.from('project_tasks').update(taskPayload).eq('id', taskRows.id);
    console.log('sample task refreshed');
  }

  console.log('seed completed');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
