import { useEffect, useMemo, useState } from "react";
import { FileIcon, FolderIcon, MaterialIcon } from "react-material-icon-theme";
import type { TaskFileStat } from "../lib/types";
import CodeView from "./CodeView";

interface TreeNode {
  name: string;
  path: string;
  file?: TaskFileStat;
  children?: TreeNode[];
}

function buildTree(files: TaskFileStat[]): TreeNode[] {
  const root: TreeNode[] = [];
  for (const file of files) {
    const segments = file.path.split("/");
    let level = root;
    let prefix = "";
    for (const [i, segment] of segments.entries()) {
      prefix = prefix ? `${prefix}/${segment}` : segment;
      const leaf = i === segments.length - 1;
      let node = level.find((n) => n.name === segment && !!n.children === !leaf);
      if (!node) {
        node = leaf ? { name: segment, path: prefix, file } : { name: segment, path: prefix, children: [] };
        level.push(node);
      }
      if (!leaf) level = node.children!;
    }
  }
  return root;
}

function nodeContains(node: TreeNode, path: string): boolean {
  if (!node.children) return node.path === path;
  return node.children.some((child) => nodeContains(child, path));
}

/**
 * Two-pane file viewer scoped to one artifact section: tree of the section's
 * files on the left (hidden when there is only one file), selected file on
 * the right.
 */
export default function FileExplorer({
  files,
  selectedPath,
  onSelect,
}: {
  files: TaskFileStat[];
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  const list = files ?? [];
  const selectedFile = list.find((f) => f.path === selectedPath) ?? list[0];
  const tree = useMemo(() => buildTree(list), [list]);
  if (!selectedFile) return null;

  return (
    <div className="flex flex-col sm:flex-row">
      {list.length > 1 && (
        <>
          {/* Mobile: horizontal file chips — hierarchy is flattened for thumb reach. */}
          <nav
            aria-label="Task files"
            className="flex gap-1 overflow-x-auto overscroll-x-contain border-b border-line-soft px-2 py-2 font-data text-[12px] [-ms-overflow-style:none] [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden"
          >
            {list.map((file) => {
              const name = file.path.split("/").pop() ?? file.path;
              const active = file.path === selectedFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => onSelect(file.path)}
                  aria-current={active ? "true" : undefined}
                  title={file.path}
                  className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 px-2.5 transition-colors ${
                    active
                      ? "bg-raised text-accent"
                      : "text-muted hover:bg-raised/50 hover:text-ink"
                  }`}
                >
                  <FileTypeIcon kind="file" path={file.path} />
                  <span className="max-w-[10rem] truncate">{name}</span>
                </button>
              );
            })}
          </nav>
          {/* Desktop: folder tree */}
          <nav
            aria-label="Task files"
            className="hidden max-h-48 shrink-0 overflow-y-auto border-b border-line-soft py-1.5 font-data text-[13px] sm:block sm:sticky sm:top-12 sm:max-h-[calc(100svh-3rem)] sm:w-56 sm:self-start sm:border-b-0 sm:border-r"
          >
            <TreeLevel
              nodes={tree}
              depth={0}
              selectedPath={selectedFile.path}
              onSelect={onSelect}
            />
          </nav>
        </>
      )}

      <div className="min-w-0 flex-1">
        <FilePane key={selectedFile.path} file={selectedFile} />
      </div>
    </div>
  );
}

function TreeLevel({
  nodes,
  depth,
  selectedPath,
  onSelect,
}: {
  nodes: TreeNode[];
  depth: number;
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  return (
    <ul>
      {nodes.map((node) =>
        node.children ? (
          <TreeFolder
            key={node.path}
            node={node}
            depth={depth}
            selectedPath={selectedPath}
            onSelect={onSelect}
          />
        ) : (
          <li key={node.path}>
            <button
              type="button"
              onClick={() => onSelect(node.path)}
              aria-current={selectedPath === node.path ? "true" : undefined}
              className={`flex w-full items-center gap-1.5 px-3 py-1 text-left transition-colors ${
                selectedPath === node.path
                  ? "bg-raised text-accent"
                  : "text-muted hover:bg-raised/50 hover:text-ink"
              }`}
              style={{ paddingLeft: `${12 + depth * 12}px` }}
            >
              <FileTypeIcon kind="file" path={node.path} />
              <span className="truncate">{node.name}</span>
            </button>
          </li>
        ),
      )}
    </ul>
  );
}

function TreeFolder({
  node,
  depth,
  selectedPath,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(() => nodeContains(node, selectedPath));

  useEffect(() => {
    if (nodeContains(node, selectedPath)) setOpen(true);
  }, [node, selectedPath]);

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-1.5 px-3 py-0.5 text-left text-[12px] text-faint transition-colors hover:text-muted"
        style={{ paddingLeft: `${12 + depth * 12}px` }}
      >
        <FileTypeIcon kind="folder" name={node.name} open={open} />
        <span className="truncate">{node.name}</span>
      </button>
      {open && node.children && (
        <TreeLevel
          nodes={node.children}
          depth={depth + 1}
          selectedPath={selectedPath}
          onSelect={onSelect}
        />
      )}
    </li>
  );
}

/** Material Icon Theme has no SPICE glyphs; use the closest EDA icon. */
const SPICE_EXTS = new Set(["spi", "sp", "cir", "net", "spice"]);

function FileTypeIcon({
  kind,
  path,
  name,
  open = true,
}: {
  kind: "folder" | "file";
  path?: string;
  name?: string;
  open?: boolean;
}) {
  const iconProps = {
    size: 14,
    light: true,
    color: "currentColor",
    className: "shrink-0 opacity-90",
  } as const;

  if (kind === "folder") {
    return <FolderIcon folderName={name ?? ""} isOpen={open} {...iconProps} />;
  }

  // Matcher is case-sensitive on special filenames (Dockerfile → dockerfile).
  const fileName = (path?.split("/").pop() ?? path ?? "").toLowerCase();
  const ext = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".") + 1) : "";

  if (SPICE_EXTS.has(ext)) {
    return <MaterialIcon name="verilog" {...iconProps} />;
  }

  return (
    <FileIcon
      fileName={fileName}
      fileExtension={ext || undefined}
      {...iconProps}
    />
  );
}

function FilePane({ file }: { file: TaskFileStat }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-soft px-3 py-2 font-data text-[12px] sm:px-4 sm:text-[13px]">
        <span className="flex min-w-0 flex-1 items-baseline gap-3 overflow-hidden">
          <span className="min-w-0 truncate text-ink">{file.path}</span>
          {file.lines > 0 && (
            <span className="hidden shrink-0 text-faint sm:inline">{file.lines} lines</span>
          )}
        </span>
      </div>
      <CodeView path={file.path} content={file.content} />
    </>
  );
}
