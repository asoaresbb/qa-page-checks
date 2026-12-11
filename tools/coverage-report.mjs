// Turns the V8 block coverage recorded by `COVERAGE=1 npm test` into
// statement, branch and function coverage per script, counted the way
// Istanbul and SonarQube count them:
//   statements  every statement and declaration (blocks excluded)
//   branches    both arms of if/else (an if without else still has an
//               implicit else arm), both arms of ?:, each operand of
//               && || ??, and each switch case
//   functions   every function, arrow function and method
// Something counts as covered if any test executed it at least once.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import { FILES, source } from '../test/helpers.mjs';

const root = new URL('../', import.meta.url);
const rawDir = fileURLToPath(new URL('coverage/raw/', root));
if (!existsSync(rawDir)) {
  console.error('No coverage data. Run: npm run coverage');
  process.exit(1);
}

// Every recorded run, grouped by check
const runsByCheck = {};
for (const f of readdirSync(rawDir)) {
  for (const run of JSON.parse(readFileSync(rawDir + f, 'utf8'))) {
    runsByCheck[run.check] ??= [];
    runsByCheck[run.check].push(run.functions.flatMap((fn) => fn.ranges));
  }
}

// Execution count at an offset: the innermost V8 range containing it
const countAt = (ranges, pos) => {
  let best = null;
  for (const r of ranges) {
    if (
      r.startOffset <= pos &&
      pos < r.endOffset &&
      (!best || r.endOffset - r.startOffset <= best.endOffset - best.startOffset)
    )
      best = r;
  }
  return best ? best.count : 0;
};

function analyse(check) {
  const src = source(check);
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const runs = runsByCheck[check] || [];
  const hit = (pos) => runs.some((ranges) => countAt(ranges, pos) > 0);
  // For an if without else: the else arm ran if the if ran more often than its then-block
  const elseTaken = (node) =>
    runs.some((ranges) => countAt(ranges, node.start) > countAt(ranges, node.consequent.start));

  const items = { statements: [], branches: [], functions: [] };
  const add = (kind, node, covered) => items[kind].push({ line: node.loc.start.line, covered });

  walk.full(ast, (node) => {
    if (/Statement$|Declaration$/.test(node.type) && !['BlockStatement', 'EmptyStatement'].includes(node.type))
      add('statements', node, hit(node.start));
    if (/Function/.test(node.type)) add('functions', node, hit(node.body.start));
    if (node.type === 'IfStatement') {
      add('branches', node.consequent, hit(node.consequent.start));
      if (node.alternate) add('branches', node.alternate, hit(node.alternate.start));
      else add('branches', node, elseTaken(node));
    }
    if (node.type === 'ConditionalExpression') {
      add('branches', node.consequent, hit(node.consequent.start));
      add('branches', node.alternate, hit(node.alternate.start));
    }
    if (node.type === 'LogicalExpression') {
      add('branches', node.left, hit(node.left.start));
      add('branches', node.right, hit(node.right.start));
    }
    if (node.type === 'SwitchCase')
      add('branches', node, node.consequent.length ? hit(node.consequent[0].start) : hit(node.start));
  });

  const pct = (list) => (list.length ? (100 * list.filter((i) => i.covered).length) / list.length : 100);
  const uncoveredLines = [...new Set(items.statements.filter((i) => !i.covered).map((i) => i.line))].sort(
    (a, b) => a - b,
  );
  return {
    check,
    file: FILES[check],
    runs: runs.length,
    items,
    pct: { statements: pct(items.statements), branches: pct(items.branches), functions: pct(items.functions) },
    uncoveredLines,
  };
}

const results = Object.keys(FILES).map(analyse);
const total = (kind) => {
  const all = results.flatMap((r) => r.items[kind]);
  return {
    covered: all.filter((i) => i.covered).length,
    total: all.length,
    pct: (100 * all.filter((i) => i.covered).length) / all.length,
  };
};

const pad = (s, n) => String(s).padEnd(n);
const num = (p) => p.toFixed(1).padStart(6) + '%';
const frac = (r, k) => `${r.items[k].filter((i) => i.covered).length}/${r.items[k].length}`.padStart(9);
console.log(pad('Script', 22) + pad('Statements', 18) + pad('Branches', 18) + 'Functions');
for (const r of results.sort((a, b) => a.pct.branches - b.pct.branches)) {
  console.log(
    pad(r.file, 22) +
      num(r.pct.statements) +
      frac(r, 'statements') +
      '  ' +
      num(r.pct.branches) +
      frac(r, 'branches') +
      '  ' +
      num(r.pct.functions) +
      frac(r, 'functions'),
  );
}
const T = { statements: total('statements'), branches: total('branches'), functions: total('functions') };
console.log(
  pad('All scripts', 22) +
    num(T.statements.pct) +
    `${T.statements.covered}/${T.statements.total}`.padStart(9) +
    '  ' +
    num(T.branches.pct) +
    `${T.branches.covered}/${T.branches.total}`.padStart(9) +
    '  ' +
    num(T.functions.pct) +
    `${T.functions.covered}/${T.functions.total}`.padStart(9),
);

writeFileSync(
  fileURLToPath(new URL('coverage/summary.json', root)),
  JSON.stringify(
    {
      total: T,
      scripts: results.map(({ check, file, pct, uncoveredLines }) => ({ check, file, pct, uncoveredLines })),
    },
    null,
    2,
  ),
);
