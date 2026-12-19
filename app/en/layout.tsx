import type { ReactNode } from "react";
import { layoutMetadata, SiteLayout } from "@/app/_site/layout";

export { viewport } from "@/app/_site/layout";

export const metadata = layoutMetadata("en");

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteLayout lang="en">{children}</SiteLayout>;
}
