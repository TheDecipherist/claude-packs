// waits-py: the Python reader of waits (lib/waits.mts), parsed by Python's own `ast` through `python3 -I` (isolated: no
// module of the project's folder or the user's site is loaded). The program reads a JSON list of sources on stdin and prints
// one list of {kind, line} per source.
//   loop: a `for` body (not `async for`, not `while`) that awaits, or makes a blocking call: subprocess (run, call,
//         check_call, check_output, getoutput, getstatusoutput, a Popen's wait or communicate), os.system, urlopen,
//         requests and httpx. Not a candidate: a body that leaves early (break, return), sleeps, or carries a value from
//         one item to the next (an augmented assignment, or a name it assigns that a wait call reads).
//   row:  two assignments in a row, each of a wait, where the second reads no name the first binds.
import { spawnSync } from 'node:child_process';
import type { Env } from './types.d.mts';
import type { Found, Wait, WaitReader } from './waits.mts';
import { withFix } from './waits.mts';

const FIXES = {
  loop: 'run the items at once: `concurrent.futures.ThreadPoolExecutor().map(...)` for subprocesses and I/O, a ' +
    '`ProcessPoolExecutor` for Python CPU work, `asyncio.gather(...)` for awaits',
  row: 'start both, then wait once: `asyncio.gather(f(), g())`, or two futures of one executor',
  test: 'run the tests beside each other', command: 'run the work at once',
} as const;

// Each line is indented two spaces, so none reads as code of this module; the replace below takes them off.
const PY_WAITS_INDENTED = String.raw`
  import ast, json, sys
  BLOCK = {'subprocess.run', 'subprocess.call', 'subprocess.check_call', 'subprocess.check_output',
           'subprocess.getoutput', 'subprocess.getstatusoutput', 'os.system', 'urllib.request.urlopen', 'request.urlopen'}
  HTTP = {'requests', 'httpx'}
  VERBS = {'get', 'post', 'put', 'delete', 'head', 'request'}
  TAILS = {d.rpartition('.')[2] for d in BLOCK}
  SLEEP = {'time.sleep', 'asyncio.sleep', 'sleep'}

  def dotted(f):
      parts = []
      while isinstance(f, ast.Attribute):
          parts.append(f.attr)
          f = f.value
      if isinstance(f, ast.Name):
          parts.append(f.id)
      return '.'.join(reversed(parts))

  DEFS = (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda, ast.ClassDef)

  def own(nodes):
      stack = [n for n in nodes if not isinstance(n, DEFS)]
      while stack:
          n = stack.pop()
          yield n
          stack.extend(c for c in ast.iter_child_nodes(n) if not isinstance(c, DEFS))

  def reader(tree):
      names = set()
      for n in ast.walk(tree):
          if isinstance(n, ast.ImportFrom) and n.module in ('subprocess', 'os', 'urllib.request'):
              for a in n.names:
                  if a.name in TAILS:
                      names.add(a.asname or a.name)
      def is_wait(n):
          if isinstance(n, ast.Await):
              return True
          if not isinstance(n, ast.Call):
              return False
          d = dotted(n.func)
          head, _, verb = d.rpartition('.')
          return (d in BLOCK or d in names or head in HTTP and verb in VERBS
                  or verb in ('wait', 'communicate') and 'Popen' in ast.unparse(n.func))
      return is_wait

  def loads(nodes):
      return {n.id for n in own(nodes) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)}

  def stores(nodes):
      return {n.id for n in own(nodes) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}

  def waits(src):
      try:
          tree = ast.parse(src)
      except SyntaxError:
          return []
      is_wait = reader(tree)
      found = []
      for n in ast.walk(tree):
          if isinstance(n, ast.For):
              body = list(own(n.body))
              calls = [c for c in body if is_wait(c)]
              leaves = any(isinstance(c, (ast.Break, ast.Return)) for c in body)
              sleeps = any(isinstance(c, ast.Call) and dotted(c.func) in SLEEP for c in body)
              assigned = stores(n.body) - stores([n.target])
              carried = any(isinstance(c, ast.AugAssign) for c in body) or bool(assigned & loads(calls))
              if calls and not leaves and not sleeps and not carried:
                  found.append({'kind': 'loop', 'line': n.lineno})
          for field in ('body', 'orelse', 'finalbody'):
              block = getattr(n, field, None)
              if not isinstance(block, list):
                  continue
              for a, b in zip(block, block[1:]):
                  if all(isinstance(s, (ast.Assign, ast.AnnAssign)) and s.value is not None and is_wait(s.value)
                         for s in (a, b)) and not (stores([a]) & loads([b.value])):
                      found.append({'kind': 'row', 'line': b.lineno})
      return sorted(found, key=lambda f: f['line'])

  print(json.dumps([waits(s) for s in json.load(sys.stdin)]))
  `;
export const PY_WAITS = PY_WAITS_INDENTED.replace(/^  /gm, '');

/** The candidate waits of each Python source, or null when this machine has no python3. */
export function pyWaits(sources: readonly string[], env: Env): Wait[][] | null {
  if (sources.length === 0) return [];
  const r = spawnSync('python3', ['-I', '-c', PY_WAITS], { input: JSON.stringify(sources), encoding: 'utf8', env,
    maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 || r.error) return null;
  return (JSON.parse(r.stdout) as Found[][]).map((found) => withFix(found, FIXES));
}

export const pyReader: WaitReader = { name: 'Python', exts: ['.py'], read: pyWaits };
