import { prisma } from "../src/lib/prisma";
import { ensureAllStudentAccounts } from "../src/lib/student-accounts";

async function main() {
  const result = await ensureAllStudentAccounts();
  console.log(`student accounts: total=${result.total}, created=${result.created}, updated=${result.updated}`);
  for (const account of result.accounts) {
    console.log(`${account.created ? "created" : "updated"}\t${account.studentName}\t${account.username}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

