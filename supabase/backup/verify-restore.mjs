import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [dumpPath, databaseUrl] = process.argv.slice(2);
if (!dumpPath || !databaseUrl) {
  console.error('Usage: node verify-restore.mjs <data.sql> <database-url>');
  process.exit(2);
}

const dumped = new Map();
let table = null;
let rows = 0;
for (const line of readFileSync(dumpPath, 'utf8').split('\n')) {
  if (table === null) {
    const match = /^COPY ("?[\w]+"?\."?[\w]+"?) /.exec(line);
    if (match) {
      table = match[1].replaceAll('"', '');
      rows = 0;
    }
  } else if (line === '\\.') {
    dumped.set(table, rows);
    table = null;
  } else {
    rows += 1;
  }
}

if (dumped.size === 0) {
  console.error('The dump has no COPY blocks; was it made with --data-only --use-copy?');
  process.exit(1);
}

const query = [...dumped.keys()]
  .map((name) => {
    const [schema, relation] = name.split('.');
    return `select '${name}', count(*) from "${schema}"."${relation}"`;
  })
  .join(' union all ');
const restored = new Map(
  execFileSync('psql', [databaseUrl, '-At', '-F', '\t', '-c', query], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [name, count] = line.split('\t');
      return [name, Number(count)];
    }),
);

let failed = false;
for (const [name, expected] of [...dumped].sort()) {
  const actual = restored.get(name);
  const ok = actual === expected;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${name}: dumped ${expected}, restored ${actual ?? 'missing'}`,
  );
}
const users = dumped.get('auth.users') ?? 0;
const memorials = dumped.get('public.memorials') ?? 0;
console.log(`${dumped.size} tables, ${users} accounts, ${memorials} memorials`);
process.exit(failed ? 1 : 0);
