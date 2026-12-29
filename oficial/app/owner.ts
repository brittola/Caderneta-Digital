import { env } from "cloudflare:workers";

// Only use an identity verified by the hosting platform.
export async function isOwner(email: string) {
  const owner = env.OWNER_EMAIL?.trim().toLowerCase();
  return Boolean(owner && email.trim().toLowerCase() === owner);
}
