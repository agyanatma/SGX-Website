import PlayerPage, { playerMetadata, type PlayerPageProps } from "@/app/_site/player";
import { playerParams } from "@/lib/players";

export const dynamicParams = false;

export function generateStaticParams() {
  return playerParams();
}

export function generateMetadata(props: PlayerPageProps) {
  return playerMetadata("en", props);
}

export default function Page(props: PlayerPageProps) {
  return <PlayerPage lang="en" {...props} />;
}
