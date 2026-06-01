import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeReadme, generateImprovedReadme } from "../src/readmeRoast.js";

test("scores a thin README lower and reports missing sections", () => {
  const report = analyzeReadme("# Tiny\n\nDoes stuff.", { projectName: "tiny" });

  assert.equal(report.score < 70, true);
  assert.equal(report.missing.some((finding) => finding.key === "install"), true);
  assert.equal(report.missing.some((finding) => finding.key === "usage"), true);
});

test("accepts a useful README", () => {
  const markdown = `# Useful Tool

[![CI](https://example.com/badge.svg)](https://example.com)

Useful Tool helps maintainers audit project documentation before publishing a repo with clearer setup instructions.

## Features

- Audits structure

## Installation

\`\`\`bash
npm install
\`\`\`

## Usage

\`\`\`bash
npm start
\`\`\`

## License

MIT

[Docs](https://example.com)
`;

  const report = analyzeReadme(markdown, { projectName: "useful-tool" });
  assert.equal(report.score, 100);
});

test("generates a replacement draft", () => {
  const report = analyzeReadme("# My App\n\nA short description for this small project.", { projectName: "my-app" });
  const improved = generateImprovedReadme("# My App", report, { projectName: "my-app" });

  assert.match(improved, /^# My App/m);
  assert.match(improved, /## Installation/);
  assert.match(improved, /## Usage/);
});
