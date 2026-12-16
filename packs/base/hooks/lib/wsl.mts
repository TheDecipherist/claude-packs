// Windows through WSL: a project kept on a Windows drive (/mnt/c/...) is read through the bridge between the two systems, and every
// small file pays for it. npm, git, the hooks and Claude's own reads all crawl there; the Linux home (~/) is a native disk (KWB-435).
// Anywhere but WSL this says nothing.
import { readText } from './files.mts';
import type { Env } from './types.d.mts';

/** Is this Linux running inside WSL? Its shells carry the distro's name; a process started without them is told by the kernel's. */
export function isWsl(env: Env, kernel: () => string = () => readText('/proc/version') ?? ''): boolean {
  return Boolean(env['WSL_DISTRO_NAME'] || env['WSL_INTEROP']) || /microsoft/i.test(kernel());
}

/** The Windows drive a path is on (`c`), or null for one on Linux's own disk. */
export const windowsDrive = (path: string): string | null => /^\/mnt\/([a-z])(?:\/|$)/i.exec(path)?.[1]?.toLowerCase() ?? null;

/** What a project on a Windows drive is told, with the way out; '' for any other project or machine. */
export function wslNotice(dir: string, env: Env, kernel?: () => string): string {
  const drive = windowsDrive(dir);
  if (drive === null || !isWsl(env, kernel)) return '';
  const name = dir.split('/').filter(Boolean).pop() ?? 'project';
  return [
    `This project is on the Windows drive ${drive.toUpperCase()}: (${dir}). Under WSL every file there goes through a slow bridge, so npm, git, the hooks and Claude's own reads take far longer.`,
    'Keep it in the WSL home instead. Close what has it open, then:',
    `  mkdir -p ~/projects && cp -r "${dir}" ~/projects/ && cd ~/projects/${name.includes(' ') ? `"${name}"` : name}`,
    'Install its packages again there (node_modules, a virtualenv), start Claude Code from the new folder, and delete the old one once you have checked the copy.',
  ].join('\n');
}
