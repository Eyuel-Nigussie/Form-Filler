// Demo "family" data so the app + extension are instantly usable without typing.
// Shows off multi-profile + shared trip/address data (REQUIREMENTS §13.1 family re-use).
"use client";

import type { Profile, ProfileField, ProfileKind } from "@form-filler/core";

function fields(obj: Record<string, string>): Record<string, ProfileField> {
  const now = new Date().toISOString();
  const out: Record<string, ProfileField> = {};
  for (const [key, value] of Object.entries(obj)) {
    out[key] = { key, value, updatedAt: now, confidence: 1 };
  }
  return out;
}

// Trip + home address are shared across the whole family.
const SHARED = {
  purpose_of_trip: "Tourism",
  intended_arrival_date: "2026-07-10",
  intended_departure_date: "2026-07-24",
  length_of_stay: "14 days",
  address_in_destination: "Hotel Meridiana, Via Roma 12, Florence, Italy",
  who_is_paying: "Self",
  home_address_line1: "48 Maple Grove",
  city: "Manchester",
  state_province: "Greater Manchester",
  postal_code: "M14 5TR",
  country: "United Kingdom",
};

function profile(name: string, kind: ProfileKind, data: Record<string, string>): Profile {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    kind,
    mode: "visa",
    fields: fields({ ...SHARED, ...data }),
    createdAt: now,
    updatedAt: now,
  };
}

export function demoProfiles(): Profile[] {
  return [
    profile("Sarah Johnson (me)", "self", {
      surname: "Johnson",
      given_names: "Sarah Marie",
      sex: "Female",
      marital_status: "Married",
      date_of_birth: "1988-04-17",
      place_of_birth_city: "Leeds",
      place_of_birth_country: "United Kingdom",
      nationality: "British",
      passport_number: "523901882",
      passport_type: "Ordinary",
      passport_issuing_country: "United Kingdom",
      passport_issue_date: "2019-06-01",
      passport_expiry_date: "2029-06-01",
      email: "sarah.johnson@example.com",
      phone_mobile: "+44 7700 900123",
      current_employer_name: "Northwind Analytics Ltd",
      occupation: "Data Scientist",
      monthly_income: "£4,800",
    }),
    profile("James Johnson (spouse)", "family_member", {
      surname: "Johnson",
      given_names: "James Peter",
      sex: "Male",
      marital_status: "Married",
      date_of_birth: "1986-11-02",
      place_of_birth_city: "Bristol",
      place_of_birth_country: "United Kingdom",
      nationality: "British",
      passport_number: "641220934",
      passport_type: "Ordinary",
      passport_issuing_country: "United Kingdom",
      passport_issue_date: "2021-02-14",
      passport_expiry_date: "2031-02-14",
      email: "james.johnson@example.com",
      phone_mobile: "+44 7700 900456",
      current_employer_name: "Bridgewater Architects",
      occupation: "Architect",
      spouse_full_name: "Sarah Marie Johnson",
    }),
    profile("Mia Johnson (child)", "family_member", {
      surname: "Johnson",
      given_names: "Mia Rose",
      sex: "Female",
      marital_status: "Single",
      date_of_birth: "2016-09-23",
      place_of_birth_city: "Manchester",
      place_of_birth_country: "United Kingdom",
      nationality: "British",
      passport_number: "705884419",
      passport_type: "Ordinary",
      passport_issuing_country: "United Kingdom",
      passport_issue_date: "2022-08-10",
      passport_expiry_date: "2027-08-10",
      father_full_name: "James Peter Johnson",
      mother_full_name: "Sarah Marie Johnson",
    }),
  ];
}
