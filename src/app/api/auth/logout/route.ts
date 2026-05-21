import { deleteCurrentSession } from "@/lib/auth";
import { redirectTo } from "@/lib/http";

export async function POST() {
  await deleteCurrentSession();
  return redirectTo("/login");
}
