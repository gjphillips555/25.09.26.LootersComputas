import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Download, ExternalLink, FileText, ArrowDown } from "lucide-react";

export const Route = createFileRoute("/auto/misc")({
  component: MiscStuffPage,
});

function MiscStuffPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-10 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Auto · Misc Stuff</p>
          <h1 className="font-display text-3xl text-[#0b0b0c] sm:text-4xl">Misc Stuff</h1>
          <p className="max-w-2xl text-[#55555c]">
            Downloads, guides and handy pages. Everything here keeps the site header and footer.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-xl text-[#0b0b0c]">Downloads</h2>
          <div className="rounded-2xl border-2 border-[#0b0b0c] bg-white p-5 shadow-[4px_4px_0_#0b0b0c]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-[#0b0b0c] sm:w-56">
                <video
                  src="/grok_video_2026-11-25-05-11-47.mp4"
                  className="h-full w-full object-cover"
                  muted
                  loop
                  playsInline
                  autoPlay
                />
              </div>
              <div className="flex-1 space-y-3">
                <h3 className="font-display text-lg text-[#0b0b0c]">Siftah Mobile Promo Clip</h3>
                <p className="mt-1 text-sm text-[#55555c]">
                  30-second vertical clip featuring the Siftah Mobile brand. High-energy product teaser —
                  suitable for socials, ads or internal use. MP4, ~5 MB.
                </p>
                <a
                  href="/grok_video_2026-11-25-05-11-47.mp4"
                  download
                  className="group inline-flex items-center gap-3 rounded-2xl border-2 border-[#0b0b0c] bg-[#0b0b0c] px-5 py-3 font-bold text-white transition hover:bg-[#e3121b]"
                >
                  <span className="relative flex size-10 items-center justify-center">
                    <ArrowDown className="size-7 text-[#ff2a33] drop-shadow-[0_0_8px_#5cc8f2] animate-bounce" />
                  </span>
                  Download MP4
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl text-[#0b0b0c]">Guides & Documents</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <a
              href="/decals/index.html"
              className="group block rounded-2xl border-2 border-[#0b0b0c] bg-white p-5 shadow-[4px_4px_0_#0b0b0c] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#e3121b]"
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-[#0b0b0c] text-[#5cc8f2]">
                <FileText className="size-6" />
              </div>
              <h3 className="font-display text-lg text-[#0b0b0c]">Misc Decals</h3>
              <p className="mt-1 text-sm text-[#55555c]">
                Japanese OEM-style factory labels: radiator hot warnings, coolant, battery, hybrid high-voltage, SRS airbag, fuel and service stickers. Scroll the carousel and download PNGs.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#e3121b]">
                Open carousel <ExternalLink className="size-3.5" />
              </span>
            </a>

            <Link
              to={"/auto/vin" as "/"}
              className="group block rounded-2xl border-2 border-[#0b0b0c] bg-white p-5 shadow-[4px_4px_0_#0b0b0c] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#e3121b]"
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-[#0b0b0c] text-[#5cc8f2]">
                <FileText className="size-6" />
              </div>
              <h3 className="font-display text-lg text-[#0b0b0c]">VIN & vehicle ID guide (NZ)</h3>
              <p className="mt-1 text-sm text-[#55555c]">
                Minimum VIN on the car, ownership vs registered person, authenticity checks, stolen search, and PPSR money-owing fees.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#e3121b]">
                Open page <ExternalLink className="size-3.5" />
              </span>
            </Link>

            <Link
              to={"/auto/misc/nz-vehicle-security" as "/"}
              className="group block rounded-2xl border-2 border-[#0b0b0c] bg-white p-5 shadow-[4px_4px_0_#0b0b0c] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#e3121b]"
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-[#0b0b0c] text-[#5cc8f2]">
                <FileText className="size-6" />
              </div>
              <h3 className="font-display text-lg text-[#0b0b0c]">NZ Vehicle Security Guide</h3>
              <p className="mt-1 text-sm text-[#55555c]">
                Factory immobiliser & door-open alarm status for common New Zealand vehicles (Toyota, Ford, Mazda, Nissan and more). Searchable table + quick rules of thumb.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#e3121b]">
                Open page <ExternalLink className="size-3.5" />
              </span>
            </Link>

            <a
              href="/Toyota_Door_Open_Horn_Guide_2018_Plus%20(1).pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-2xl border-2 border-[#0b0b0c] bg-white p-5 shadow-[4px_4px_0_#0b0b0c] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#e3121b]"
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-[#0b0b0c] text-[#5cc8f2]">
                <FileText className="size-6" />
              </div>
              <h3 className="font-display text-lg text-[#0b0b0c]">Toyota Door-Open Horn Guide (2018+)</h3>
              <p className="mt-1 text-sm text-[#55555c]">
                Reference for NZ & RHD Toyota models: which trims sound the factory anti-theft horn when a door is opened without the fob. PDF download.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#e3121b]">
                Download PDF <Download className="size-3.5" />
              </span>
            </a>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
