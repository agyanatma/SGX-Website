import Tournaments, { pageMetadata } from "@/app/_site/tournaments";

export const metadata = pageMetadata("en");

export default function Page() {
  return <Tournaments lang="en" />;
}
