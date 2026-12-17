// Tests for field-mapping memory (the data moat). Pure logic — no DOM needed.
// Run: node --experimental-strip-types --no-warnings test/mapmemory.test.ts
import { MappingMemory, fieldFingerprint } from "../src/mapmemory.ts";
import { matchWithMemory, MEMORY_CONFIDENCE, type DomFieldInfo } from "../src/match.ts";
import { VISA_FIELDS } from "../src/modes/visa.ts";

let pass = 0;
let total = 0;
function check(name: string, cond: boolean) {
  total++;
  if (cond) pass++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
}

const SITE = "visa.example.gov";

// --- Fingerprint stability & specificity -------------------------------------------
const nameField: DomFieldInfo = { name: "applicant_surname", label: "Last name" };
check(
  "fingerprint prefers stable name over label",
  fieldFingerprint(nameField) === "name:applicant surname",
);
check(
  "fingerprint stable when label is reworded",
  fieldFingerprint({ ...nameField, label: "Family name (surname)" }) === fieldFingerprint(nameField),
);
check(
  "fingerprint falls back to label when no name/id",
  fieldFingerprint({ label: "Weird Custom Field" }) === "label:weird custom field",
);
check("fieldless field is not memorable", fieldFingerprint({}) === "");
check(
  "name vs label fingerprints never collide",
  fieldFingerprint({ name: "foo" }) !== fieldFingerprint({ label: "foo" }),
);

// --- Remember / recall --------------------------------------------------------------
const mem = new MappingMemory();
const quirky: DomFieldInfo = { name: "txtDocNo", label: "Doc. No." }; // heuristic misses this

check("heuristic misses the quirky field", matchWithMemory(quirky, VISA_FIELDS, mem, SITE) === null);

mem.remember(SITE, quirky, "passport_number");
const recalled = matchWithMemory(quirky, VISA_FIELDS, mem, SITE);
check("remembered mapping is now applied", recalled?.key === "passport_number");
check("remembered mapping reports memory confidence", recalled?.confidence === MEMORY_CONFIDENCE);

// --- Memory overrides a wrong heuristic match --------------------------------------
const overeager: DomFieldInfo = { name: "sur", label: "Surcharge reference" };
const beforeFix = matchWithMemory(overeager, VISA_FIELDS, mem, SITE);
mem.remember(SITE, overeager, null); // user: never fill this
check(
  "suppression (key:null) stops filling even if heuristic matched",
  matchWithMemory(overeager, VISA_FIELDS, mem, SITE) === null && beforeFix !== undefined,
);

// --- Reaffirm bumps count; change resets it ----------------------------------------
mem.remember(SITE, quirky, "passport_number");
check("reaffirming same key increments count", mem.recall(SITE, quirky)?.count === 2);
mem.remember(SITE, quirky, "national_id_number");
check("changing key resets count to 1", mem.recall(SITE, quirky)?.count === 1);

// --- Domain scoping -----------------------------------------------------------------
check("memory is scoped per domain", matchWithMemory(quirky, VISA_FIELDS, mem, "other.gov") === null);

// --- forget + size ------------------------------------------------------------------
check("size counts remembered fields", mem.size(SITE) === 2);
mem.forget(SITE, overeager);
check("forget removes a mapping", mem.size(SITE) === 1);

// --- Serialization round-trip -------------------------------------------------------
const json = JSON.parse(JSON.stringify(mem.toJSON()));
const restored = MappingMemory.fromJSON(json);
check(
  "memory survives a JSON round-trip",
  matchWithMemory(quirky, VISA_FIELDS, restored, SITE)?.key === "national_id_number",
);

// --- Stale remembered key (schema dropped it) is ignored gracefully ----------------
restored.remember(SITE, { name: "ghost" }, "key_that_no_longer_exists");
check(
  "a remembered key missing from the schema falls back to heuristic (no crash)",
  matchWithMemory({ name: "ghost" }, VISA_FIELDS, restored, SITE) === null,
);

console.log(`\n${pass}/${total} passed`);
if (pass !== total) process.exit(1);
