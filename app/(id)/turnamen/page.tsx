import Tournaments, { pageMetadata } from "@/app/_site/tournaments";

export const metadata = pageMetadata("id");

export default function Page() {
  return <Tournaments lang="id" />;
}
