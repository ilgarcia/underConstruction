// Runs scripts/send-test-email.tsx without a build step (jiti compiles the TSX on the fly).
// Usage: npm run email:test -- voce@exemplo.com   |   npm run email:test -- --dry-run
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { jsx: { runtime: "automatic" } });
await jiti.import("./send-test-email.tsx");
