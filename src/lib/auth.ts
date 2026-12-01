import { cookies } from "next/headers";
import { readData } from "./storage";
import type { User } from "@/types";

const COOKIE = "pflow_demo_user";
export async function getCurrentUser(): Promise<User | null> {
  const id = cookies().get(COOKIE)?.value;
  if (!id) return null;
  const users = await readData<any[]>("users");
  const user = users.find(u => u.id === id);
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe as User;
}
export const sessionCookieName = COOKIE;
