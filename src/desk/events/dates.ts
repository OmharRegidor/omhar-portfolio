import { EVENTS, type EventConfig, type MonthDay } from "./config";

export interface Day { y: number; m: number; d: number }

const manila = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23",
});

const partsOf = (date: Date) => Object.fromEntries(manila.formatToParts(date).map((p) => [p.type, Number(p.value)]));

export function manilaDay(date: Date): Day {
  const p = partsOf(date);
  return { y: p.year ?? 0, m: p.month ?? 0, d: p.day ?? 0 };
}

/** Hours since midnight in Batangas, for example 17.5 for half past five in the afternoon. */
export function manilaHour(date: Date): number {
  const p = partsOf(date);
  return (p.hour ?? 0) + (p.minute ?? 0) / 60;
}

const key = ([m, d]: MonthDay) => m * 100 + d;

export function isOn(event: EventConfig, day: Day): boolean {
  if (!event.dates) return false;
  const today = key([day.m, day.d]), from = key(event.dates.from), to = key(event.dates.to);
  return from <= to ? today >= from && today <= to : today >= from || today <= to;
}

export const byId = (id: string | null | undefined, events = EVENTS) => events.find((e) => e.id === id);

/** The single event for a date: the highest priority one in range, or the normal desk. */
export function activeEvent(date: Date, events = EVENTS): EventConfig {
  const day = manilaDay(date);
  const on = events.filter((e) => isOn(e, day)).sort((a, b) => b.priority - a.priority);
  return on[0] ?? events[0]!;
}

