import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

async function sources(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const paths = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? sources(path) : [path];
    }),
  );
  return paths.flat();
}

const prohibited =
  /(?:linear|radial|conic)-gradient\s*\(|<\s*(?:linear|radial)gradient\b|(?:bg|border|text)-gradient\b/i;
const paths = (await Promise.all(["src", "public"].map(sources))).flat();
const relevant = paths.filter((path) => /\.(css|[jt]sx?|svg|html)$/.test(path));
const matches = (
  await Promise.all(
    relevant.map(async (path) =>
      prohibited.test(await readFile(path, "utf8")) ? path : null,
    ),
  )
).filter(Boolean);
if (matches.length) {
  console.error("Prohibited declarations in these files", matches);
  process.exitCode = 1;
} else {
  console.log(
    "Checked " + relevant.length + " source files for prohibited declarations.",
  );
}
