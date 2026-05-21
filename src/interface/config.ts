import { homedir } from "os";
import { join } from "path";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";

export const CONFIG_DIR = join(homedir(), ".config", "node-llm-test");
export const CONFIG_PATH = join(CONFIG_DIR, "config.json");

export interface ICLIConfig {
  wordlistFile?: string;
  number?: number;
  level?: number;
  write?: string;
  noPrint?: boolean;
  verbose?: boolean;
  excludeinfo?: boolean;
}

const CONFIG_KEYS: Record<string, keyof ICLIConfig> = {
  "wordlist-file": "wordlistFile",
  number: "number",
  level: "level",
  write: "write",
  "no-print": "noPrint",
  verbose: "verbose",
  excludeinfo: "excludeinfo",
};

export const VALID_KEYS = Object.keys(CONFIG_KEYS);

export function normalizeKey(key: string): keyof ICLIConfig | undefined {
  return CONFIG_KEYS[key];
}

export function getConfigPath(): string {
  return CONFIG_PATH;
}

export function readConfig(): ICLIConfig {
  try {
    if (existsSync(CONFIG_PATH)) {
      const content = readFileSync(CONFIG_PATH, "utf-8");
      return JSON.parse(content) as ICLIConfig;
    }
  } catch {
    // ignore read/parse errors
  }
  return {};
}

export function writeConfig(config: ICLIConfig): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + "\n");
}

function parseValue(key: keyof ICLIConfig, value: string): any {
  if (key === "number" || key === "level") {
    const num = parseInt(value, 10);
    if (Number.isNaN(num)) {
      console.error(`Error: "${key}" requires a valid integer`);
      process.exit(1);
    }
    return num;
  }
  if (key === "noPrint" || key === "verbose" || key === "excludeinfo") {
    const lower = value.toLowerCase();
    if (["true", "1", "yes"].includes(lower)) return true;
    if (["false", "0", "no"].includes(lower)) return false;
    console.error(`Error: "${key}" requires a boolean value (true/false)`);
    process.exit(1);
  }
  return value;
}

export function setConfigValue(key: string, value: string): ICLIConfig {
  const config = readConfig();
  const normalizedKey = normalizeKey(key);
  if (!normalizedKey) {
    console.error(
      `Error: Unknown config key "${key}". Valid keys: ${VALID_KEYS.join(", ")}`,
    );
    process.exit(1);
  }
  (config as any)[normalizedKey] = parseValue(normalizedKey, value);
  writeConfig(config);
  return config;
}

export function unsetConfigValue(key: string): ICLIConfig {
  const config = readConfig();
  const normalizedKey = normalizeKey(key);
  if (!normalizedKey) {
    console.error(
      `Error: Unknown config key "${key}". Valid keys: ${VALID_KEYS.join(", ")}`,
    );
    process.exit(1);
  }
  delete (config as any)[normalizedKey];
  writeConfig(config);
  return config;
}
