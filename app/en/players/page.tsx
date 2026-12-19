import Players, { pageMetadata } from "@/app/_site/players";

export const metadata = pageMetadata("en");

export default function Page() {
  return <Players lang="en" />;
}
