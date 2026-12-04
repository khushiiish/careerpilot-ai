import path from "node:path";
import dotenv from "dotenv";

const workspace = path.resolve(__dirname, "../../..");
const neonEnv: Record<string, string> = {};

dotenv.config({
  path: [path.join(workspace, ".env"), path.join(workspace, ".env.local")],
  processEnv: neonEnv,
  quiet: true,
});

for (const key of ["DATABASE_URL", "DIRECT_URL", "DATABASE_URL_UNPOOLED"]) {
  if (neonEnv[key]) process.env[key] ??= neonEnv[key];
}

dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });
