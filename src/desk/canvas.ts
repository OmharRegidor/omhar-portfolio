import { FLOWS, type Flow, type FlowNode } from "./flow-data";
import { ICONS } from "./flow-icons";

/* The workflows as they look on the n8n canvas: left to right on wide screens, top to bottom on narrow ones. */
type Kind = "trigger" | "square" | "wide" | "if" | "agent" | "model";
type Spot = [x: number, y: number];
interface Board { w: number; h: number; at: Record<string, Spot> }
const KIND: Record<string, Kind> = { gmail: "trigger", sched: "trigger", hook: "trigger", triage: "wide", writer: "wide", ai: "wide", needs: "if", agent: "agent", model: "model" };
const WIDE: Record<string, Board> = {
  "live-inbox": { w: 1510, h: 480, at: { gmail: [105, 150], filter: [265, 150], triage: [472, 150], needs: [690, 150], lookup: [872, 150], writer: [1084, 150], draft: [1288, 150], log: [1436, 150], skip: [872, 345] } },
  "sales-pulse": { w: 1300, h: 420, at: { sched: [120, 185], orders: [330, 185], code: [540, 185], ai: [775, 185], slack: [1010, 185], log: [1200, 185] } },
  sop: { w: 1200, h: 460, at: { hook: [130, 145], ack: [380, 145], agent: [710, 145], reply: [1060, 145], model: [660, 340] } },
};
const ROW = 88, column = (ids: string[], side: string): Board => ({ w: 360, h: ids.length * ROW + 24, at: { ...Object.fromEntries(ids.map((id, i): [string, Spot] => [id, [58, 56 + i * ROW]])), ...(side && { [side]: [306, 56 + (ids.indexOf(side === "skip" ? "needs" : "agent") + 0.5) * ROW] as Spot }) } });
const TALL: Record<string, Board> = {
  "live-inbox": column(["gmail", "filter", "triage", "needs", "lookup", "writer", "draft", "log"], "skip"), "sales-pulse": column(["sched", "orders", "code", "ai", "slack", "log"], ""), sop: column(["hook", "ack", "agent", "reply"], "model"),
};
const NS = "http://www.w3.org/2000/svg";
const make = <K extends keyof SVGElementTagNameMap>(tag: K, at: Record<string, string | number>, into?: Element) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); into?.append(e); return e; };
const kind = (id: string): Kind => KIND[id] ?? "square";
const size = (id: string, tall: boolean): Spot => { const k = kind(id); if (tall) return k === "model" ? [50, 50] : [56, 56]; return k === "wide" ? [236, 92] : k === "agent" ? [270, 108] : k === "model" ? [76, 76] : k === "if" ? [84, 84] : [92, 92]; };

export class Canvas {
  onStep: (index: number, total: number) => void = () => undefined;
  private now = 0; private tall = matchMedia("(max-width: 1000px), (max-aspect-ratio: 95/100)"); private still = matchMedia("(prefers-reduced-motion: reduce)");
  private nodes = new Map<string, SVGGElement>(); private wires = new Map<string, SVGPathElement>(); private pulse!: SVGGElement; private turn = 0;

  constructor(private svg: SVGSVGElement) { this.draw(); this.tall.addEventListener("change", () => this.show(this.now)); }
  private get flow(): Flow { return FLOWS[this.now]!; }
  show(i: number) { this.now = i; this.turn++; this.draw(); }

  private draw() {
    const { svg, flow } = this, tall = this.tall.matches, { w, h, at } = (tall ? TALL : WIDE)[flow.id]!, port = tall ? 5 : 6.5;
    svg.replaceChildren(); this.nodes.clear(); this.wires.clear(); svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.classList.toggle("n-tall", tall);
    const dots = make("pattern", { id: "n-dots", class: "n-dots", width: 24, height: 24, patternUnits: "userSpaceOnUse" }, make("defs", {}, svg)); make("circle", { cx: 12, cy: 12, r: 1.3 }, dots);
    make("rect", { width: w, height: h, fill: "url(#n-dots)" }, svg);
    const lines = make("g", {}, svg), ports = make("g", {}, svg);
    for (const [a, z] of flow.links) {
      const [x1, y1] = at[a]!, [x2, y2] = at[z]!, [w1, h1] = size(a, tall), [w2, h2] = size(z, tall), part = z === "model", side = z === "skip";
      let from: Spot, to: Spot, d: string;
      if (tall && (part || side)) { from = [x1 + w1 / 2 - (side ? 10 : 0), y1 + (side ? 16 : 12)]; to = [x2 - w2 / 2, y2]; d = `C${from[0] + 10} ${to[1]} ${from[0] + 24} ${to[1]} ${from[0] + 44} ${to[1]}L${to[0]} ${to[1]}`; }
      else if (tall) { from = [x1, y1 + h1 / 2 + (a === "needs" ? 3 : 0)]; to = [x2, y2 - h2 / 2 - (z === "needs" ? 3 : 0)]; d = `L${to[0]} ${to[1]}`; }
      else if (part) { from = [x2, y1 + h1 / 2]; to = [x2, y2 - h2 / 2]; d = `L${to[0]} ${to[1]}`; }
      else { from = side ? [x1 + 22, y1 + 22] : [x1 + w1 / 2 + (a === "needs" ? 6 : 0), y1]; to = [x2 - w2 / 2 - (z === "needs" ? 6 : 0), y2]; const mid = (to[0] - from[0]) / 2; d = side ? `C${from[0] + 84} ${from[1]} ${to[0] - 40} ${to[1]} ${to[0]} ${to[1]}` : `C${from[0] + mid} ${from[1]} ${to[0] - mid} ${to[1]} ${to[0]} ${to[1]}`; }
      d = `M${from[0]} ${from[1]}${d}`; make("path", { d, class: part ? "n-wire n-sub" : "n-wire" }, lines); this.wires.set(z, make("path", { d, class: "n-lit", pathLength: 1 }, lines));
      make("circle", { cx: from[0], cy: from[1], r: port, class: "n-port" }, ports);
      if (part) make("path", { d: `M${to[0]} ${to[1] - 7}l7 7l-7 7l-7 -7Z`, class: "n-port" }, ports); else make("circle", { cx: to[0], cy: to[1], r: port, class: "n-port" }, ports);
      if (a === "needs") make("text", tall ? (side ? { x: 226, y: to[1] - 8, class: "n-branch" } : { x: 12, y: (from[1] + to[1]) / 2 + 5, class: "n-branch" }) : side ? { x: to[0] - 62, y: to[1] + 26, class: "n-branch" } : { x: from[0] + 12, y: from[1] - 14, class: "n-branch" }, ports).textContent = side ? "false" : "true";
    }
    for (const node of flow.nodes) this.node(node, at[node.id]!, tall);
    svg.append(ports); this.pulse = make("g", { class: "n-pulse", visibility: "hidden" }, svg); make("circle", { r: tall ? 10 : 13 }, this.pulse); make("circle", { r: tall ? 4 : 5.5 }, this.pulse);
  }

  private node(node: FlowNode, [x, y]: Spot, tall: boolean) {
    const k = kind(node.id), [w, h] = size(node.id, tall), g = make("g", { class: "n-node", transform: `translate(${x} ${y})` }, this.svg), l = -w / 2, t = -h / 2, r = tall ? 11 : 16;
    if (k === "trigger") { const c = h / 2; make("path", { d: `M${l + c} ${t}H${-l - r}Q${-l} ${t} ${-l} ${t + r}V${-t - r}Q${-l} ${-t} ${-l - r} ${-t}H${l + c}A${c} ${c} 0 0 1 ${l + c} ${t}Z`, class: "n-box" }, g); make("path", { d: "M13 2 4 14h7l-1 8 9-12h-7z", class: "n-bolt", transform: tall ? `translate(${l - 23} -10) scale(.85)` : `translate(${l - 32} -13) scale(1.1)` }, g); }
    else if (k === "model") make("circle", { r: w / 2, class: "n-box" }, g);
    else if (k === "if") { const s = w * 0.76; make("rect", { x: -s / 2, y: -s / 2, width: s, height: s, rx: r * 0.8, transform: "rotate(45)", class: "n-box" }, g); }
    else make("rect", { x: l, y: t, width: w, height: h, rx: r, class: "n-box" }, g);
    const inside = !tall && (k === "wide" || k === "agent"), i = tall ? 26 : k === "model" || k === "wide" ? 34 : 40, icon = make("g", { transform: `translate(${inside ? l + 16 : -i / 2} ${-i / 2}) scale(${i / 24})` }, g); icon.innerHTML = ICONS[node.icon]!;
    const beside = tall && !["skip", "model"].includes(node.id), tx = inside ? l + (k === "wide" ? 62 : 70) : beside ? w / 2 + 16 : 0, ty = inside || beside ? -4 : h / 2 + (tall ? 20 : k === "if" ? 34 : 28), anchor = inside || beside ? "start" : "middle";
    const name = node.id === "skip" && tall ? "Skip" : node.id === "model" && tall ? "OpenAI" : node.name;
    make("text", { x: tx, y: ty, "text-anchor": anchor, class: "n-name" }, g).textContent = name;
    if (beside || !tall) make("text", { x: tx, y: ty + (tall ? 20 : 23), "text-anchor": anchor, class: "n-info" }, g).textContent = node.sub;
    const c = make("g", { class: "n-check", transform: k === "if" ? `translate(${-w * 0.27} ${h * 0.27})` : k === "model" ? `translate(${w * 0.36} ${h * 0.36})` : `translate(${-l - (tall ? 5 : 14)} ${-t - (tall ? 5 : 14)})` }, g); make("circle", { r: tall ? 8 : 10 }, c); make("path", { d: "M-4.5 0L-1.3 3.4L4.6 -3.2" }, c);
    this.nodes.set(node.id, g);
  }

  private hop(id: string, turn: number) {
    const wire = this.wires.get(id); if (!wire) return Promise.resolve();
    wire.classList.add("on"); if (this.still.matches) return new Promise<void>((r) => setTimeout(r, 500));
    const length = wire.getTotalLength(), from = performance.now(); this.pulse.setAttribute("visibility", "visible");
    return new Promise<void>((done) => { const f = (now: number) => { const k = Math.min(1, Math.max(0, now - from) / 520), p = wire.getPointAtLength(length * (k * k * (3 - 2 * k))); this.pulse.setAttribute("transform", `translate(${p.x} ${p.y})`); if (k < 1 && turn === this.turn) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  }

  async start() {
    this.show(this.now); const turn = this.turn, { run } = this.flow;
    for (const [i, id] of run.entries()) {
      await this.hop(id, turn); if (turn !== this.turn) return;
      this.pulse.setAttribute("visibility", "hidden"); this.nodes.get(id)!.classList.add("on"); this.onStep(i, run.length);
      await new Promise((r) => setTimeout(r, 380)); if (turn !== this.turn) return;
    }
  }
}
