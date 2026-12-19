import Players, { pageMetadata } from "@/app/_site/players";

export const metadata = pageMetadata("id");

export default function Page() {
  return <Players lang="id" />;
}
