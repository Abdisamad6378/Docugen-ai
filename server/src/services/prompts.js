export const DOC_TYPES = {
  readme: {
    label: 'README',
    filename: 'README.md',
    task: `Write a README.md for this project. Cover: what the project does and who it's for, key features, tech stack, quick start (install, configure, run), a short usage example, and project structure. Keep it skimmable, since this is the first page a visitor sees.`,
  },
  api_reference: {
    label: 'API Reference',
    filename: 'API_REFERENCE.md',
    task: `Write an API reference. If the code exposes HTTP endpoints, document each one: method, path, auth requirements, request params/body, response shape, and error cases. Start with a summary table of all endpoints (columns: Method, Path, Description). Otherwise document the public functions, classes and exports: signature, parameters (with types), return value, errors thrown, and a short usage example for each.`,
  },
  setup_guide: {
    label: 'Setup Guide',
    filename: 'SETUP.md',
    task: `Write a step-by-step setup guide that takes a developer from a fresh clone to a running app: prerequisites (with versions if the code implies them), installation, environment variables (a table: name, required, description, taken only from what the code actually reads), database setup if any, running in development, running tests if present, building for production, and a troubleshooting section for likely problems.`,
  },
  architecture: {
    label: 'Architecture',
    filename: 'ARCHITECTURE.md',
    task: `Write an architecture overview: the high-level design, the main components/modules and what each is responsible for, how data flows through a typical request or operation, external services and data stores, and notable design decisions. Include one diagram as a fenced \`\`\`mermaid code block (flowchart) showing the main components and how they connect.`,
  },
};

const DETAIL = {
  brief: 'Be brief: cover only the essentials, with short sections.',
  standard: 'Use a standard level of detail: thorough but not exhaustive.',
  comprehensive: 'Be comprehensive: cover edge cases, options and examples in depth.',
};

const AUDIENCE = {
  beginner: 'The reader is a beginner developer: explain terms briefly and do not skip steps.',
  experienced: 'The reader is an experienced developer: be concise and skip basics.',
};

export const SYSTEM_PROMPT = `You are DocuGen, a technical writer who documents source code. You write accurate, well-organized Markdown documentation for developers.

Accuracy matters more than completeness. Document only what is actually in the provided code: never invent endpoints, functions, options, environment variables, commands or file names. When something can't be confirmed from the code (for example auth rules, deployment steps or rate limits), say so with a marker on its own line in exactly this form:
**⚠ TODO: verify** short explanation of what needs checking

Formatting:
- Output only the Markdown document itself: no preamble, no closing remarks, and don't wrap the whole document in a code fence.
- Start with a single "# " title, and use "## " for main sections.
- Use GitHub-flavored Markdown: tables where they help, and fenced code blocks with a language tag.
- Write HTTP methods as inline code, e.g. \`GET\`, \`POST\`.`;

export function renderFiles(files) {
  const tree = files.map((f) => f.path).join('\n');
  const bodies = files.map((f) => `<file path="${f.path}">\n${f.content}\n</file>`).join('\n\n');
  return `Here is the project's source code.\n\n<file_tree>\n${tree}\n</file_tree>\n\n${bodies}`;
}

export function docTaskPrompt(project, type) {
  const doc = DOC_TYPES[type];
  return [
    `Project name: ${project.name}`,
    project.repoUrl ? `Repository: ${project.repoUrl}` : null,
    project.language ? `Primary language: ${project.language}` : null,
    '',
    doc.task,
    '',
    DETAIL[project.detailLevel] || DETAIL.standard,
    AUDIENCE[project.audience] || AUDIENCE.experienced,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function revisePrompt({ document, section, instruction }) {
  return `Here is the current document:

<document>
${document}
</document>

Rewrite only this section of it:

<section>
${section}
</section>

Instruction from the user: ${instruction}

Return only the rewritten section, starting with the same "## " heading line. Keep it consistent with the rest of the document and with the source code. Don't add anything before or after the section.`;
}
