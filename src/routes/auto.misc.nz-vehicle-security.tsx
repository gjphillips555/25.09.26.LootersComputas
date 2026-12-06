import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/auto/misc/nz-vehicle-security")({
  component: NzVehicleSecurityPage,
});

function NzVehicleSecurityPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-2 py-4 sm:px-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Misc Stuff</p>
            <h1 className="font-display text-2xl text-[#0b0b0c]">NZ Vehicle Security Guide</h1>
          </div>
          <a
            href="/nz_vehicle_security_guide.html"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[#0b0b0c] px-3 py-1.5 text-xs font-bold hover:bg-[#0b0b0c] hover:text-white"
          >
            Open standalone
          </a>
        </div>
        <div className="overflow-hidden rounded-2xl border-2 border-[#0b0b0c] bg-[#0f1117] shadow-[4px_4px_0_#0b0b0c]">
          <iframe
            src="/nz_vehicle_security_guide.html"
            title="NZ Vehicle Security Guide"
            className="h-[80vh] w-full border-0"
          />
        </div>
      </div>
    </AppShell>
  );
}
