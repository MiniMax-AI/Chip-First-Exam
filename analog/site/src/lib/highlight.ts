import { createHighlighterCore, type HighlighterCore, type LanguageRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/**
 * Minimal TextMate grammar for SPICE netlists (shiki has no built-in one):
 * comments, dot-directives, instance names, and numbers with unit suffixes.
 */
const spiceLang: LanguageRegistration = {
  name: "spice",
  scopeName: "source.spice",
  displayName: "SPICE",
  patterns: [
    { match: "^\\*.*", name: "comment.line.asterisk.spice" },
    { match: ";.*$", name: "comment.line.semicolon.spice" },
    { match: "^\\s*\\.[A-Za-z]+", name: "keyword.control.directive.spice" },
    { match: "'[^']*'|\"[^\"]*\"", name: "string.quoted.spice" },
    { match: "\\{[^}]*\\}", name: "string.interpolated.expression.spice" },
    {
      match: "(?<![\\w.])[-+]?\\d+(\\.\\d+)?([eE][-+]?\\d+)?(meg|MEG|Meg|[tTgGkKmMuUnNpPfF])?[A-Za-z]*",
      name: "constant.numeric.spice",
    },
    { match: "^[A-Za-z]\\w*", name: "entity.name.function.instance.spice" },
    { match: "[=()]", name: "punctuation.separator.spice" },
  ],
  repository: {},
};

let highlighterPromise: Promise<HighlighterCore> | null = null;

/** Lazy singleton so shiki's grammars/themes load only when a file is opened. */
export function getHighlighter(): Promise<HighlighterCore> {
  highlighterPromise ??= createHighlighterCore({
    themes: [import("@shikijs/themes/github-light")],
    langs: [
      import("@shikijs/langs/python"),
      import("@shikijs/langs/shellscript"),
      import("@shikijs/langs/docker"),
      import("@shikijs/langs/toml"),
      import("@shikijs/langs/markdown"),
      spiceLang,
    ],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  return highlighterPromise;
}

export const SHIKI_THEME = "github-light";

export function langForPath(filePath: string): string {
  const name = filePath.split("/").pop() ?? filePath;
  if (/^dockerfile$/i.test(name)) return "docker";
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  switch (ext) {
    case "py":
      return "python";
    case "sh":
    case "bash":
      return "shellscript";
    case "toml":
      return "toml";
    case "md":
      return "markdown";
    case "spi":
    case "sp":
    case "cir":
    case "net":
    case "spice":
      return "spice";
    default:
      return "text";
  }
}
