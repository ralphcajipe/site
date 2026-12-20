import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORED_DIRS = new Set(['.git', '.github', 'node_modules']);
const ALLOWED_MARKDOWN = new Set(['README.md', 'FEATURE_MAP.md', 'AGENTS.md']);

const findings = [];

function report(rule, file, line, message, fix) {
  findings.push({ rule, file, line, message, fix });
}

function toRel(fullPath) {
  return path.relative(ROOT, fullPath).replace(/\\/g, '/');
}

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function lineOf(content, index) {
  return content.slice(0, index).split('\n').length;
}

function stripStringsForJs(source) {
  return source
    .replace(/`(?:\\.|[^`\\])*`/g, (m) => ' '.repeat(m.length))
    .replace(/"(?:\\.|[^"\\])*"/g, (m) => ' '.repeat(m.length))
    .replace(/'(?:\\.|[^'\\])*'/g, (m) => ' '.repeat(m.length));
}

function checkNoComments(rel, content, ext) {
  if (ext === '.html') {
    const match = content.match(/<!--[\s\S]*?-->/);
    if (match) {
      report(
        'no-comments',
        rel,
        lineOf(content, match.index),
        'HTML comment found.',
        'Remove the comment; encode constraints as rules in scripts/check.mjs instead.'
      );
    }
    return;
  }

  if (ext === '.css') {
    const match = content.match(/\/\*[\s\S]*?\*\//);
    if (match) {
      report(
        'no-comments',
        rel,
        lineOf(content, match.index),
        'CSS comment found.',
        'Remove the comment; keep styles self-documenting.'
      );
    }
    return;
  }

  if (ext === '.js' || ext === '.mjs') {
    const stripped = stripStringsForJs(content);
    const blockMatch = stripped.match(/\/\*[\s\S]*?\*\//);
    if (blockMatch) {
      report(
        'no-comments',
        rel,
        lineOf(content, blockMatch.index),
        'JS block comment found.',
        'Remove the comment; express intent with clear names or rules in scripts/check.mjs.'
      );
    }
    const lineMatch = stripped.match(/(^|[^\S\r\n:])\/\/.*$/m);
    if (lineMatch) {
      report(
        'no-comments',
        rel,
        lineOf(content, lineMatch.index),
        'JS line comment found.',
        'Remove the comment; express intent with clear names or rules in scripts/check.mjs.'
      );
    }
  }
}

function checkDirectoryBoundaries(rel, ext) {
  if (ext === '.php' || rel.endsWith('.blade.php')) {
    report(
      'no-legacy-template',
      rel,
      1,
      'Legacy PHP or Blade template found in static GitHub Pages repo.',
      'Delete the file so agents do not copy server-side template patterns.'
    );
  }
  if (ext === '.md' && !ALLOWED_MARKDOWN.has(rel)) {
    report(
      'allowed-markdown',
      rel,
      1,
      'Unlisted Markdown file found.',
      'Keep prose minimal; only README.md, FEATURE_MAP.md, and AGENTS.md are allowed.'
    );
  }
  if (ext === '.css' && !rel.startsWith('styles/')) {
    report(
      'directory-boundaries',
      rel,
      1,
      'CSS file lives outside styles/.',
      'Move stylesheets into styles/ so directory structure signals context.'
    );
  }
  if (ext === '.js' && !rel.startsWith('js/')) {
    report(
      'directory-boundaries',
      rel,
      1,
      'Browser JS file lives outside js/.',
      'Move browser scripts into js/ so directory structure signals context.'
    );
  }
  if (ext === '.mjs' && !rel.startsWith('scripts/')) {
    report(
      'directory-boundaries',
      rel,
      1,
      'Tooling script lives outside scripts/.',
      'Move Node tooling scripts into scripts/.'
    );
  }
  if (ext === '.html' && rel.includes('/')) {
    report(
      'directory-boundaries',
      rel,
      1,
      'HTML page lives outside the repository root.',
      'Place public HTML pages at the repo root for clean GitHub Pages URLs.'
    );
  }
}

function checkPiiLeaks(rel, content) {
  const regex = /(ralphcajipe@gmail\.com|Manila|Philippines|Makati|Quezon City|Pasig|Asia\/Manila|\bPHT\b)/gi;
  let match;
  while ((match = regex.exec(content)) !== null) {
    report(
      'no-pii-leak',
      rel,
      lineOf(content, match.index),
      `Sensitive location or email token "${match[0]}" found in public source.`,
      'Remove or redact personal location, timezone, and email strings from public files.'
    );
  }
}

function checkCssEasing(rel, content) {
  const regex = /\b(ease-in-out|ease-in|ease-out|ease|cubic-bezier\s*\()/gi;
  let match;
  while ((match = regex.exec(content)) !== null) {
    report(
      'no-fixed-easing',
      rel,
      lineOf(content, match.index),
      `Fixed-duration easing "${match[0]}" found in CSS.`,
      'Drive interactive motion with js/physics.js springs (no ease or cubic-bezier transitions).'
    );
  }
}

function checkDevServerUrls(rel, content) {
  const regex = /(localhost|127\.0\.0\.1|\[::1\]:|@vite\/client)/gi;
  let match;
  while ((match = regex.exec(content)) !== null) {
    if (rel === 'scripts/verify-server.mjs' && match[0] === '127.0.0.1') {
      continue;
    }
    report(
      'no-dev-server-url',
      rel,
      lineOf(content, match.index),
      `Local dev-server reference "${match[0]}" found.`,
      'Remove local dev-server URLs so production GitHub Pages has zero failed requests.'
    );
  }
}

function isLocalRef(url) {
  if (!url) {
    return false;
  }
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('//')
  ) {
    return false;
  }
  return true;
}

function checkHtml(rel, content) {
  if (!/<html[^>]*\blang="[^"]+"/i.test(content)) {
    report(
      'html-required-meta',
      rel,
      1,
      'Missing lang attribute on <html>.',
      'Add lang="en" to the opening <html> tag.'
    );
  }
  if (!/<meta[^>]*charset=/i.test(content)) {
    report(
      'html-required-meta',
      rel,
      1,
      'Missing <meta charset>.',
      'Add <meta charset="utf-8"> inside <head>.'
    );
  }
  if (!/<meta[^>]*name="viewport"/i.test(content)) {
    report(
      'html-required-meta',
      rel,
      1,
      'Missing viewport meta tag.',
      'Add <meta name="viewport" content="width=device-width, initial-scale=1"> inside <head>.'
    );
  }
  const titleMatch = content.match(/<title>([\s\S]*?)<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) {
    report(
      'html-required-meta',
      rel,
      1,
      'Missing or empty <title>.',
      'Add a descriptive <title> inside <head>.'
    );
  }

  if (/type="images\/x-icon"/i.test(content)) {
    const idx = content.search(/type="images\/x-icon"/i);
    report(
      'valid-favicon-mime',
      rel,
      lineOf(content, idx),
      'Invalid favicon MIME type "images/x-icon".',
      'Change type="images/x-icon" to type="image/x-icon".'
    );
  }

  const styleBlock = content.match(/<style\b[^>]*>/i);
  if (styleBlock) {
    report(
      'no-inline-style-or-script-tag',
      rel,
      lineOf(content, styleBlock.index),
      'Inline <style> block found in HTML.',
      'Move styles into styles/site.css and link it with <link rel="stylesheet" href="styles/site.css">.'
    );
  }

  const scriptRegex = /<script\b([^>]*)>/gi;
  let scriptMatch;
  while ((scriptMatch = scriptRegex.exec(content)) !== null) {
    if (!/\bsrc="/i.test(scriptMatch[1])) {
      report(
        'no-inline-style-or-script-tag',
        rel,
        lineOf(content, scriptMatch.index),
        'Inline <script> block found in HTML.',
        'Move browser JS into js/ and load it with <script src="js/..." defer></script>.'
      );
    }
  }

  const twInvalid = content.match(/dark-mode:[a-z0-9-]+-\[#[^\]]+\]/i);
  if (twInvalid) {
    report(
      'no-invalid-tailwind-v2',
      rel,
      lineOf(content, twInvalid.index),
      `Invalid Tailwind v2 class "${twInvalid[0]}".`,
      'Replace Tailwind v3 arbitrary syntax with standard rules in styles/site.css.'
    );
  }

  const openDivs = (content.match(/<div\b/gi) || []).length;
  const closeDivs = (content.match(/<\/div>/gi) || []).length;
  if (openDivs !== closeDivs) {
    report(
      'balanced-div-tags',
      rel,
      1,
      `Unbalanced <div> tags: ${openDivs} opening vs ${closeDivs} closing.`,
      'Remove stray closing tags or add missing opening <div> tags.'
    );
  }

  const anchorRegex = /<a\b([^>]*)>/gi;
  let anchorMatch;
  while ((anchorMatch = anchorRegex.exec(content)) !== null) {
    const attrs = anchorMatch[1];
    if (/target="_blank"/i.test(attrs) && !/rel="[^"]*noopener[^"]*noreferrer[^"]*"/i.test(attrs)) {
      report(
        'external-link-rel',
        rel,
        lineOf(content, anchorMatch.index),
        'Anchor with target="_blank" is missing rel="noopener noreferrer".',
        'Add rel="noopener noreferrer" to the <a> tag.'
      );
    }
    const hrefMatch = attrs.match(/\bhref="([^"]+)"/i);
    if (hrefMatch && isLocalRef(hrefMatch[1])) {
      const targetPath = path.join(ROOT, hrefMatch[1].split('#')[0].split('?')[0]);
      if (!fs.existsSync(targetPath)) {
        report(
          'local-asset-exists',
          rel,
          lineOf(content, anchorMatch.index),
          `Local link target "${hrefMatch[1]}" does not exist.`,
          'Fix the href path or add the missing file.'
        );
      }
    }
  }

  const imgRegex = /<img\b([^>]*)>/gi;
  let imgMatch;
  while ((imgMatch = imgRegex.exec(content)) !== null) {
    const attrs = imgMatch[1];
    const altMatch = attrs.match(/\balt="([^"]*)"/i);
    if (!altMatch || !altMatch[1].trim()) {
      report(
        'img-alt-required',
        rel,
        lineOf(content, imgMatch.index),
        '<img> is missing a non-empty alt attribute.',
        'Add a descriptive alt="..." attribute.'
      );
    }
    const srcMatch = attrs.match(/\bsrc="([^"]+)"/i);
    if (srcMatch && isLocalRef(srcMatch[1])) {
      const targetPath = path.join(ROOT, srcMatch[1].split('#')[0].split('?')[0]);
      if (!fs.existsSync(targetPath)) {
        report(
          'local-asset-exists',
          rel,
          lineOf(content, imgMatch.index),
          `Local image "${srcMatch[1]}" does not exist.`,
          'Fix the src path or add the missing image file.'
        );
      }
    }
  }

  const dataImgRegex = /\bdata-img="([^"]+)"/gi;
  let dataImgMatch;
  while ((dataImgMatch = dataImgRegex.exec(content)) !== null) {
    const imgUrl = dataImgMatch[1];
    if (isLocalRef(imgUrl)) {
      const targetPath = path.join(ROOT, imgUrl.split('#')[0].split('?')[0]);
      if (!fs.existsSync(targetPath)) {
        report(
          'data-img-exists',
          rel,
          lineOf(content, dataImgMatch.index),
          `Dossier data-img "${imgUrl}" does not exist.`,
          'Fix the data-img path or add the missing image file.'
        );
      }
    }
  }

  const refRegex = /<(?:link|script)\b[^>]*\b(?:href|src)="([^"]+)"/gi;
  let refMatch;
  while ((refMatch = refRegex.exec(content)) !== null) {
    const refUrl = refMatch[1];
    if (isLocalRef(refUrl)) {
      const targetPath = path.join(ROOT, refUrl.split('#')[0].split('?')[0]);
      if (!fs.existsSync(targetPath)) {
        report(
          'local-asset-exists',
          rel,
          lineOf(content, refMatch.index),
          `Local asset "${refUrl}" does not exist.`,
          'Fix the path or create the referenced asset.'
        );
      }
    }
  }
}

if (!fs.existsSync(path.join(ROOT, '.nojekyll'))) {
  report(
    'nojekyll-exists',
    '.nojekyll',
    1,
    'Missing .nojekyll marker at repo root.',
    'Create an empty .nojekyll file so GitHub Pages skips Jekyll processing.'
  );
}

const files = walk(ROOT);
for (const fullPath of files) {
  const rel = toRel(fullPath);
  const ext = path.extname(fullPath).toLowerCase();

  checkDirectoryBoundaries(rel, ext);

  if (ext === '.html' || ext === '.css' || ext === '.js' || ext === '.mjs') {
    const content = fs.readFileSync(fullPath, 'utf8');
    checkNoComments(rel, content, ext);
    if (rel !== 'scripts/check.mjs') {
      checkDevServerUrls(rel, content);
      if (ext === '.html' || ext === '.css' || ext === '.js') {
        checkPiiLeaks(rel, content);
      }
    }
    if (ext === '.css') {
      checkCssEasing(rel, content);
    }
    if (ext === '.html') {
      checkHtml(rel, content);
    }
  }
}

if (findings.length > 0) {
  console.error(`FAILED: ${findings.length} issue(s) found.\n`);
  for (const f of findings) {
    console.error(`[${f.rule}] ${f.file}:${f.line}`);
    console.error(`  ${f.message}`);
    console.error(`  Fix: ${f.fix}\n`);
  }
  process.exit(1);
}

console.log(`OK: ${files.length} file(s) checked, 0 issues found.`);
