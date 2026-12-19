import { SiteLayout } from "@/app/_site/layout";
import { NotFoundContent } from "@/app/_site/not-found";

export default function GlobalNotFound() {
  return (
    <SiteLayout lang="id">
      <NotFoundContent lang="id" />
    </SiteLayout>
  );
}
