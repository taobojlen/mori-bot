import * as cheerio from "cheerio";

const BASE_URL = "https://www.goodreads.com/quotes/tag/death";
const PAGES = 100;
const quotes: string[] = [];

for (let page = 1; page <= PAGES; page++) {
  const url = page === 1 ? BASE_URL : `${BASE_URL}?page=${page}`;
  console.error(`Fetching page ${page}...`);

  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Failed to fetch page ${page}: ${res.status}`);
    continue;
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  $(".quoteDetails").each((_, el) => {
    const quoteText = $(el)
      .find(".quoteText")
      .contents()
      .filter(function () {
        return this.type === "text";
      })
      .text()
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\s*[\u2015\u2014]\s*$/, "") // trailing ― or — from goodreads
      .replace(/^[\u201c"\u2018']+/, "")
      .replace(/[\u201c\u201d"\u2018\u2019']+$/, "")
      .trim();

    const author = $(el)
      .find(".authorOrTitle")
      .first()
      .text()
      .trim()
      .replace(/,$/, "");

    if (!quoteText || !author) return;

    const line = `${quoteText} — ${author}`;

    // Skip quotes too long for Bluesky (300 char limit)
    if (line.length > 300) {
      console.error(`  Skipping (${line.length} chars): ${line.slice(0, 60)}...`);
      return;
    }

    quotes.push(line);
  });

  // Be polite
  await Bun.sleep(1000);
}

console.error(`\nScraped ${quotes.length} quotes total.`);
console.log(quotes.join("\n"));
