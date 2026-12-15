// A sample visa-style form to test the browser extension against. Deliberately uses
// varied label styles (explicit <label for>, placeholder-only, autocomplete, a <select>,
// a <textarea>) plus one unrelated field that should NOT be filled.
export const metadata = { title: "Test form — Form Filler" };

const input =
  "mt-1 w-full rounded-lg border p-2 text-sm bg-[var(--panel-2)] text-[var(--text)]";

export default function TestForm() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-lg font-bold">Sample Visa Application (test form)</h1>
      <p className="mt-1 mb-6 text-sm" style={{ color: "var(--muted)" }}>
        Load the extension, sync a profile from the dashboard, then click “Scan &amp; fill
        this page”. The “How did you hear about us?” field should stay empty.
      </p>

      <form className="space-y-4 rounded-xl border p-5" style={{ background: "var(--panel)" }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Family name
            <input id="familyName" name="familyName" className={input} />
          </label>
          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Given name(s)
            <input id="givenNames" name="givenNames" className={input} />
          </label>

          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Email address
            <input id="email" name="email" type="email" autoComplete="email" className={input} />
          </label>
          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Mobile telephone
            <input id="mobile" name="mobile" autoComplete="tel" className={input} />
          </label>

          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Date of birth
            <input id="dob" name="dob" type="date" className={input} />
          </label>
          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Nationality
            <input id="nat" name="nat" placeholder="Enter your nationality" className={input} />
          </label>

          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Passport number
            <input id="passport" name="passport" className={input} />
          </label>
          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Passport expiry date
            <input id="ppexp" name="ppexp" type="date" className={input} />
          </label>

          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Sex
            <select id="sex" name="sex" className={input}>
              <option value="">—</option>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </label>
          <label className="block text-xs" style={{ color: "var(--muted)" }}>
            Postcode
            <input id="postcode" name="postcode" className={input} />
          </label>
        </div>

        <label className="block text-xs" style={{ color: "var(--muted)" }}>
          Address while in destination
          <textarea id="destAddr" name="destAddr" rows={2} className={input} />
        </label>

        <label className="block text-xs" style={{ color: "var(--muted)" }}>
          How did you hear about us?
          <input id="referral" name="referral" className={input} />
        </label>

        <button
          type="button"
          className="rounded-lg px-4 py-2 text-sm font-semibold"
          style={{ background: "var(--accent)", color: "#06142e" }}
        >
          Submit (disabled in demo)
        </button>
      </form>
    </main>
  );
}
