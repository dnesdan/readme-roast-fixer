const REQUIRED_SECTIONS = [
  {
    key: "install",
    label: "Installation",
    patterns: [/^#{2,3}\s+(installation|install|setup|getting started)\b/im],
    fix: "Add exact install commands for a fresh machine."
  },
  {
    key: "usage",
    label: "Usage",
    patterns: [/^#{2,3}\s+(usage|quick start|examples?|how to use)\b/im],
    fix: "Show the shortest useful command or workflow."
  },
  {
    key: "features",
    label: "Features",
    patterns: [/^#{2,3}\s+(features|what it does|capabilities)\b/im],
    fix: "List concrete user-facing capabilities."
  },
  {
    key: "license",
    label: "License",
    patterns: [/^#{2,3}\s+license\b/im, /\bMIT\b|\bApache-2\.0\b|\bGPL\b|\bBSD\b/i],
    fix: "State the license so visitors know whether they can reuse it."
  }
];

const QUALITY_CHECKS = [
  {
    key: "hasTitle",
    pass: (text) => /^#\s+\S+/m.test(text),
    label: "Missing H1 title",
    fix: "Start with a clear project name."
  },
  {
    key: "hasCodeBlock",
    pass: (text) => /```[\s\S]*?```/.test(text),
    label: "No fenced code examples",
    fix: "Add copyable commands in fenced code blocks."
  },
  {
    key: "hasDescription",
    pass: (text) => {
      const firstBodyParagraph = text
        .split(/\n{2,}/)
        .map((part) => part.trim())
        .find(isPlainParagraph);
      return Boolean(firstBodyParagraph && wordCount(firstBodyParagraph) >= 12);
    },
    label: "Weak opening description",
    fix: "Explain who it is for and what problem it solves in the first paragraph."
  },
  {
    key: "hasBadgesOrLinks",
    pass: (text) => /!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(text),
    label: "No badges or external links",
    fix: "Add status badges or links to docs, releases, demos, or package pages."
  }
];

export function analyzeReadme(markdown, options = {}) {
  const sectionFindings = REQUIRED_SECTIONS.map((section) => {
    const passed = section.patterns.some((pattern) => pattern.test(markdown));
    return {
      key: section.key,
      label: section.label,
      passed,
      severity: passed ? "pass" : "high",
      message: passed ? `${section.label} section found.` : `${section.label} section is missing.`,
      fix: section.fix
    };
  });

  const qualityFindings = QUALITY_CHECKS.map((check) => {
    const passed = check.pass(markdown);
    return {
      key: check.key,
      label: check.label,
      passed,
      severity: passed ? "pass" : "medium",
      message: passed ? `${check.label.replace(/^Missing |^No |^Weak /, "")} looks okay.` : check.label,
      fix: check.fix
    };
  });

  const findings = [...sectionFindings, ...qualityFindings];
  const missing = findings.filter((finding) => !finding.passed);
  const score = Math.max(0, Math.round(100 - missing.reduce((total, finding) => {
    return total + (finding.severity === "high" ? 15 : 8);
  }, 0)));

  return {
    projectName: options.projectName || extractTitle(markdown) || "your-project",
    score,
    findings,
    missing
  };
}

export function formatReport(report) {
  const lines = [
    `README Roast: ${report.projectName}`,
    `Score: ${report.score}/100`,
    ""
  ];

  if (report.missing.length === 0) {
    lines.push("No major issues found. This README is in solid shape.");
    return lines.join("\n");
  }

  lines.push("Findings:");
  for (const finding of report.missing) {
    lines.push(`- [${finding.severity}] ${finding.message}`);
    lines.push(`  Fix: ${finding.fix}`);
  }

  return lines.join("\n");
}

export function generateImprovedReadme(markdown, report, options = {}) {
  const projectName = extractTitle(markdown) || titleize(options.projectName || report.projectName);
  const existingDescription = extractDescription(markdown);
  const description = existingDescription || `${projectName} helps developers explain, install, and use this project without guessing.`;

  return `# ${projectName}

${description}

## Features

- Clear project summary at the top.
- Copyable installation and usage commands.
- Practical examples for new users.
- Explicit license and contribution notes.

## Installation

\`\`\`bash
git clone <your-repo-url>
cd ${slugify(projectName)}
npm install
\`\`\`

## Usage

\`\`\`bash
npm start
\`\`\`

Replace this section with the shortest path from zero to a useful result. Include required environment variables, input files, and expected output.

## Examples

\`\`\`bash
# Example command
npm start -- --help
\`\`\`

## Development

\`\`\`bash
npm test
\`\`\`

## Contributing

Issues and pull requests are welcome. Please include a short description, reproduction steps for bugs, and tests for behavior changes.

## License

MIT

---

## Original README Notes

${report.missing.length === 0 ? "The original README passed the current checks." : report.missing.map((finding) => `- ${finding.message} ${finding.fix}`).join("\n")}
`;
}

function extractTitle(markdown) {
  return markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
}

function extractDescription(markdown) {
  const blocks = markdown.split(/\n{2,}/).map((block) => block.trim());
  return blocks.find((block) => {
    return isPlainParagraph(block) && wordCount(block) >= 8;
  });
}

function isPlainParagraph(block) {
  return Boolean(block) &&
    !block.startsWith("#") &&
    !block.startsWith("```") &&
    !/^!?\[[^\]]*\]/.test(block) &&
    !/^\[!\[[^\]]*\]/.test(block);
}

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function titleize(value) {
  return String(value)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "project";
}
