/**
 * 轻量 Markdown 渲染（对话气泡专用）
 *
 * <p>与管理端 `plus-ui/src/utils/markdown.ts` 保持一致：项目没有引 markdown 库，
 * 而模型输出属于不可信内容。这里先把整段文本做 HTML 转义，再按常见语法生成标签，
 * 配合 v-html 使用时不会引入 XSS。支持：标题、加粗、斜体、删除线、行内代码、代码块、
 * 有序/无序列表、引用、分割线、链接（仅放行 http/https）、简单表格、段内换行。</p>
 *
 * @param source 模型输出的原始文本
 * @returns 可安全用于 v-html 的 HTML 字符串
 */
export const renderMarkdown = (source?: string): string => {
  if (!source) {
    return '';
  }
  const text = escapeHtml(source.replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
  const lines = text.split('\n');
  const html: string[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    // 1、代码块
    const fence = line.match(/^\s*```\s*([\w#+.-]*)\s*$/);
    if (fence) {
      const codeLines: string[] = [];
      index++;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index++;
      }
      // 跳过结束标记
      index++;
      html.push(`<pre class="md-pre"><code>${codeLines.join('\n')}</code></pre>`);
      continue;
    }
    // 2、空行
    if (!line.trim()) {
      index++;
      continue;
    }
    // 3、标题
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level} class="md-heading">${renderInline(heading[2])}</h${level}>`);
      index++;
      continue;
    }
    // 4、分割线
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      html.push('<hr class="md-hr" />');
      index++;
      continue;
    }
    // 5、引用
    if (/^\s*>\s?/.test(line)) {
      const quotes: string[] = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quotes.push(renderInline(lines[index].replace(/^\s*>\s?/, '')));
        index++;
      }
      html.push(`<blockquote class="md-quote">${quotes.join('<br />')}</blockquote>`);
      continue;
    }
    // 6、列表（连续同类项合并成一个 ul/ol）
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (index < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[index])) {
        const isOrderedLine = /^\s*\d+\.\s+/.test(lines[index]);
        // 有序/无序交替时另起一个列表
        if (isOrderedLine !== ordered) {
          break;
        }
        items.push(renderInline(lines[index].replace(/^\s*([-*+]|\d+\.)\s+/, '')));
        index++;
      }
      const tag = ordered ? 'ol' : 'ul';
      html.push(`<${tag} class="md-list">${items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`);
      continue;
    }
    // 7、表格（表头 + 分隔行 + 数据行）
    if (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const header = splitTableRow(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].trim() && lines[index].includes('|')) {
        rows.push(splitTableRow(lines[index]));
        index++;
      }
      html.push(buildTable(header, rows));
      continue;
    }
    // 8、普通段落：连续非块级行合并，段内换行保留
    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines, index)) {
      paragraph.push(renderInline(lines[index]));
      index++;
    }
    html.push(`<p class="md-p">${paragraph.join('<br />')}</p>`);
  }
  return html.join('');
};

/**
 * HTML 转义（先转义再解析，保证 v-html 安全）
 *
 * <p>只转义会开启标签/属性的字符：{@code & < " '}；{@code >} 不转义，
 * 否则引用块（{@code > 文本}）在解析前就变成了 {@code &gt;} 而识别不到。文本里的 {@code >} 本身无 XSS 风险。</p>
 *
 * @param text 原始文本
 * @returns 转义后的文本
 */
const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/**
 * 行内语法渲染（代码 / 加粗 / 斜体 / 删除线 / 链接）
 *
 * @param text 已转义的文本
 * @returns 行内 HTML
 */
const renderInline = (text: string): string => {
  let result = text;
  // 行内代码先用占位符保护，避免代码里的 ** / * 被当成加粗、斜体
  const codes: string[] = [];
  result = result.replace(/`([^`\n]+)`/g, (_match, code: string) => {
    codes.push(code);
    return `\u0000CODE${codes.length - 1}\u0000`;
  });
  result = result.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  result = result.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  result = result.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  result = result.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  result = result.replace(/\u0000CODE(\d+)\u0000/g, (_match, codeIndex: string) => `<code class="md-inline-code">${codes[Number(codeIndex)]}</code>`);
  return result;
};

/**
 * 是否为块级语法起始行（用于结束段落合并）
 *
 * @param lines 全部行
 * @param index 当前行下标
 * @returns 是否块级起始
 */
const isBlockStart = (lines: string[], index: number): boolean => {
  const line = lines[index];
  if (
    /^\s*```/.test(line) ||
    /^#{1,6}\s+/.test(line) ||
    /^\s*>\s?/.test(line) ||
    /^\s*([-*+]|\d+\.)\s+/.test(line) ||
    /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)
  ) {
    return true;
  }
  return line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1]);
};

/**
 * 是否为表格分隔行（| --- | --- |）
 *
 * @param line 行内容
 * @returns 是否分隔行
 */
const isTableSeparator = (line: string): boolean =>
  /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);

/**
 * 拆分表格行
 *
 * @param line 行内容
 * @returns 单元格 HTML 数组
 */
const splitTableRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => renderInline(cell.trim()));

/**
 * 构建表格 HTML
 *
 * @param header 表头单元格
 * @param rows   数据行
 * @returns 表格 HTML
 */
const buildTable = (header: string[], rows: string[][]): string => {
  const head = header.map((cell) => `<th>${cell}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${header.map((_cell, cellIndex) => `<td>${row[cellIndex] ?? ''}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="md-table-wrap"><table class="md-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
};
