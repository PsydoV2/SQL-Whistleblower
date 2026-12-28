import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";
import { normalizeName } from "./verdict";

/** Zeichnet lokal ein Porträt. Gleicher Name ergibt immer dasselbe Gesicht. */
export function createPortrait(name: string): string {
  return createAvatar(notionists, {
    seed: normalizeName(name),
    // Zufällige Bärte und Gesten passen oft nicht zur Person.
    beardProbability: 0,
    gestureProbability: 0,
    bodyIconProbability: 0,
  }).toDataUri();
}
