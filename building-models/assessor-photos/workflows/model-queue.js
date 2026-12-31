export const meta = {
  name: 'model-queue',
  description: 'Match photos to buildings, or model, review and fix buildings in a queue of up to 8 agents',
  whenToUse: 'Many Cambridge buildings from saved assessor photos. Read building-models/assessor-photos/batches.md first',
  phases: [
    { title: 'Match', detail: 'does each photo show its building?' },
    { title: 'Model', detail: 'one agent per building' },
    { title: 'Review', detail: 'a fresh agent that did not make the model, and a short check after a small fix' },
    { title: 'Fix', detail: 'only buildings the reviewer sent back' },
  ],
}

// args:
//   do        "match" or "model"
//   repo      full path of the repository folder
//   python    full path of the Python to use
//   scratch   full path of a temporary folder outside the repository
//   groups    for "match": lists of rows, about five each. Keep rows on one lot together
//   scan      for "match": what scan.py printed, as text
//   rows      for "model": [{ row, note }]. The note is what the matcher found
//   model, thinking   what to record as the reader, for "model"
//   workers           optional build concurrency limit (default and maximum 8)
//   maxRounds         optional review/fix round cap (default 2; use 1 when quota is tight)
// Afterwards, run tools/neighbors.py on all the rows to catch pairs that were unfinished during review.
// Rows must already be prepared. Nothing here saves, commits, pushes or uses the network.

const { repo, python, scratch } = args
const GUIDE = `${repo}/building-models/assessor-photos`
const setup = (brief, what) => `Follow the brief in ${GUIDE}/agents/${brief} exactly.

The lead's blanks: repository folder ${repo}, ${what}.
Wherever the guide says .venv/bin/python, use ${python}. Run commands from the repository folder.
Put scratch files only in the folder named below, and delete it before you report.
You are one of up to eight agents working at once in this checkout. Touch only your own rows.
In "lesson", write one or two sentences only if the guide or a tool was wrong, unclear or missing something that cost you time, and say what would have helped. Otherwise leave it empty.`

const text = { type: 'string' }
const lesson = { type: 'string', description: 'empty unless the guide or a tool cost you time' }

const MATCHES = {
  type: 'object', required: ['rows', 'lesson'],
  properties: {
    lesson,
    rows: {
      type: 'array',
      items: {
        type: 'object', required: ['row', 'verdict', 'evidence', 'best_photo', 'difficulty', 'advice'],
        properties: {
          row: { type: 'integer' },
          verdict: { enum: ['match', 'doubt', 'wrong'] },
          evidence: { ...text, description: 'at least two pieces of evidence' },
          best_photo: { ...text, description: 'photo-0, photo-1 and so on, or none' },
          difficulty: { enum: ['easy', 'medium', 'hard'] },
          shows_row: { type: 'integer', description: 'the row the photo really shows, if it is clearly another' },
          advice: { ...text, description: 'one or two sentences for the modeler, naming every other photo that shows something different about this building, or why no photo is usable' },
        },
      },
    },
  },
}
const MODELED = {
  type: 'object', required: ['row', 'status', 'summary', 'guessed', 'lesson'],
  properties: {
    row: { type: 'integer' }, status: { enum: ['built', 'skipped'] },
    summary: { ...text, description: 'photos used, how matched, gate, camera height, roof error, doubts first. For a skip, the reason' },
    guessed: text, lesson,
  },
}
const REVIEWED = {
  type: 'object', required: ['row', 'verdict', 'findings', 'lesson'],
  properties: {
    row: { type: 'integer' }, verdict: { enum: ['accept', 'fix', 'reject'] },
    findings: { type: 'array', items: { ...text, description: 'what is wrong, where, how big, which picture shows it, how sure you are' } },
    lesson,
  },
}
const FIXED = {
  type: 'object', required: ['row', 'builds', 'shape_changed', 'done', 'left', 'lesson'],
  properties: {
    row: { type: 'integer' }, builds: { type: 'boolean', description: 'the last build finished, is watertight and meets the roof limits' },
    shape_changed: { type: 'boolean', description: 'the camera or the main shape changed' },
    done: { ...text, description: 'findings fixed, and findings refused with the reason' },
    left: { ...text, description: 'what is still wrong, or empty' }, lesson,
  },
}

if (args.do === 'match') {
  const seen = await parallel(args.groups.map((g) => () =>
    agent(`${setup('matcher.md', `rows ${g.join(', ')}`)}\nScratch folder: ${scratch}/match-${g[0]}.\nReport every row, even one you can't judge.

The 2021 laser scan against today's outlines, from scan.py. PARTLY often means that the building was built, rebuilt or enlarged after the scan or after the photo. Then the photo or the laser may show an older building, so say "wrong" if they don't show today's:
${args.scan || 'not run'}`,
      { label: `match ${g[0]}+${g.length - 1}`, phase: 'Match', schema: MATCHES })))
  const rows = seen.filter(Boolean).flatMap((s) => s.rows)
  const missing = args.groups.flat().filter((r) => !rows.some((x) => x.row === r))
  if (missing.length) log(`No answer for ${missing.join(', ')}`)
  return { rows, missing, lessons: seen.filter(Boolean).map((s) => s.lesson).filter(Boolean) }
}

const { workers = 8, maxRounds = 2 } = args
for (const [name, value] of Object.entries({ workers, maxRounds })) {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(`${name} must be a positive integer`)
}
const who = `your exact model ID ${args.model}, thinking level ${args.thinking}`
const review = (row, round) =>
  agent(`${setup('reviewer.md', `rows ${row}`)}\nScratch folder: ${scratch}/review-${row}-${round}.`,
    { label: `review ${row}${round > 1 ? ' again' : ''}`, phase: 'Review', schema: REVIEWED })
const fix = (row, findings, round) =>
  agent(`${setup('fixer.md', `row ${row}, ${who}`)}\nScratch folder: ${scratch}/fix-${row}-${round}.\n\nThe reviewer's findings:\n${findings.map((f, i) => `${i + 1}. ${f}`).join('\n')}`,
    { label: `fix ${row}${round > 1 ? ' again' : ''}`, phase: 'Fix', schema: FIXED })

const recheck = (row, findings, done) =>
  agent(`${setup('reviewer.md', `rows ${row}`)}\nScratch folder: ${scratch}/recheck-${row}.
This is a short check, not a full review. Another reviewer listed the findings below, and a fixer worked on them. The camera and the main shape didn't change.
Look only at those places and at whatever stands next to them, in the photo and in the new pictures. Say "accept" if each one is fixed or was refused for a good reason, and nothing beside it broke. Otherwise say "fix" and list only what is still wrong.

The findings:\n${findings.map((f, i) => `${i + 1}. ${f}`).join('\n')}\n\nWhat the fixer says was done. Check it, don't trust it: ${done}`,
    { label: `check ${row}`, phase: 'Review', schema: REVIEWED })

// One building from start to finish: model, review, then fix if needed.
async function finish({ row, note }) {
  const r = { row, status: 'failed', made: null, reviews: [], fixes: [] }
  r.made = await agent(`${setup('modeler.md', `row ${row}, ${who}`)}
Scratch folder: ${scratch}/model-${row}.
Leave out step 8 of the brief. Don't save: the lead saves after the review.
A matcher already compared the photos and said: ${note || 'nothing'}. Check that yourself.`,
    { label: `model ${row}`, phase: 'Model', schema: MODELED })
  if (!r.made) return r
  if (r.made.status === 'skipped') return { ...r, status: 'skipped' }
  for (let round = 1; round <= maxRounds; round++) {
    const v = await review(row, round)
    if (!v) return { ...r, status: 'needs lead', why: 'the review did not finish' }
    r.reviews.push(v)
    if (v.verdict === 'accept') return { ...r, status: 'ready' }
    if (v.verdict === 'reject' && round === maxRounds) return { ...r, status: 'needs lead', why: 'rejected at round limit' }
    const f = await fix(row, v.findings, round)
    if (!f) return { ...r, status: 'needs lead', why: 'the fix did not finish' }
    r.fixes.push(f)
    if (!f.builds) return { ...r, status: 'needs lead', why: 'the last build is not good enough' }
    if (!f.shape_changed && v.verdict === 'fix') {
      const c = await recheck(row, v.findings, f.done)
      if (!c) return { ...r, status: 'needs lead', why: 'the check of the fix did not finish' }
      r.reviews.push(c)
      return c.verdict === 'accept' ? { ...r, status: 'ready' } : { ...r, status: 'needs lead', why: 'the check of the fix found something' }
    }
  }
  return { ...r, status: 'needs lead', why: 'the shape changed again after the last review round' }
}

// Worker pool (default 8, configurable via args.workers). Each takes the next building only when its last one is finished,
// so reviews don't wait behind models that haven't started, and a run that stops early leaves finished buildings, not half-done ones.
const out = args.rows.map(() => null)
let next = 0
await parallel(Array.from({ length: Math.min(8, workers, args.rows.length) }, () => async () => {
  while (next < args.rows.length) {
    const i = next++
    try {
      out[i] = await finish(args.rows[i])
      log(`${args.rows[i].row}: ${out[i].status}`)
    } catch (e) {
      out[i] = { row: args.rows[i].row, status: 'failed', why: `an agent stopped with an error: ${e.message}` }
    }
  }
}))
const rows = out.map((r, i) => r || { row: args.rows[i].row, status: 'failed', why: 'an agent stopped with an error' })
for (const s of ['ready', 'needs lead', 'skipped', 'failed']) {
  const n = rows.filter((r) => r.status === s)
  if (n.length) log(`${s}: ${n.map((r) => r.row).join(', ')}`)
}
return {
  rows,
  lessons: rows.flatMap((r) => [r.made, ...(r.reviews || []), ...(r.fixes || [])]).filter((x) => x && x.lesson).map((x) => `${x.row}: ${x.lesson}`),
}
