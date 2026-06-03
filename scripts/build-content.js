const fs = require("fs/promises");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const outputDir = path.join(rootDir, "web");
const outputFile = path.join(outputDir, "content.js");
const ignoreDirs = new Set([".git", "node_modules", "scripts", "web"]);

async function walkMarkdownFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if (ignoreDirs.has(entry.name)) {
        continue;
      }

      files.push(...(await walkMarkdownFiles(absolutePath)));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(absolutePath);
    }
  }

  return files;
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function slugify(value, index) {
  const asciiSlug = value
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return asciiSlug || `section-${index}`;
}

function inlineMarkdown(text) {
  let html = escapeHtml(text);

  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const trimmedHref = href.trim();
    if (trimmedHref.endsWith(".md")) {
      return `<a href="#doc=${encodeURIComponent(trimmedHref)}">${escapeHtml(label)}</a>`;
    }
    return `<a href="${escapeHtml(trimmedHref)}" target="_blank" rel="noreferrer">${escapeHtml(label)}</a>`;
  });

  return html;
}

function tableRowToCells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim());
}

function extractSummary(markdown, title) {
  const lines = markdown.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("|") || /^[-*]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
      continue;
    }
    return trimmed;
  }

  return `围绕“${title}”整理的标准知识文档，可继续补充真实案例、数据和执行细则。`;
}

function renderMarkdown(markdown) {
  const lines = markdown.split(/\r?\n/);
  const html = [];
  const sections = [];
  let paragraphBuffer = [];
  let listBuffer = [];
  let listType = null;
  let tableBuffer = [];
  let headingIndex = 0;

  function flushParagraph() {
    if (!paragraphBuffer.length) {
      return;
    }

    html.push(`<p>${inlineMarkdown(paragraphBuffer.join(" "))}</p>`);
    paragraphBuffer = [];
  }

  function flushList() {
    if (!listBuffer.length || !listType) {
      return;
    }

    const items = listBuffer.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("");
    html.push(`<${listType}>${items}</${listType}>`);
    listBuffer = [];
    listType = null;
  }

  function flushTable() {
    if (!tableBuffer.length) {
      return;
    }

    const [headerRow, ...bodyRows] = tableBuffer;
    const headerCells = tableRowToCells(headerRow)
      .map((cell) => `<th>${inlineMarkdown(cell)}</th>`)
      .join("");
    const bodyHtml = bodyRows
      .map((row) => {
        const cells = tableRowToCells(row)
          .map((cell) => `<td>${inlineMarkdown(cell)}</td>`)
          .join("");
        return `<tr>${cells}</tr>`;
      })
      .join("");

    html.push(`<div class="table-wrap"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`);
    tableBuffer = [];
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : "";

    if (!trimmed) {
      flushParagraph();
      flushList();
      flushTable();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      flushTable();

      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const id = slugify(text, headingIndex);
      headingIndex += 1;
      sections.push({ id, level, text });
      html.push(`<h${level} id="${id}">${inlineMarkdown(text)}</h${level}>`);
      continue;
    }

    if (trimmed.startsWith("|") && isTableSeparator(nextLine)) {
      flushParagraph();
      flushList();
      tableBuffer.push(trimmed);
      i += 1;
      continue;
    }

    if (tableBuffer.length && trimmed.startsWith("|")) {
      tableBuffer.push(trimmed);
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      flushTable();

      if (listType && listType !== "ul") {
        flushList();
      }

      listType = "ul";
      listBuffer.push(bulletMatch[1].trim());
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      flushTable();

      if (listType && listType !== "ol") {
        flushList();
      }

      listType = "ol";
      listBuffer.push(orderedMatch[1].trim());
      continue;
    }

    flushList();
    flushTable();
    paragraphBuffer.push(trimmed);
  }

  flushParagraph();
  flushList();
  flushTable();

  return {
    html: html.join("\n"),
    sections
  };
}

async function build() {
  const markdownFiles = await walkMarkdownFiles(rootDir);
  const documents = [];

  for (const filePath of markdownFiles) {
    const relativePath = path.relative(rootDir, filePath).replace(/\\/g, "/");
    const markdown = await fs.readFile(filePath, "utf8");
    const titleMatch = markdown.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : path.basename(filePath, ".md");
    const category = relativePath.includes("/") ? relativePath.split("/")[0] : "00-总览";
    const summary = extractSummary(markdown, title);
    const rendered = renderMarkdown(markdown);
    const plainText = markdown.replace(/\s+/g, " ").trim();

    documents.push({
      id: relativePath,
      title,
      category,
      path: relativePath,
      summary,
      sections: rendered.sections,
      html: rendered.html,
      searchText: plainText
    });
  }

  documents.sort((left, right) => left.path.localeCompare(right.path, "zh-Hans-CN"));

  const categories = Array.from(
    documents.reduce((map, document) => {
      if (!map.has(document.category)) {
        map.set(document.category, {
          id: document.category,
          title: document.category.replace(/^\d+-/, ""),
          path: document.category,
          count: 0
        });
      }

      map.get(document.category).count += 1;
      return map;
    }, new Map()).values()
  ).sort((left, right) => left.path.localeCompare(right.path, "zh-Hans-CN"));

  const payload = {
    generatedAt: new Date().toISOString(),
    stats: {
      totalDocs: documents.length,
      totalCategories: categories.length,
      totalSops: documents.filter((document) => /SOP/i.test(document.title)).length
    },
    categories,
    documents
  };

  await fs.mkdir(outputDir, { recursive: true });
  await fs.writeFile(
    outputFile,
    `window.KNOWLEDGE_BASE = ${JSON.stringify(payload, null, 2)};\n`,
    "utf8"
  );

  console.log(`Built ${documents.length} documents into ${path.relative(rootDir, outputFile)}`);
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
