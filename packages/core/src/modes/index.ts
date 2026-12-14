import type { ModeDef, ModeId } from "../types";
import { VISA_MODE } from "./visa";

// Agency & Personal modes ship on the same engine later (REQUIREMENTS §0).
// Visa is the launch wedge, so it's the only populated pack for now.
export const MODES: Record<ModeId, ModeDef> = {
  visa: VISA_MODE,
  agency: { id: "agency", label: "Agency / Clients", blurb: "Coming soon.", fields: [] },
  personal: { id: "personal", label: "Personal / Everything", blurb: "Coming soon.", fields: [] },
};

export function getMode(id: ModeId): ModeDef {
  return MODES[id];
}

export { VISA_MODE };
