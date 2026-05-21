import { redirect } from "next/navigation";

import { MobileTeacherShell } from "@/components/mobile-teacher/MobileTeacherShell";
import { requireTeacher } from "@/lib/auth";

export default async function TeacherAppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireTeacher();
  if (!user.teacherId) redirect("/login");
  return <MobileTeacherShell user={user}>{children}</MobileTeacherShell>;
}

