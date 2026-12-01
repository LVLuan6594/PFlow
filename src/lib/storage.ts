import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, "data");
const locks = new Map<string, Promise<unknown>>();

export async function readData<T>(name: string): Promise<T> {
  const file = path.join(dataDir, `${name}.json`);
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch (error: any) {
    if (error.code === "ENOENT") return [] as T;
    throw error;
  }
}

export async function writeData<T>(name: string, value: T): Promise<void> {
  const previous = locks.get(name) ?? Promise.resolve();
  const next = previous.then(async () => {
    await fs.mkdir(dataDir, { recursive: true });
    const file = path.join(dataDir, `${name}.json`);
    const temp = `${file}.${Date.now()}.tmp`;
    await fs.writeFile(temp, JSON.stringify(value, null, 2), "utf8");
    await fs.rename(temp, file);
  });
  locks.set(name, next);
  await next;
}
