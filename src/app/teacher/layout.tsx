import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.role === "TEACHER" && !user.teacherId) redirect("/login");
  return <AppShell user={user}>{children}</AppShell>;
}
