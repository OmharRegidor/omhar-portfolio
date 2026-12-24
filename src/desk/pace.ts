/* How often the desk is drawn, and how sharp. These two numbers decide most of the work the graphics card does. */

/** Pictures per second while the visitor scrolls, points or presses. */
export const FAST = 60;
/** Pictures per second while only the small movements on the desk are going on. */
export const CALM = 30;
/** The most pixels one picture may have, unless the screen itself has more. */
const PIXELS = 4_200_000;

/** Holds the drawing at a steady rate, also on screens that refresh 120 times a second. */
export class Pace {
  private next = 0;
  due(now: number, rate: number) {
    const gap = 1000 / rate; if (now < this.next - 1.5) return false;
    this.next = now - this.next > gap ? now + gap : this.next + gap; return true;
  }
}

/** Pixels drawn per point on the page. Large windows get fewer extra ones, but never less than 1. */
export const sharpness = (screen: number, w: number, h: number, most: number) => Math.min(screen, most, Math.max(1, Math.sqrt(PIXELS / Math.max(1, w * h))));
