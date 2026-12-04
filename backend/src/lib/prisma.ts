import { PrismaClient } from "@prisma/client";
import { PrismaPg} from "@prisma/adapter-pg";
import { env } from "../config/env";

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL, max: 5 });

const prisma=new PrismaClient({ adapter });

export default prisma;
