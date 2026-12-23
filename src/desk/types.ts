import type * as THREE from "three";
import type { EventConfig } from "./events/config";
import type { World } from "./world";

export interface FrameInfo { t: number; dt: number; reduced: boolean }

/** One button the page draws over the 3D scene, so every 3D target also works by touch and keyboard. */
export interface Hotspot { id: string; label: string; at: () => THREE.Vector3; zone: string; visible: () => boolean; press: () => void }

export interface EventSet {
  /** Props that stand on the desk. The core scales them in and out. */
  group: THREE.Group;
  hotspots?: Hotspot[];
  update?: (f: FrameInfo) => void;
  dispose?: () => void;
  /** Runs the memorable action, from the hero button. */
  act?: () => void;
  /** Starts the sound made in code, and returns how to stop it. */
  sound?: (audio: AudioContext) => () => void;
}

export interface EventContext { world: World; config: EventConfig; say: (text: string) => void; small: boolean }
export type EventFactory = (ctx: EventContext) => EventSet;
