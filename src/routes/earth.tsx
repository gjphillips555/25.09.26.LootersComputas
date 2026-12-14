import { createFileRoute } from "@tanstack/react-router";
import { EarthGlobe } from "@/components/siftah/earth-globe";

export const Route = createFileRoute("/earth")({
  head: () => ({
    meta: [
      { title: "Earth · Satellite globe · Siftah Solutions" },
      {
        name: "description",
        content: "Spin a satellite globe and zoom from orbit to rooftops. Esri imagery plus NASA's latest published pass.",
      },
    ],
  }),
  component: EarthPage,
});

function EarthPage() {
  return <EarthGlobe />;
}
