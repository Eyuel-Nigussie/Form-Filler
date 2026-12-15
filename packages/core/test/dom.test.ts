// jsdom test for the real-DOM scan path: label discovery + field matching against markup
// that mirrors apps/web/app/test-form. Run: node --experimental-strip-types (see below).
import { JSDOM } from "jsdom";
import { describeField, fieldLabel, isFillableType, type Fillable } from "../src/dom.ts";
import { matchField } from "../src/match.ts";
import { VISA_FIELDS } from "../src/modes/visa.ts";

const HTML = `
<form>
  <label for="familyName">Family name</label><input id="familyName" name="familyName" />
  <label>Given name(s)<input id="givenNames" name="givenNames" /></label>
  <label for="email">Email address</label><input id="email" type="email" autocomplete="email" />
  <label for="mobile">Mobile telephone</label><input id="mobile" autocomplete="tel" />
  <label for="dob">Date of birth</label><input id="dob" type="date" />
  <label for="nat">X</label><input id="nat" placeholder="Enter your nationality" />
  <label for="passport">Passport number</label><input id="passport" name="passport" />
  <label for="sex">Sex</label><select id="sex"><option></option><option>Male</option><option>Female</option></select>
  <label for="postcode">Postcode</label><input id="postcode" name="postcode" />
  <label for="destAddr">Address while in destination</label><textarea id="destAddr"></textarea>
  <label for="referral">How did you hear about us?</label><input id="referral" name="referral" />
  <input type="hidden" id="csrf" name="csrf_token" />
  <input type="submit" value="Go" />
</form>`;

const dom = new JSDOM(HTML);
const doc = dom.window.document;
// jsdom's instanceof checks need the element constructors from its own window.
Object.assign(globalThis, {
  HTMLInputElement: dom.window.HTMLInputElement,
  HTMLTextAreaElement: dom.window.HTMLTextAreaElement,
  HTMLSelectElement: dom.window.HTMLSelectElement,
});

const expected: Record<string, string | null> = {
  familyName: "surname",
  givenNames: "given_names",
  email: "email",
  mobile: "phone_mobile",
  dob: "date_of_birth",
  nat: "nationality",
  passport: "passport_number",
  sex: "sex",
  postcode: "postal_code",
  destAddr: "address_in_destination",
  referral: null, // must NOT match anything
  csrf: null, // hidden -> skipped
};

const els = Array.from(doc.querySelectorAll<Fillable>("input, textarea, select"));
let pass = 0;
let total = 0;
for (const el of els) {
  if (el.id === "" || !(el.id in expected)) {
    // submit button etc.
    if (isFillableType(el as Fillable)) {
      /* a fillable with no expectation — ignore */
    }
    continue;
  }
  total++;
  const want = expected[el.id]!;
  let got: string | null = null;
  if (isFillableType(el)) {
    const info = describeField(el, doc);
    got = matchField(info, VISA_FIELDS)?.key ?? null;
  }
  const ok = got === (want ?? null);
  if (ok) pass++;
  const label = isFillableType(el) ? fieldLabel(el, doc) : "(skipped type)";
  console.log(
    `${ok ? "PASS" : "FAIL"}  #${el.id.padEnd(12)} label="${label}" -> ${got ?? "null"}${
      ok ? "" : `  (expected ${want ?? "null"})`
    }`,
  );
}
console.log(`\n${pass}/${total} passed`);
if (pass !== total) process.exit(1);
