import { playerPreview } from "@/lib/og";
import { playerParams } from "@/lib/players";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return playerParams().map(({ slug }) => ({ image: `${slug}.png` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ image: string }> }) {
  const { image } = await params;
  if (!image.endsWith(".png")) return new Response(null, { status: 404 });
  return playerPreview("en", image.slice(0, -4));
}
