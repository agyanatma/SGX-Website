import type { ReactNode } from "react";
import { layoutMetadata, SiteLayout } from "@/app/_site/layout";

export { viewport } from "@/app/_site/layout";

export const metadata = layoutMetadata("id");

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteLayout lang="id">{children}</SiteLayout>;
}
