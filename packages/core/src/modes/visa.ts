// "Visa & Government Forms" Mode template pack.
// Source of truth: REQUIREMENTS.md §13.3. Launch wedge (§0).
import type { FieldDef, ModeDef } from "../types";

const f = (d: FieldDef): FieldDef => d;

export const VISA_FIELDS: FieldDef[] = [
  // --- Personal / Identity ---
  f({ key: "surname", label: "Surname / Family name", type: "text", group: "Identity", aliases: ["family name", "last name", "surname"] }),
  f({ key: "given_names", label: "Given names", type: "text", group: "Identity", aliases: ["first name", "given name", "forename"] }),
  f({ key: "other_names_used", label: "Other names used", type: "text", group: "Identity", hint: "Maiden name, aliases", aliases: ["maiden name", "alias"] }),
  f({ key: "sex", label: "Sex", type: "enum", group: "Identity", options: ["Male", "Female", "Other"], aliases: ["gender"] }),
  f({ key: "marital_status", label: "Marital status", type: "enum", group: "Identity", options: ["Single", "Married", "Divorced", "Widowed", "Separated"] }),
  f({ key: "date_of_birth", label: "Date of birth", type: "date", group: "Identity", aliases: ["dob", "birth date"] }),
  f({ key: "place_of_birth_city", label: "Place of birth (city)", type: "text", group: "Identity", aliases: ["birth city", "city of birth"] }),
  f({ key: "place_of_birth_country", label: "Place of birth (country)", type: "text", group: "Identity", aliases: ["birth country", "country of birth"] }),
  f({ key: "nationality", label: "Nationality", type: "text", group: "Identity", aliases: ["citizenship"] }),
  f({ key: "other_nationalities", label: "Other nationalities", type: "text", group: "Identity" }),
  f({ key: "national_id_number", label: "National ID number", type: "text", group: "Identity", sensitive: true, aliases: ["national id", "ssn", "nin"] }),

  // --- Passport / Travel document ---
  f({ key: "passport_number", label: "Passport number", type: "text", group: "Passport", sensitive: true, aliases: ["passport no", "document number"] }),
  f({ key: "passport_type", label: "Passport type", type: "enum", group: "Passport", options: ["Ordinary", "Diplomatic", "Official", "Service"] }),
  f({ key: "passport_issuing_country", label: "Issuing country", type: "text", group: "Passport", aliases: ["country of issue"] }),
  f({ key: "passport_issue_date", label: "Issue date", type: "date", group: "Passport", aliases: ["date of issue"] }),
  f({ key: "passport_expiry_date", label: "Expiry date", type: "date", group: "Passport", aliases: ["date of expiry", "expiration date"] }),
  f({ key: "passport_place_of_issue", label: "Place of issue", type: "text", group: "Passport" }),

  // --- Contact & Address ---
  f({ key: "email", label: "Email", type: "email", group: "Contact", aliases: ["e-mail", "email address"] }),
  f({ key: "phone_mobile", label: "Mobile phone", type: "phone", group: "Contact", aliases: ["mobile", "cell", "phone number"] }),
  f({ key: "phone_home", label: "Home phone", type: "phone", group: "Contact", aliases: ["telephone", "landline"] }),
  f({ key: "home_address_line1", label: "Home address line 1", type: "text", group: "Contact", aliases: ["address", "street address"] }),
  f({ key: "home_address_line2", label: "Home address line 2", type: "text", group: "Contact" }),
  f({ key: "city", label: "City", type: "text", group: "Contact", aliases: ["town"] }),
  f({ key: "state_province", label: "State / Province", type: "text", group: "Contact", aliases: ["state", "province", "region"] }),
  f({ key: "postal_code", label: "Postal code", type: "text", group: "Contact", aliases: ["zip", "zip code", "postcode"] }),
  f({ key: "country", label: "Country", type: "text", group: "Contact" }),

  // --- Trip / Purpose (often shared across a family group) ---
  f({ key: "purpose_of_trip", label: "Purpose of trip", type: "text", group: "Trip", aliases: ["reason for visit", "purpose of visit"] }),
  f({ key: "intended_arrival_date", label: "Intended arrival date", type: "date", group: "Trip" }),
  f({ key: "intended_departure_date", label: "Intended departure date", type: "date", group: "Trip" }),
  f({ key: "length_of_stay", label: "Length of stay", type: "text", group: "Trip", aliases: ["duration of stay"] }),
  f({ key: "address_in_destination", label: "Address in destination", type: "longtext", group: "Trip", hint: "Hotel or host address", aliases: ["accommodation"] }),
  f({ key: "who_is_paying", label: "Who is paying", type: "text", group: "Trip", hint: "Self / sponsor / employer" }),
  f({ key: "ports_of_entry", label: "Port(s) of entry", type: "text", group: "Trip" }),

  // --- Travel companions / Family ---
  f({ key: "traveling_with", label: "Traveling with", type: "longtext", group: "Family", hint: "Names + relationships" }),
  f({ key: "father_full_name", label: "Father's full name", type: "text", group: "Family" }),
  f({ key: "father_date_of_birth", label: "Father's date of birth", type: "date", group: "Family" }),
  f({ key: "mother_full_name", label: "Mother's full name", type: "text", group: "Family" }),
  f({ key: "mother_date_of_birth", label: "Mother's date of birth", type: "date", group: "Family" }),
  f({ key: "spouse_full_name", label: "Spouse's full name", type: "text", group: "Family" }),
  f({ key: "spouse_date_of_birth", label: "Spouse's date of birth", type: "date", group: "Family" }),
  f({ key: "spouse_nationality", label: "Spouse's nationality", type: "text", group: "Family" }),

  // --- Work / Education ---
  f({ key: "current_employer_name", label: "Current employer", type: "text", group: "Work", aliases: ["employer"] }),
  f({ key: "occupation", label: "Occupation", type: "text", group: "Work", aliases: ["job title", "profession"] }),
  f({ key: "employer_address", label: "Employer address", type: "longtext", group: "Work" }),
  f({ key: "employer_phone", label: "Employer phone", type: "phone", group: "Work" }),
  f({ key: "monthly_income", label: "Monthly income", type: "text", group: "Work", aliases: ["salary", "income"] }),
  f({ key: "highest_education", label: "Highest education", type: "text", group: "Work", aliases: ["education level"] }),
  f({ key: "institution_name", label: "Institution name", type: "text", group: "Work", aliases: ["school", "university"] }),
  f({ key: "field_of_study", label: "Field of study", type: "text", group: "Work", aliases: ["major"] }),
  f({ key: "graduation_year", label: "Graduation year", type: "text", group: "Work" }),

  // --- Previous travel / History ---
  f({ key: "previous_visits", label: "Previous visits to country", type: "longtext", group: "History" }),
  f({ key: "previous_visa_numbers", label: "Previous visa number(s)", type: "text", group: "History", sensitive: true }),
  f({ key: "visa_refusals", label: "Any previous visa refusals?", type: "yesno", group: "History", reviewAlways: true, hint: "Prefills, but always review" }),
  f({ key: "countries_visited_5y", label: "Countries visited (last 5 years)", type: "longtext", group: "History" }),

  // --- Security / Eligibility (prefill but ALWAYS flag) ---
  f({ key: "declare_criminal", label: "Any criminal convictions?", type: "yesno", group: "Eligibility", reviewAlways: true }),
  f({ key: "declare_immigration_violation", label: "Any prior immigration violations?", type: "yesno", group: "Eligibility", reviewAlways: true }),
  f({ key: "declare_health", label: "Any communicable disease / health declaration?", type: "yesno", group: "Eligibility", reviewAlways: true }),
];

export const VISA_MODE: ModeDef = {
  id: "visa",
  label: "Visa & Government Forms",
  blurb: "Enter your details once, reuse them across every visa, embassy and gov form — for you and your whole family.",
  fields: VISA_FIELDS,
};
