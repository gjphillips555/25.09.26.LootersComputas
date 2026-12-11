import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Fingerprint,
  Shield,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/auto/vin")({
  head: () => ({
    meta: [
      { title: "VIN Guide NZ · Identify, verify & check money owing | Siftah Auto" },
      {
        name: "description",
        content:
          "New Zealand VIN guide: minimum ID on a vehicle, ownership vs registered person, authenticity checks, stolen search, and PPSR money-owing fees.",
      },
    ],
  }),
  component: VinGuidePage,
});

function Section({
  id,
  icon,
  title,
  children,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3 rounded-2xl border-2 border-[#0b0b0c] bg-white p-5 shadow-[4px_4px_0_#0b0b0c]">
      <h2 className="flex items-center gap-2 font-display text-xl text-[#0b0b0c]">
        <span className="flex size-9 items-center justify-center rounded-xl bg-[#0b0b0c] text-[#5cc8f2]">{icon}</span>
        {title}
      </h2>
      <div className="space-y-3 text-sm leading-relaxed text-[#33333a]">{children}</div>
    </section>
  );
}

function VinGuidePage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-3">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Siftah Auto · NZ</p>
          <h1 className="font-display text-3xl text-[#0b0b0c] sm:text-4xl">VIN &amp; vehicle ID guide</h1>
          <p className="max-w-2xl text-[#55555c]">
            Practical New Zealand guide: what must be on the car, how ownership differs from the registered person,
            how to spot a dodgy VIN, and what checks are free vs paid.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to={"/auto/" as "/"}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0b0b0c] px-4 py-2 text-sm font-bold hover:bg-[#0b0b0c] hover:text-white"
            >
              <CarFront className="size-4" /> Back to Auto
            </Link>
            <Link
              to={"/auto/rego" as "/"}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0b0b0c] px-4 py-2 text-sm font-bold hover:bg-[#0b0b0c] hover:text-white"
            >
              <ClipboardCheck className="size-4" /> Rego Checker
            </Link>
            <Link
              to={"/auto/misc" as "/"}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0b0b0c] px-4 py-2 text-sm font-bold hover:bg-[#0b0b0c] hover:text-white"
            >
              Misc Stuff
            </Link>
          </div>
        </header>

        <nav className="flex flex-wrap gap-2 text-xs font-bold">
          {[
            ["minimum", "Minimum ID"],
            ["ownership", "Ownership"],
            ["authentic", "Authenticity"],
            ["checks", "Free vs paid"],
            ["buyer", "Buyer checklist"],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full border border-black/15 bg-[#f4f4f5] px-3 py-1.5 hover:border-[#0b0b0c]"
            >
              {label}
            </a>
          ))}
        </nav>

        <Section id="minimum" icon={<Fingerprint className="size-5" />} title="Minimum ID on the vehicle">
          <p>
            To <strong>uniquely identify</strong> a vehicle in New Zealand, the legal minimum on the car itself is:
          </p>
          <div className="overflow-x-auto rounded-xl border border-black/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0b0b0c] text-white">
                <tr>
                  <th className="px-3 py-2 font-bold">Vehicle</th>
                  <th className="px-3 py-2 font-bold">Minimum physical ID</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-black/10">
                  <td className="px-3 py-2">First registered / re-registered on or after <strong>1 April 1994</strong></td>
                  <td className="px-3 py-2">
                    <strong>One full 17-character VIN</strong>, permanently affixed (embossed plate or stamped into structure)
                  </td>
                </tr>
                <tr className="border-t border-black/10 bg-[#fafafa]">
                  <td className="px-3 py-2">Registered before 1 April 1994</td>
                  <td className="px-3 py-2">
                    <strong>Chassis / frame number</strong> (VIN not required unless the chassis number is gone)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Use the <strong>stamped / embossed VIN plate</strong> (or chassis stamp) — not only the etch on the rear window.
            </li>
            <li>
              A valid VIN is <strong>exactly 17 characters</strong>, never uses the letters <strong>I, O or Q</strong>, and can be decoded.
            </li>
            <li>
              A partial VIN (last 6 or first 11 characters) is <strong>not</strong> enough to uniquely identify a vehicle.
            </li>
          </ul>
          <p className="rounded-xl bg-[#fff8e6] px-3 py-2 text-[#5c4a00]">
            Number plates, door-jamb stickers and window etches are useful, but the permanent VIN/chassis stamp is the primary identifier for WoF and Police.
          </p>
        </Section>

        <Section id="ownership" icon={<Shield className="size-5" />} title="Ownership vs registered person">
          <p>
            <strong>Waka Kotahi does not record legal ownership.</strong> There is no US-style “title” for light vehicles in NZ.
            NZTA records the <strong>registered person</strong> — who is responsible for rego, RUC, fines and keeping details up to date.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-black/10 bg-[#f4f4f5] p-3">
              <p className="font-bold text-[#0b0b0c]">Legal ownership</p>
              <p className="mt-1 text-xs">
                Proven by documents: sale agreement, receipt, bank transfer, import ownership trail. Papers should include{" "}
                <strong>make, model and full VIN/chassis</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-black/10 bg-[#f4f4f5] p-3">
              <p className="font-bold text-[#0b0b0c]">Registered person (NZTA)</p>
              <p className="mt-1 text-xs">
                Change online with plate number (and often driver licence). Certificate of registration is a record of
                responsibility — <strong>not</strong> legal title.
              </p>
            </div>
          </div>
        </Section>

        <Section id="authentic" icon={<Search className="size-5" />} title="How to verify VIN authenticity">
          <p className="font-bold text-[#0b0b0c]">1. Physical check</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Even character depth, consistent font, clean edges</li>
            <li>Plate on a structural part; rivets/adhesive look original</li>
            <li>Same VIN on plate, dash (if present), door jamb and paperwork</li>
            <li>No grinding, filler, uneven re-stamping or fresh paint only around the number</li>
            <li>NZ-issued plates often show agency / “VIN PLATE” style marking and may have security notches</li>
          </ul>
          <p className="font-bold text-[#0b0b0c]">2. Format / check digit</p>
          <p>
            Many VINs (especially North American–style) put a <strong>check digit in position 9</strong>. If the maths does not
            match, the string is invalid or mistyped. That still does not prove the number belongs to that body shell.
          </p>
          <p className="font-bold text-[#0b0b0c]">3. Database checks</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Stolen:</strong>{" "}
              <a
                className="font-bold text-[#e3121b] underline"
                href="https://www.police.govt.nz/can-you-help-us/stolen-vehicles"
                target="_blank"
                rel="noopener noreferrer"
              >
                NZ Police stolen vehicles
              </a>{" "}
              (free; point-in-time)
            </li>
            <li>
              <strong>Money owing:</strong>{" "}
              <a
                className="font-bold text-[#e3121b] underline"
                href="https://ppsr.companiesoffice.govt.nz"
                target="_blank"
                rel="noopener noreferrer"
              >
                PPSR
              </a>{" "}
              — search by <strong>VIN</strong> (preferred), chassis and/or plate
            </li>
            <li>Match VIN on the car to Certificate of registration, WoF papers and any history report</li>
          </ul>
          <p className="flex items-start gap-2 rounded-xl border border-[#e3121b]/30 bg-[#fff5f5] px-3 py-2 text-[#7a1010]">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            If a VIN looks altered, missing or unlawfully affixed, do not buy. Inspectors should not issue WoF/CoF —
            refer to a VIN issuing agent (VTNZ, VINZ, AA, etc.) and involve Police if tampering is suspected.
          </p>
        </Section>

        <Section id="checks" icon={<CheckCircle2 className="size-5" />} title="Free vs paid checks">
          <div className="overflow-x-auto rounded-xl border border-black/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0b0b0c] text-white">
                <tr>
                  <th className="px-3 py-2">Check</th>
                  <th className="px-3 py-2">Free?</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-black/10">
                  <td className="px-3 py-2">Police stolen search</td>
                  <td className="px-3 py-2 font-bold text-emerald-700">Yes</td>
                  <td className="px-3 py-2">Plate, VIN, chassis or engine</td>
                </tr>
                <tr className="border-t border-black/10 bg-[#fafafa]">
                  <td className="px-3 py-2">Basic rego / WoF expiry</td>
                  <td className="px-3 py-2 font-bold text-emerald-700">Yes</td>
                  <td className="px-3 py-2">NZTA online tools</td>
                </tr>
                <tr className="border-t border-black/10">
                  <td className="px-3 py-2">PPSR (money owing)</td>
                  <td className="px-3 py-2 font-bold text-[#e3121b]">No</td>
                  <td className="px-3 py-2">
                    About <strong>$2 + GST ($2.30)</strong> per official search. Shows if a security interest exists — not the
                    exact balance.
                  </td>
                </tr>
                <tr className="border-t border-black/10 bg-[#fafafa]">
                  <td className="px-3 py-2">Commercial history (VIR etc.)</td>
                  <td className="px-3 py-2 font-bold text-[#e3121b]">No</td>
                  <td className="px-3 py-2">Often bundles stolen, finance flags, odometer notes</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Official PPSR:{" "}
            <a
              href="https://ppsr.companiesoffice.govt.nz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#e3121b] underline"
            >
              ppsr.companiesoffice.govt.nz <ExternalLink className="size-3.5" />
            </a>
          </p>
        </Section>

        <Section id="buyer" icon={<ClipboardCheck className="size-5" />} title="Buyer checklist">
          <ol className="list-decimal space-y-2 pl-5">
            <li>Read the <strong>full 17-character VIN</strong> from the metal plate or stamp</li>
            <li>Confirm format (17 chars, no I/O/Q) and match door jamb + rego docs</li>
            <li>
              Run the{" "}
              <a
                className="font-bold text-[#e3121b] underline"
                href="https://www.police.govt.nz/can-you-help-us/stolen-vehicles"
                target="_blank"
                rel="noopener noreferrer"
              >
                Police stolen check
              </a>
            </li>
            <li>
              Search{" "}
              <a
                className="font-bold text-[#e3121b] underline"
                href="https://ppsr.companiesoffice.govt.nz"
                target="_blank"
                rel="noopener noreferrer"
              >
                PPSR by VIN
              </a>{" "}
              (~$2.30)
            </li>
            <li>Both buyer and seller notify NZTA of the change of registered person at sale</li>
            <li>Keep a written sale agreement with full VIN, names, date and price</li>
          </ol>
          <p className="text-xs text-[#55555c]">
            This page is general information for NZ buyers and sellers — not legal advice. Rules and fees can change;
            always confirm on official Waka Kotahi, Police and Companies Office sites.
          </p>
        </Section>

        <div className="rounded-2xl border-2 border-[#0b0b0c] bg-[#0b0b0c] p-5 text-white">
          <p className="font-display text-lg">Related on Siftah Auto</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to={"/auto/rego" as "/"} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0b0b0c]">
              Rego Checker
            </Link>
            <Link to={"/plates/index.html" as "/"} className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">
              Plate Maker
            </Link>
            <Link to={"/auto/misc" as "/"} className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">
              Misc Stuff
            </Link>
            <Link to={"/auto/" as "/"} className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">
              Browse cars
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
