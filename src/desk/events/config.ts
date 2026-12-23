/** Every event on the site lives in this one file. To add one: add an entry, write a module beside this file that
    default-exports a `create` function (see halloween.ts), and run `pnpm build:desk`. The core scene is not touched. */
import type { EventFactory } from "../types";

export type MonthDay = readonly [month: number, day: number];

export interface EventConfig {
  id: string;
  label: string;
  /** First and last day, both included, in Asia/Manila. The range may cross the new year. */
  dates?: { from: MonthDay; to: MonthDay };
  /** When two events overlap, the higher number wins. */
  priority: number;
  palette: { signal: string; signalInk: string; glow: string; base: string };
  /** `hour` fixes the sky (0 to 24). Leave it out to follow the real time in Batangas. */
  light: { hour?: number; lamp: string; lampPower: number; ambient: number; bloom: number };
  action?: { label: string; goto?: string };
  whatsapp?: { label: string; text: string };
  /** What travels through the system scene. */
  carrier: "message" | "ghost" | "gift" | "sparkler";
  carrierName: string;
  still: string;
  socialImage: string;
  favicon: string;
  load?: () => Promise<{ default: EventFactory }>;
}

const art = (id: string) => ({
  still: `/atelier/desk/stills/${id}-hero`,
  socialImage: `/atelier/desk/stills/${id}-social.jpg`,
  favicon: `/atelier/desk/icons/${id}.svg`,
});

export const EVENTS: readonly EventConfig[] = [
  {
    id: "normal", label: "Normal", priority: 0,
    palette: { signal: "#FF5B45", signalInk: "#140604", glow: "#FFB27A", base: "#0D0D0D" },
    light: { lamp: "#FFC48A", lampPower: 1, ambient: 1, bloom: 0.28 },
    carrier: "message", carrierName: "message",
    ...art("normal"),
  },
  {
    id: "birthday", label: "Birthday", priority: 30,
    dates: { from: [11, 9], to: [11, 13] },
    palette: { signal: "#FFB23E", signalInk: "#1B0F00", glow: "#FF8F6B", base: "#120C0A" },
    light: { hour: 17.7, lamp: "#FFB070", lampPower: 0.9, ambient: 1.05, bloom: 0.36 },
    action: { label: "Blow out the candles" },
    whatsapp: { label: "Send Omhar a birthday message", text: "Happy birthday, Omhar! I saw the cake on your website." },
    carrier: "message", carrierName: "message",
    ...art("birthday"), load: () => import("./birthday"),
  },
  {
    id: "halloween", label: "Halloween", priority: 20,
    dates: { from: [10, 24], to: [11, 1] },
    palette: { signal: "#FF9A3C", signalInk: "#1A0C00", glow: "#A9E8D2", base: "#0A0C10" },
    light: { hour: 23.2, lamp: "#FFA45C", lampPower: 0.62, ambient: 0.75, bloom: 0.42 },
    action: { label: "Find the three bugs", goto: "#stack" },
    carrier: "ghost", carrierName: "ghost",
    ...art("halloween"), load: () => import("./halloween"),
  },
  {
    id: "christmas", label: "Christmas", priority: 10,
    dates: { from: [12, 1], to: [1, 6] },
    palette: { signal: "#FFC95C", signalInk: "#1A1000", glow: "#FF7A5C", base: "#0C0D0F" },
    light: { hour: 18.75, lamp: "#FFBE82", lampPower: 0.7, ambient: 0.9, bloom: 0.42 },
    carrier: "gift", carrierName: "gift",
    ...art("christmas"), load: () => import("./christmas"),
  },
  {
    id: "newyear", label: "New Year", priority: 15,
    dates: { from: [12, 30], to: [1, 2] },
    palette: { signal: "#FFD36A", signalInk: "#1A1200", glow: "#7FB8FF", base: "#0A0B12" },
    light: { hour: 23.9, lamp: "#FFC98C", lampPower: 0.7, ambient: 0.95, bloom: 0.42 },
    action: { label: "Light the fireworks" },
    carrier: "sparkler", carrierName: "sparkler",
    ...art("newyear"), load: () => import("./newyear"),
  },
];
