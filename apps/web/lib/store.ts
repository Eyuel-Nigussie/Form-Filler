// Local-first persistence. Deliberately behind a small interface so Weekend-3 can swap
// the implementation for Supabase (REQUIREMENTS §5, §6) without touching the UI.
"use client";

import type { Profile, ProfileField } from "@form-filler/core";

const KEY = "form-filler.profiles.v1";
const ACTIVE_KEY = "form-filler.activeProfile.v1";

function uid(): string {
  // crypto.randomUUID is available in all target browsers.
  return crypto.randomUUID();
}

export function loadProfiles(): Profile[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Profile[]) : [];
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: Profile[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(profiles));
}

export function getActiveId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACTIVE_KEY);
}

export function setActiveId(id: string): void {
  window.localStorage.setItem(ACTIVE_KEY, id);
}

export function createProfile(name: string): Profile {
  const now = new Date().toISOString();
  return {
    id: uid(),
    name: name.trim() || "Untitled profile",
    kind: "applicant",
    mode: "visa",
    fields: {},
    createdAt: now,
    updatedAt: now,
  };
}

export function setField(
  profile: Profile,
  key: string,
  value: string,
  meta?: Partial<Pick<ProfileField, "sourceSnippet" | "confidence">>,
): Profile {
  const now = new Date().toISOString();
  const fields = { ...profile.fields };
  if (value.trim() === "") {
    delete fields[key];
  } else {
    fields[key] = { key, value, updatedAt: now, ...meta };
  }
  return { ...profile, fields, updatedAt: now };
}
