import { ParentShell } from "@/components/parent-mobile/ParentShell";
import { requireParent } from "@/lib/auth";

export default async function ParentAppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireParent();
  return <ParentShell user={user}>{children}</ParentShell>;
}
