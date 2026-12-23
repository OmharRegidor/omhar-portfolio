/* What runs on the laptop: real server code from this site being written, then real attacks on it from the terminal.
   Every line of code, command and answer was copied from the project or from a real run. */
export interface Shell { cmd: string; out: string[] }
export interface Scene { file: string; from: number; code: string[]; shell: Shell[] }
export interface SessionView { file: string; from: number; code: string[]; shell: [kind: "cmd" | "out", text: string][]; at: "code" | "shell"; next: string }

export const SCENES: Scene[] = [
  { file: "lib/rate-limit.ts", from: 76, code: [
    "async limit(id) {",
    "  const now = Date.now();",
    "  const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);",
    "  const success = recent.length < max;",
    "  if (success) recent.push(now);",
    "  hits.set(id, recent);",
    "  if (hits.size > MAX_TRACKED_IDS) prune(now);",
  ], shell: [
    { cmd: "seq 11 | xargs -I@ curl -so/dev/null -w '%{http_code} ' -d'{' $API", out: ["400 400 400 400 400 400 400 400 400 400 429"] },
    { cmd: "curl -s -d'{' $API", out: ['{"error":{"code":"RATE_LIMITED","message":"Too many requests"}}'] },
  ] },
  { file: "app/api/demo/inbox/route.ts", from: 57, code: [
    "// 3. Parse + strict-validate { email }.",
    "let body: unknown;",
    "try {",
    "  body = JSON.parse(new TextDecoder().decode(raw));",
    "} catch {",
    "  return err(\"BAD_REQUEST\", \"Invalid JSON\", 400);",
    "}",
    "const parsed = InboxDemoRequestSchema.safeParse(body);",
  ], shell: [
    { cmd: "curl -s -d'{\"admin\":true}' $API", out: ['{"error":{"code":"BAD_REQUEST","message":"Schema validation failed"}}'] },
    { cmd: "head -c 9000 /dev/zero | curl -s --data-binary @- $API", out: ['{"error":{"code":"PAYLOAD_TOO_LARGE","message":"Body too large"}}'] },
  ] },
  { file: "lib/rate-limit.ts", from: 64, code: [
    "function prune(now: number) {",
    "  for (const [id, times] of hits) {",
    "    if (now - times[times.length - 1]! >= windowMs) hits.delete(id);",
    "  }",
    "  // Still too many live entries: drop the oldest-inserted ones.",
    "  for (const id of hits.keys()) {",
    "    if (hits.size <= MAX_TRACKED_IDS) break;",
    "    hits.delete(id);",
    "  }",
    "}",
  ], shell: [{ cmd: "npx vitest run tests/unit/rate-limit.test.ts", out: ["Test Files  1 passed (1)"] }] },
];

/** An empty screen, for when the camera flies in behind the text. */
export const CLEAR: SessionView = { file: "", from: 1, code: [], shell: [], at: "shell", next: "" };

const CODE = 30, CMD = 26, WAIT = 0.8, REST = 5;
const size = (c: string[]) => c.reduce((n, l) => n + l.trimStart().length + 1, 0);
const lengths = SCENES.map((s) => size(s.code) / CODE + WAIT + s.shell.reduce((n, x) => n + x.cmd.length / CMD + WAIT * 2, 0) + REST);
export const LOOP = lengths.reduce((a, b) => a + b, 0);
/** Visitors arrive just as the first attack goes out. */
export const START = size(SCENES[0]!.code) / CODE + 0.4;

/** What the screen shows this many seconds into the session. It repeats. */
export function sessionAt(seconds: number): SessionView {
  let t = seconds % LOOP, i = 0; while (t >= lengths[i]! && i < SCENES.length - 1) t -= lengths[i++]!;
  const { file, from, code, shell } = SCENES[i]!, view: SessionView = { file, from, code: [], shell: [], at: "code", next: "" };
  let left = Math.floor(t * CODE);
  for (const line of code) {
    const indent = line.length - line.trimStart().length, need = line.length - indent + 1;
    if (left < need) { view.code.push(line.slice(0, indent + left)); view.next = line[indent + left] ?? "\n"; return view; }
    view.code.push(line); left -= need;
  }
  t -= size(code) / CODE + WAIT; view.at = "shell";
  for (const { cmd, out } of shell) {
    if (t < 0) return view;
    const n = Math.floor(t * CMD); view.shell.push(["cmd", cmd.slice(0, n)]); if (n < cmd.length) { view.next = cmd[n]!; return view; }
    t -= cmd.length / CMD + WAIT; if (t < 0) return view;
    out.forEach((o) => view.shell.push(["out", o])); t -= WAIT;
  }
  view.shell.push(["cmd", ""]); return view;
}

const SIGNS: Record<string, string> = { " ": "Space", "\n": "Enter", ",": "Comma", ".": "Period", "/": "Slash", ";": "Semicolon", "-": "Minus", "=": "Equal", "(": "Digit9", ")": "Digit0", "'": "Quote", '"': "Quote", "[": "BracketLeft", "{": "BracketLeft", "]": "BracketRight", "}": "BracketRight" };
/** The button on the desk's keyboard that writes this character. */
export const buttonFor = (char: string) => (/[a-z]/i.test(char) ? `Key${char.toUpperCase()}` : /\d/.test(char) ? `Digit${char}` : SIGNS[char] ?? "");

export type Tone = "word" | "string" | "number" | "call" | "note" | "plain";
const RULES = /(\/\/.*)|("[^"]*"?)|\b(async|function|const|let|if|for|of|return|try|catch|new|break|unknown)\b|\b(\d[\d_]*)\b|\b([A-Za-z]\w*)(?=\()/g;
/** Splits a line of code into coloured parts: column, text, colour. */
export function colour(line: string): [col: number, text: string, tone: Tone][] {
  const parts: [number, string, Tone][] = []; let at = 0;
  for (const m of line.matchAll(RULES)) {
    if (m.index > at) parts.push([at, line.slice(at, m.index), "plain"]);
    parts.push([m.index, m[0], m[1] ? "note" : m[2] ? "string" : m[3] ? "word" : m[4] ? "number" : "call"]); at = m.index + m[0].length;
  }
  if (at < line.length) parts.push([at, line.slice(at), "plain"]);
  return parts;
}
