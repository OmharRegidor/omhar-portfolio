import * as THREE from "three";
import { colour, type SessionView, type Tone } from "./session";

/* The two live screens on the desk. Everything on them is either true (the session, the time in Batangas) or
   marked as an example. */
const SANS = "'Atkinson Hyperlegible Next', Arial, sans-serif", WIDE = "Archivo, Arial, sans-serif", MONO = "'IBM Plex Mono', monospace";
export type PhoneView = "idle" | "order" | "done" | "contact";

class Screen<V extends string> {
  readonly texture: THREE.CanvasTexture;
  readonly material: THREE.MeshBasicMaterial;
  private c: CanvasRenderingContext2D;
  private last = "";
  constructor(private w: number, private h: number, public view: V, private draw: (c: CanvasRenderingContext2D, v: V, s: ScreenState) => void) {
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    this.c = canvas.getContext("2d", { willReadFrequently: true })!; // kept in main memory, so sending it to the scene is quick
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    this.material = new THREE.MeshBasicMaterial({ map: this.texture });
  }
  /** Draws again at the next chance, for a picture that has just arrived. */
  refresh() { this.last = ""; }
  render(s: ScreenState, force = false) {
    const key = this.view + JSON.stringify(s);
    if (key === this.last && !force) return;
    this.last = key;
    this.c.clearRect(0, 0, this.w, this.h);
    this.draw(this.c, this.view, s);
    this.texture.needsUpdate = true;
  }
}
export interface ScreenState { time: string; signal: string; ink: string; event: string; session?: SessionView }

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lh: number) {
  let line = "";
  for (const word of text.split(" ")) {
    if (line && c.measureText(line + " " + word).width > width) { c.fillText(line, x, y); y += lh; line = word; } else line = line ? line + " " + word : word;
  }
  c.fillText(line, x, y);
  return y + lh;
}
const box = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[], fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

const MUTED = "#B4ADA2", TEXT = "#F2EDE4", COL = 15.6;
const TONES: Record<Tone, string> = { word: "#D9A5F0", string: "#9BD3A5", number: "#F4B27A", call: "#8FC1EE", note: "#9A9388", plain: TEXT };
export const laptopScreen = () => new Screen<"idle">(1280, 800, "idle", (c, _v, s) => {
  const { file, from, code, shell, at } = s.session!;
  c.fillStyle = "#0D0D0D"; c.fillRect(0, 0, 1280, 800); c.fillStyle = "#1B1917"; c.fillRect(0, 0, 1280, 74); c.fillRect(0, 520, 1280, 46);
  c.font = `400 26px ${MONO}`; c.fillStyle = TEXT; c.fillText(file, 40, 46);
  c.fillStyle = MUTED; c.textAlign = "right"; c.fillText(`Batangas ${s.time}`, 1240, 46); c.textAlign = "left";
  code.forEach((line, i) => {
    const y = 122 + i * 40, now = at === "code" && i === code.length - 1;
    if (now) { c.fillStyle = "#1a1816"; c.fillRect(0, y - 29, 1280, 40); }
    c.fillStyle = now ? s.signal : "#7d766c"; c.fillText(String(from + i), 40, y);
    for (const [col, text, tone] of colour(line)) { c.fillStyle = TONES[tone]; c.fillText(text, 96 + col * COL, y); }
    if (now) { c.fillStyle = TEXT; c.fillRect(97 + line.length * COL, y - 24, 14, 32); }
  });
  c.fillStyle = s.signal; c.fillRect(0, 520, 8, 46); c.fillStyle = MUTED; c.fillText("bash  ~/my-portfolio", 40, 552);
  const rows: SessionView["shell"] = shell.length ? shell : [["cmd", ""]];
  rows.forEach(([kind, text], i) => {
    const y = 606 + i * 42;
    if (kind === "out") {
      c.fillStyle = MUTED; c.fillText(text, 40, y);
      for (const m of text.matchAll(/429|RATE_LIMITED|BAD_REQUEST|PAYLOAD_TOO_LARGE|1 passed/g)) { const x = 40 + m.index * COL; box(c, x - 2, y - 27, m[0].length * COL + 4, 36, 5, s.signal); c.fillStyle = s.ink; c.fillText(m[0], x, y); }
      return;
    }
    c.fillStyle = s.signal; c.fillText("$", 40, y); c.fillStyle = TEXT; c.fillText(text, 40 + 2 * COL, y);
    if (at === "shell" && i === rows.length - 1) c.fillRect(41 + (text.length + 2) * COL, y - 24, 14, 32);
  });
});

export const phoneScreen = () => {
  const photo = new Image(), screen = new Screen<PhoneView>(540, 1120, "idle", (c, view, s) => drawPhone(c, view, s, photo));
  photo.onload = () => screen.refresh(); photo.src = "/atelier/desk/wallpaper.webp";
  return screen;
};
function drawPhone(c: CanvasRenderingContext2D, view: PhoneView, s: ScreenState, photo: HTMLImageElement) {
  c.fillStyle = "#0b0b0b"; c.beginPath(); c.roundRect(0, 0, 540, 1120, 64); c.fill(); c.save(); c.clip();
  c.textAlign = "left";
  if (view === "idle") {
    if (photo.complete && photo.naturalWidth) c.drawImage(photo, 0, 0, 540, 1120);
    c.textAlign = "center"; c.fillStyle = "#F2EDE4"; c.font = `600 112px ${WIDE}`; c.fillText(s.time, 270, 156);
    c.font = `400 32px ${SANS}`; c.fillStyle = "#D8D1C6"; c.fillText("Batangas, Philippines", 270, 206);
    c.restore(); return;
  }
  c.fillStyle = "#171513"; c.fillRect(0, 0, 540, 160);
  box(c, 32, 64, 68, 68, 34, view === "contact" ? s.signal : "#4a4540");
  c.fillStyle = view === "contact" ? s.ink : "#F2EDE4"; c.font = `600 30px ${WIDE}`; c.textAlign = "center"; c.fillText(view === "contact" ? "OR" : "M", 66, 109); c.textAlign = "left";
  c.fillStyle = "#F2EDE4"; c.font = `600 32px ${SANS}`; c.fillText(view === "contact" ? "Omhar Regidor" : "Maria", 120, 94);
  c.fillStyle = "#B4ADA2"; c.font = `400 24px ${SANS}`; c.fillText(view === "contact" ? "Batangas, Philippines" : "Example customer", 120, 128);
  if (view === "contact") {
    box(c, 88, 700, 420, 214, [34, 34, 8, 34], s.signal);
    c.fillStyle = s.ink; c.font = `400 33px ${SANS}`; wrap(c, "Hi Omhar, I saw your portfolio and want to talk about a project.", 116, 754, 366, 44);
    box(c, 28, 968, 400, 84, 42, "#23201d"); c.fillStyle = "#B4ADA2"; c.font = `400 28px ${SANS}`; c.fillText("Ready to send", 62, 1020);
    box(c, 444, 968, 84, 84, 42, s.signal); c.fillStyle = s.ink; c.beginPath(); c.moveTo(472, 990); c.lineTo(506, 1010); c.lineTo(472, 1030); c.fill();
  } else {
    box(c, 28, 220, 440, 250, [34, 34, 34, 8], "#2a2623");
    c.fillStyle = "#F2EDE4"; c.font = `400 34px ${SANS}`; wrap(c, "Hi! Can I order 2 boxes of ensaymada for Saturday, 3 pm pickup?", 58, 276, 384, 46);
    c.font = `400 24px ${MONO}`; c.fillStyle = "#B4ADA2"; c.fillText(s.time, 380, 448);
    box(c, 28, 496, 190, 50, 25, "#1d1a18"); c.fillStyle = "#B4ADA2"; c.font = `400 24px ${SANS}`; c.fillText("Sample order", 52, 530);
    if (view === "done") {
      box(c, 88, 600, 424, 252, [34, 34, 8, 34], s.signal);
      c.fillStyle = s.ink; c.font = `600 36px ${SANS}`; c.fillText("Order confirmed", 116, 656);
      c.font = `400 32px ${SANS}`; wrap(c, "2 boxes of ensaymada. Pickup Saturday at 3 pm. See you then!", 116, 706, 370, 42);
    }
  }
  c.restore();
}
