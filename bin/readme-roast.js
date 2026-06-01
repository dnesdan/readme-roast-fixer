#!/usr/bin/env node
import { readFile, writeFile, stat } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { analyzeReadme, formatReport, generateImprovedReadme } from "../src/readmeRoast.js";

const args = process.argv.slice(2);

function usage() {
  return `Usage:
  readme-roast [path] [--fix] [--output README.improved.md]

Examples:
  readme-roast
  readme-roast ../some-project
  readme-roast README.md --fix
`;
}

function parseArgs(input) {
  const options = {
    target: ".",
    fix: false,
    output: "README.improved.md"
  };

  for (let i = 0; i < input.length; i += 1) {
    const arg = input[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--fix") {
      options.fix = true;
    } else if (arg === "--output" || arg === "-o") {
      options.output = input[i + 1];
      i += 1;
    } else if (!arg.startsWith("-")) {
      options.target = arg;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!options.output) {
    throw new Error("--output requires a file path");
  }

  return options;
}

async function findReadme(target) {
  const absolute = resolve(target);
  const info = await stat(absolute);

  if (info.isFile()) {
    return absolute;
  }

  const candidates = ["README.md", "Readme.md", "readme.md"];
  for (const candidate of candidates) {
    const path = join(absolute, candidate);
    try {
      await stat(path);
      return path;
    } catch {
      // Try the next conventional filename.
    }
  }

  throw new Error(`No README.md found in ${absolute}`);
}

try {
  const options = parseArgs(args);

  if (options.help) {
    console.log(usage());
    process.exit(0);
  }

  const readmePath = await findReadme(options.target);
  const markdown = await readFile(readmePath, "utf8");
  const projectName = basename(resolve(readmePath, ".."));
  const report = analyzeReadme(markdown, { projectName });

  console.log(formatReport(report));

  if (options.fix) {
    const improved = generateImprovedReadme(markdown, report, { projectName });
    const outputPath = resolve(options.output);
    await writeFile(outputPath, improved);
    console.log(`\nWrote improved draft to ${outputPath}`);
  }

  process.exit(report.score < 70 ? 1 : 0);
} catch (error) {
  console.error(error.message);
  console.error("");
  console.error(usage());
  process.exit(2);
}
