import { AtpAgent } from "@atproto/api";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
const DIR = import.meta.dirname;
const POSTS_FILE = join(DIR, "posts.txt");
const USED_FILE = join(DIR, "used.txt");

const dryRun = process.argv.includes("--dry-run");
const noDelay = process.argv.includes("--no-delay");

// Random delay: 0-180 minutes
if (!noDelay && !dryRun) {
  const MAX_DELAY_MS = 180 * 60 * 1000;
  const delayMs = Math.floor(Math.random() * MAX_DELAY_MS);
  console.log(
    `Sleeping ${Math.round(delayMs / 60000)} minutes before posting...`
  );
  await Bun.sleep(delayMs);
}

// Load posts
const posts = readFileSync(POSTS_FILE, "utf-8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line !== "");

if (posts.length === 0) {
  console.error("No posts found in posts.txt");
  process.exit(1);
}

// Load used posts
let used: Set<string>;
if (existsSync(USED_FILE)) {
  const content = readFileSync(USED_FILE, "utf-8").trim();
  used = new Set(
    content === "" ? [] : content.split("\n").map((l) => l.trim()).filter((l) => l !== "")
  );
} else {
  used = new Set();
}

// Reset if all posts have been used
if (posts.filter((p) => !used.has(p)).length === 0) {
  console.log("All posts used. Resetting.");
  used = new Set();
}

// Pick the next unused post in order
const post = posts.find((p) => !used.has(p))!;

console.log(`Posting: ${post.slice(0, 60)}...`);

if (dryRun) {
  console.log("[DRY RUN] Would post:", post);
} else {
  const agent = new AtpAgent({ service: "https://bsky.social" });
  await agent.login({
    identifier: process.env.BSKY_HANDLE!,
    password: process.env.BSKY_APP_PASSWORD!,
  });
  await agent.post({ text: post });
}

// Track used post
if (!dryRun) {
  used.add(post);
  writeFileSync(USED_FILE, [...used].join("\n") + "\n");
}

console.log(dryRun ? "Dry run complete." : "Posted successfully.");
