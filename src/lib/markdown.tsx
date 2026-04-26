import { use, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { codeToHtml, type BundledLanguage } from "shiki";

const CODE_THEME = "github-dark";
const SUPPORTED_LANGS = new Set<BundledLanguage>([
  "tsx",
  "ts",
  "jsx",
  "js",
  "bash",
  "shell",
  "json",
  "yaml",
  "html",
  "css",
  "scss",
  "sql",
  "rust",
  "go",
  "python",
  "java",
  "kotlin",
  "swift",
  "dart",
  "c",
  "cpp",
  "csharp",
  "php",
  "ruby",
  "diff",
  "markdown",
  "dockerfile",
  "graphql",
]);

const highlightCache = new Map<string, Promise<string>>();

function highlight(code: string, language: string): Promise<string> {
  const lang =
    (SUPPORTED_LANGS.has(language as BundledLanguage)
      ? language
      : "text") as BundledLanguage;
  const key = `${lang}\n${code}`;
  let promise = highlightCache.get(key);
  if (!promise) {
    promise = codeToHtml(code, {
      lang,
      theme: CODE_THEME,
    }).catch(() => escapeHtmlPre(code));
    highlightCache.set(key, promise);
  }
  return promise;
}

function escapeHtmlPre(code: string): string {
  const escaped = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<pre><code>${escaped}</code></pre>`;
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const html = use(highlight(code, language));
  return (
    <div
      className="not-prose my-4 overflow-x-auto rounded-md border border-border text-sm [&>pre]:p-4"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9Ѐ-ӿ]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function headingText(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(headingText).join("");
  if (
    children &&
    typeof children === "object" &&
    "props" in children &&
    children.props &&
    typeof (children.props as { children?: ReactNode }).children !== "undefined"
  ) {
    return headingText((children.props as { children: ReactNode }).children);
  }
  return "";
}

export function MarkdownRenderer({ markdown }: { markdown: string }) {
  return (
    <div className="prose prose-blog max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...rest }) {
            const inline = !(rest as { node?: { tagName?: string } }).node;
            const match = /language-(\w+)/.exec(className ?? "");
            const codeStr = String(children).replace(/\n$/, "");
            if (!inline && match) {
              return <CodeBlock code={codeStr} language={match[1]!} />;
            }
            return (
              <code
                className="rounded bg-muted px-1 py-0.5 font-mono text-[0.92em]"
                {...rest}
              >
                {children}
              </code>
            );
          },
          h1: ({ children, ...rest }) => {
            const id = slugify(headingText(children));
            return (
              <h1 id={id} {...rest}>
                {children}
              </h1>
            );
          },
          h2: ({ children, ...rest }) => {
            const id = slugify(headingText(children));
            return (
              <h2 id={id} {...rest}>
                {children}
              </h2>
            );
          },
          h3: ({ children, ...rest }) => {
            const id = slugify(headingText(children));
            return (
              <h3 id={id} {...rest}>
                {children}
              </h3>
            );
          },
          a: ({ children, href, ...rest }) => {
            const isExternal = href?.startsWith("http");
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                {...rest}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
