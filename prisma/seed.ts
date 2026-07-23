import { prisma } from "../src/server/db/prisma";
import { seedDefaultCategories } from "../src/server/db/default-categories";

async function main() {
  const users = await prisma.user.findMany({ select: { id: true } });
  await Promise.all(users.map(({ id }) => seedDefaultCategories(id)));
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
