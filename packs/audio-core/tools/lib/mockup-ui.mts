// The mock-up studio's page (KWB-525): one HTML document, no outside request (no font, script or style from the web), the script in
// mockup-ui-script.mts. It reads the token from its own address and sends it on every call.
import { SCRIPT } from './mockup-ui-script.mts';

const STYLE = `
:root { --bg:#1d1f22; --panel:#26292d; --line:#3a3e44; --text:#e6e6e3; --dim:#9a9ea4; --accent:#7fb3ff; --ok:#6fcf7f; --bad:#ff7a6b; --warn:#f2c14e; }
* { box-sizing: border-box; }
body { margin:0; font:14px/1.4 -apple-system, system-ui, sans-serif; background:var(--bg); color:var(--text); }
header.top { display:flex; gap:12px; align-items:center; padding:10px 16px; border-bottom:1px solid var(--line); background:#17191b; position:sticky; top:0; z-index:2; }
header.top h1 { font-size:16px; margin:0 12px 0 0; }
button { background:#33373d; color:var(--text); border:1px solid var(--line); border-radius:5px; padding:5px 10px; cursor:pointer; font:inherit; }
button:hover { border-color:var(--accent); }
button.primary { background:#2f5d9e; border-color:#3f74c2; }
button.good { border-color:var(--ok); } button.bad { border-color:var(--bad); }
.wrap { display:grid; grid-template-columns: 300px 1fr; min-height: calc(100vh - 50px); }
nav { border-right:1px solid var(--line); overflow:auto; max-height: calc(100vh - 50px); position:sticky; top:50px; }
nav .page { padding:8px 12px; border-bottom:1px solid #2c2f33; cursor:pointer; }
nav .page.on { background:#2b3340; }
nav .meta, .dim { color:#9a9ea4; font-size:12px; }
main { padding:16px 22px; overflow:auto; }
section.card { background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:12px 14px; margin-bottom:16px; }
section.card h2 { font-size:15px; margin:0 0 10px; }
table { border-collapse:collapse; width:100%; font-size:13px; }
th, td { text-align:left; padding:4px 6px; border-bottom:1px solid #33363b; vertical-align:top; }
th { color:#9a9ea4; font-weight:600; }
tr.sec td { background:#2e3238; font-weight:600; }
textarea { width:100%; min-height:110px; background:#1a1c1f; color:var(--text); border:1px solid var(--line); border-radius:5px; padding:8px; font:12.5px/1.45 ui-monospace, Menlo, monospace; }
input, select { background:#1a1c1f; color:var(--text); border:1px solid var(--line); border-radius:5px; padding:4px 6px; font:inherit; }
pre { white-space:pre-wrap; background:#1a1c1f; border:1px solid var(--line); border-radius:5px; padding:8px; font:12px/1.45 ui-monospace, Menlo, monospace; max-height:420px; overflow:auto; }
.part { margin-bottom:14px; } .part .row { display:flex; gap:8px; align-items:center; margin:4px 0; flex-wrap:wrap; }
.tag { display:inline-block; font-size:11px; padding:1px 6px; border-radius:9px; border:1px solid var(--line); color:#c8ccd2; }
.tag.ok { border-color:var(--ok); color:var(--ok); } .tag.bad { border-color:var(--bad); color:var(--bad); } .tag.warn { border-color:var(--warn); color:var(--warn); }
.faults li { color:var(--bad); } .nofaults { color:var(--ok); }
.grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap:12px; }
.img { background:#1a1c1f; border:1px solid var(--line); border-radius:6px; padding:8px; }
.img.approved { border-color:var(--ok); } .img.declined { opacity:.55; border-color:var(--bad); }
.img img { width:100%; border-radius:4px; display:block; cursor:zoom-in; }
.img .row { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
.banner { padding:8px 12px; border-radius:6px; margin-bottom:12px; background:#3a3220; border:1px solid var(--warn); }
.banner.info { background:#20303f; border-color:var(--accent); }
dialog { background:var(--panel); color:var(--text); border:1px solid var(--line); border-radius:8px; max-width:560px; }
dialog.big { max-width:95vw; } dialog.big img { max-width:90vw; max-height:85vh; }
`;

/** The whole page: the frame, its style and its script. */
export function pageHtml(): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Mock-up studio</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>${STYLE}</style></head>
<body>
<header class="top"><h1 id="title">Mock-up studio</h1>
<button id="mainBtn">Main prompt and settings</button><button id="modelsBtn">Refresh OpenArt models</button>
<span id="jobs" class="dim"></span><span style="flex:1"></span><button id="stopBtn" class="bad">Stop the studio</button></header>
<div class="wrap"><nav id="pages"></nav><main id="view"><p class="dim">Choose a page.</p></main></div>
<dialog id="confirm"><p id="confirmText"></p><div class="row" style="display:flex;gap:8px;justify-content:flex-end"><button id="confirmNo">Cancel</button><button id="confirmYes" class="primary">Generate</button></div></dialog>
<dialog id="zoom" class="big"><img id="zoomImg" alt="picture"><div><button id="zoomClose">Close</button></div></dialog>
<script>${SCRIPT}</script>
</body></html>`;
}
