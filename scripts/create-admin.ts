import readline from "readline";
import { connectDB } from "../src/lib/db";
import { User } from "../src/models/User";
import { hashPassword } from "../src/lib/auth";

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

async function main() {
  const email = (process.env.SUPER_ADMIN_EMAIL || (await ask("Super Admin Email: "))).toLowerCase();
  const name = await ask("Full Name: ");
  const password = await ask("Strong Password (min 12 chars): ");

  if (password.length < 12) {
    console.error("Password must be at least 12 characters.");
    process.exit(1);
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    console.error(`User ${email} already exists.`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  await User.create({ name: name || "Super Admin", email, passwordHash, role: "SUPER_ADMIN", isActive: true });
  console.log(`Super Admin account created for ${email}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
