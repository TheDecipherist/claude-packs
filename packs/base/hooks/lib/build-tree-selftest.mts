// compile-cache's rows for a build folder that cannot build (KWB-592, lib/build-tree.mts): a folder that lost CMakeFiles, a cached
// compiler that is gone, a Command Line Tools header beside Xcode's compiler; each beside the folder that must build. Planted: the
// active developer folder (DEVELOPER_DIR) and `xcrun`.
import { chmodSync, existsSync } from 'node:fs';
import { delimiter } from 'node:path';
import { put, scratchDir } from './files.mts';
import type { VerdictRow } from './types.d.mts';

const CLT = '/Library/Developer/CommandLineTools';
const XCODE = '/Applications/Xcode.app/Contents/Developer';
const cache = (compiler: string, more = ''): string => `CMAKE_CXX_COMPILER:FILEPATH=${compiler}\nCMAKE_HOME_DIRECTORY:INTERNAL=/src/app\n${more}`;
const zlib = `ZLIB_INCLUDE_DIR:PATH=${CLT}/SDKs/MacOSX.sdk/usr/include\n`;

/** The build folders the rows build. */
export function plantTrees(dir: string): void {
  const tree = (name: string, text: string, whole = true): void => {
    put(`${dir}/${name}/CMakeCache.txt`, text);
    put(`${dir}/${name}/build.ninja`, 'include CMakeFiles/rules.ninja\n');
    if (whole) put(`${dir}/${name}/CMakeFiles/rules.ninja`, 'rule x\n');
  };
  tree('partial', cache(process.execPath), false);
  tree('whole', cache(process.execPath));
  tree('gone', cache('/nowhere/bin/clang++'));
  // a compiler inside a developer folder of the rows' own, so they are the same on a machine with no Xcode
  const own = `${dir}/Own.app/Contents/Developer`;
  put(`${own}/usr/bin/c++`, '');
  tree('mixed', cache(`${own}/usr/bin/c++`, zlib));
  tree('alike', cache(`${own}/usr/bin/c++`, `ZLIB_INCLUDE_DIR:PATH=${own}/SDKs/MacOSX.sdk/usr/include\n`));
  if (existsSync('/usr/bin/c++')) tree('shim', cache('/usr/bin/c++', zlib));
}

export type TreeRun = (cmd: string, env: Record<string, string>) => { status: number | null; stderr: string };

export function treeRows(dir: string, run: TreeRun): VerdictRow[] {
  const bin = scratchDir('cp-xcrun-');
  put(`${bin}/xcrun`, `#!/bin/sh\necho ${XCODE}/usr/bin/$2\n`);
  chmodSync(`${bin}/xcrun`, 0o755);
  const at = (developer: string): Record<string, string> => ({ DEVELOPER_DIR: developer, PATH: `${bin}${delimiter}/usr/bin${delimiter}/bin` });
  const build = (name: string, developer = XCODE): { status: number | null; stderr: string } => run(`cmake --build ${name} --target X`, at(developer));
  const partial = build('partial');
  const gone = build('gone');
  const mixed = build('mixed');
  return [
    ['KWB-592: a folder that lost CMakeFiles is refused, with the reconfigure', partial.status === 2 && partial.stderr.includes('has no CMakeFiles') && partial.stderr.includes(`cmake -S /src/app -B ${dir}/partial`), true],
    ['KWB-592: the same command reconfiguring it first is let through', run('cmake -S . -B partial && cmake --build partial --target X', at(XCODE)).status, 0],
    ['KWB-592: a whole folder builds', build('whole').status, 0],
    ['KWB-592: a cached compiler that is gone is refused, with the compiler xcrun finds', gone.status === 2 && gone.stderr.includes('/nowhere/bin/clang++') && gone.stderr.includes(`-DCMAKE_CXX_COMPILER=${XCODE}/usr/bin/clang++`), true],
    ["KWB-592: a Command Line Tools include beside Xcode's compiler is refused, with what to unset", mixed.status === 2 && mixed.stderr.includes('-U "ZLIB_*"') && mixed.stderr.includes('ZLIB_INCLUDE_DIR'), true],
    ["KWB-592: an include of the compiler's own developer folder builds", build('alike').status, 0],
    ...(existsSync('/usr/bin/c++') ? [
      ["KWB-592: /usr/bin's compiler is the active folder's: a Command Line Tools include beside Xcode is refused", build('shim').status, 2],
      ['KWB-592: the same with the Command Line Tools active builds', build('shim', CLT).status, 0],
    ] satisfies VerdictRow[] : []),
  ];
}
