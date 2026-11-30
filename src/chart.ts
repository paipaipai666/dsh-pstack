/**
 * Render a `statechart` Mermaid diagram to a standalone SVG.
 *
 * `statechart` already writes the colours into `chart.mmd` as `classDef`/`class` lines, but DSH has
 * no Mermaid renderer. Pele used to fill that gap. This module reads the subset of Mermaid the
 * statechart backend emits and draws it directly, so a chart becomes a picture again without a
 * dependency on a browser or an external binary.
 *
 * The layout is deterministic but approximate: states are placed in layers by longest path from a
 * start marker, groups become bordered boxes, parallel regions sit side by side. The Mermaid text
 * remains the authoritative artefact; this renderer refuses anything it does not understand instead
 * of guessing.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";

import type {
  JsonSchemaNode,
  ToolDefinition,
  ToolRunContext,
  ToolsHost,
  WorkingDirectoryHost,
} from "./host-contract.ts";

export const name = "pstack-chart";
export const inject = ["tools"] as const;
export const TOOL_NAME = "pstack_chart";
const MAX_INPUT_BYTES = 2 * 1024 * 1024;

/** A `classDef` the chart declared, or one of the marks the statechart backend relies on. */
const BUILT_IN_MARKS: Record<string, string> = {
  breaks: "fill:#ffecee,stroke:#e72e3b,stroke-width:2.5px,color:#cd2834",
  mayBreak: "fill:#fff3e6,stroke:#e8730c,stroke-width:2.5px,color:#b85a06",
  bugPath: "fill:#eaf1ff,stroke:#3b6fd4,stroke-width:2.5px,color:#22457f",
  repeats: "fill:#f0ecff,stroke:#6a4fd8,stroke-width:2.5px,color:#3f2f8f",
};

/** Built-in group palette emitted by `statechart` without a `classDef` line. */
const GROUP_COLORS: Readonly<Record<string, string>> = {
  blue: "fill:#c3e0ff,stroke:#7aa7d9,color:#1f2937",
  orange: "fill:#f0d3bf,stroke:#cfa080,color:#1f2937",
  purple: "fill:#e3d5ff,stroke:#b09ae0,color:#1f2937",
  yellow: "fill:#f0dcbf,stroke:#cfb080,color:#1f2937",
  teal: "fill:#bfe3df,stroke:#7ab5ae,color:#1f2937",
  tan: "fill:#e5d9ce,stroke:#b8a696,color:#1f2937",
  pink: "fill:#ffcbe6,stroke:#d99ab8,color:#1f2937",
};

const DEFAULT_STYLE = { fill: "#f7f8fa", stroke: "#9aa4b2", strokeWidth: 1.5, color: "#1f2937" };

export class ChartSyntaxError extends Error {
  readonly line: number;

  constructor(line: number, message: string) {
    super(`chart.mmd:${line}: ${message}`);
    this.name = "ChartSyntaxError";
    this.line = line;
  }
}

/** The Mermaid flowchart node form a Lean chart drew, so the SVG keeps its outline. */
export type ChartShape = "box" | "round" | "hexagon" | "circle" | "stub";

export interface ChartLeaf {
  readonly kind: "leaf";
  readonly id: string;
  readonly label: string;
  readonly parent: string;
  /** Set when the node was declared with `[]`, `()`, `{{}}`, `(())`, or `([])`. */
  readonly shape?: ChartShape;
  /** Last `class` name applied to this state, when one applies. */
  readonly mark?: string;
  /** Every `class` name applied to this state, in declaration order. */
  readonly marks?: readonly string[];
}

export interface ChartGroup {
  readonly kind: "group";
  readonly id: string;
  readonly label: string;
  readonly parent: string;
  readonly regions: number;
}

export type ChartItem = ChartLeaf | ChartGroup;

/** `thick` is `==>` and `dotted` is `-.->`; a plain `-->` is neither. */
export interface ChartEdge {
  readonly from: string;
  readonly to: string;
  readonly label: string;
  /** The scope (parent group id, `""` for the root) the line appeared in. */
  readonly scope: string;
  readonly thick?: boolean;
  readonly dotted?: boolean;
}

export interface ParsedChart {
  readonly items: ReadonlyMap<string, ChartItem>;
  readonly roots: readonly string[];
  readonly children: ReadonlyMap<string, readonly string[]>;
  readonly edges: readonly ChartEdge[];
  readonly classDefs: ReadonlyMap<string, string>;
  readonly direction: "TB" | "LR";
  readonly title?: string;
  readonly subtitle?: string;
}

const ENTITY = /#(\d+);/g;
const TITLE_ESCAPE = /ﬂ°°(\d+)¶ß/gu;
const decodeEntities = (text: string) =>
  text.replace(ENTITY, (_match, code: string) => String.fromCodePoint(Number.parseInt(code, 10)));
const decodeTitle = (text: string) =>
  decodeEntities(
    text.replace(TITLE_ESCAPE, (_match, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10)),
    ),
  );

const splitStyle = (style: string) => {
  const out: Record<string, string> = {};
  for (const part of style.split(",")) {
    const index = part.indexOf(":");
    if (index === -1) continue;
    out[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return out;
};

const styleOf = (
  marks: readonly string[] | string | undefined,
  classDefs: ReadonlyMap<string, string>,
) => {
  const list = marks === undefined ? [] : typeof marks === "string" ? [marks] : marks;
  let result: {
    fill: string;
    stroke: string;
    strokeWidth: number;
    color: string;
    strokeDasharray?: string;
  } = { ...DEFAULT_STYLE };
  let hasFill = false;

  for (const cls of list) {
    const def = classDefs.get(cls);
    const groupColor = GROUP_COLORS[cls];
    if (def !== undefined || groupColor !== undefined || cls === "breaks" || cls === "mayBreak") {
      const raw = def ?? BUILT_IN_MARKS[cls] ?? groupColor;
      if (raw === undefined) continue;
      const parts = splitStyle(raw);
      result = {
        ...result,
        fill: parts.fill ?? result.fill,
        stroke: parts.stroke ?? result.stroke,
        strokeWidth: Number.parseFloat(parts["stroke-width"] ?? "") || result.strokeWidth,
        color: parts.color ?? result.color,
      };
      hasFill = true;
      continue;
    }
    if (cls === "bugPath") {
      result = {
        ...result,
        stroke: "#3b6fd4",
        strokeWidth: 2.5,
        ...(hasFill ? {} : { fill: "#eaf1ff", color: "#22457f" }),
      };
      continue;
    }
    if (cls === "repeats") {
      result = {
        ...result,
        stroke: "#6a4fd8",
        strokeWidth: 2.5,
        strokeDasharray: "6 3",
        ...(hasFill ? {} : { fill: "#f0ecff", color: "#3f2f8f" }),
      };
    }
  }
  return result;
};

const STATE_LABEL = /^state\s+"((?:[^"\\]|\\.)*)"\s+as\s+([\p{L}\p{N}_.-]+)(\s*\{)?$/u;
const STATE_PLAIN = /^state\s+([\p{L}\p{N}_.-]+)(\s*\{)?$/u;
const TRANSITION = /^(\[\*\]|[\p{L}\p{N}_.-]+)\s*-->\s*(\[\*\]|[\p{L}\p{N}_.-]+)(?:\s*:\s*(.*))?$/u;
const DESCRIPTION = /^([\p{L}\p{N}_.-]+)\s*:\s*(.*)$/u;
const CLASS_DEF = /^classDef\s+([\p{L}\p{N}_.-]+)\s+(.+)$/u;
const CLASS_APPLY = /^class\s+([\p{L}\p{N}_.,-]+)\s+([\p{L}\p{N}_.-]+)$/u;
const DIRECTION = /^direction\s+(TB|LR|RL|BT)$/u;
const FLOWCHART_HEADER = /^flowchart\s+(TD|TB|LR|RL|BT)$/u;
const FLOW_SUBGRAPH =
  /^subgraph\s+([\p{L}\p{N}_.-]+)(?:\s*\["((?:[^"\\]|\\.)*)"\]|\s*\[([^\]]*)\]|\s+"((?:[^"\\]|\\.)*)"|\s+(.+))?$/u;
/**
 * The Mermaid flowchart node forms, in `flowchart` order. Each row is the opening and
 * closing delimiter and the shape it draws. Longer delimiters come first so `{{` is not
 * read as `{` inside a `[]` label.
 */
const FLOW_SHAPES: readonly {
  readonly open: string;
  readonly close: string;
  readonly shape: ChartShape;
}[] = [
  { open: "{{", close: "}}", shape: "hexagon" },
  { open: "((", close: "))", shape: "circle" },
  { open: "([", close: "])", shape: "stub" },
  { open: "[", close: "]", shape: "box" },
  { open: "(", close: ")", shape: "round" },
];

const FLOW_ID = /^[\p{L}\p{N}_.-]+/u;
const FLOW_CLASS = /^:([\p{L}\p{N}_.-]+)/u;
/** A `|label|` after an arrow. `"?` keeps quotes, when present, out of the label. */
const FLOW_ARROW_LABEL = /^\|"?([^|]*?)"?\|/u;
/** The dash arrow that carries its label inline: `-- "text" -->`, `== "text" ==>`, `-. "text" .->`. */
const FLOW_DASH_ARROW = /^(?:--\s+(.+?)\s+-->|==\s+(.+?)\s+==>|-\.\s+(.+?)\s+\.->)/u;
const FLOW_TRAILING_LABEL = /^:\s*(.*)$/u;

/** `==>` draws a thick arrow and `-.->` a dotted one; `-->` is plain. */
const arrowStyle = (arrowText: string) =>
  arrowText === "==>" ? "thick" : arrowText === "-.->" ? "dotted" : undefined;
const weightOf = (style: string | undefined) => ({
  ...(style === "thick" ? { thick: true } : {}),
  ...(style === "dotted" ? { dotted: true } : {}),
});

type FlowNodeToken = {
  readonly id: string;
  readonly label: string | undefined;
  readonly shape: ChartShape | undefined;
  readonly mark: string | undefined;
  readonly rest: string;
};

/**
 * Read one flowchart node from the head of `text`. A label is quoted or bare; `class`
 * names the node's `class` in the same line, as `n1{{label}}:::target` does.
 */
function readFlowNode(text: string): FlowNodeToken | undefined {
  const id = FLOW_ID.exec(text)?.[0];
  if (id === undefined) return undefined;
  let rest = text.slice(id.length).trimStart();
  let label: string | undefined;
  let shape: ChartShape | undefined;
  for (const { open, close, shape: name } of FLOW_SHAPES) {
    if (!rest.startsWith(open)) continue;
    const inner = rest.slice(open.length);
    if (inner.startsWith('"')) {
      const endQuote = inner.indexOf('"', 1);
      if (endQuote !== -1 && inner.startsWith(close, endQuote + 1)) {
        label = inner.slice(1, endQuote);
        shape = name;
        rest = inner.slice(endQuote + 1 + close.length).trimStart();
        break;
      }
    } else {
      const endBare = inner.indexOf(close);
      if (endBare !== -1) {
        label = inner.slice(0, endBare);
        shape = name;
        rest = inner.slice(endBare + close.length).trimStart();
        break;
      }
    }
  }
  const mark = FLOW_CLASS.exec(rest)?.[1];
  return {
    id,
    label,
    shape,
    mark,
    rest: mark === undefined ? rest : rest.slice(mark.length + 1).trimStart(),
  };
}

/** Parse a Mermaid statechart or flowchart into our internal graph model. */
export function parseChart(source: string): ParsedChart {
  const items = new Map<string, ChartItem>();
  const children = new Map<string, string[]>();
  const roots: string[] = [];
  const edges: ChartEdge[] = [];
  const classDefs = new Map<string, string>();
  const marks = new Map<string, string[]>();
  const stack: string[] = [""];
  const regions = new Map<string, number>();
  let direction: "TB" | "LR" = "TB";
  let mode: "state" | "flowchart" = "state";
  let seenHeader = false;
  let scopeSeq = 0;

  const addChild = (parent: string, id: string) => {
    const list = children.get(parent);
    if (list === undefined) children.set(parent, [id]);
    else list.push(id);
    if (parent === "") roots.push(id);
  };

  const addMark = (id: string, cls: string) => {
    const existing = marks.get(id);
    if (existing === undefined) marks.set(id, [cls]);
    else existing.push(cls);
  };

  const upsertFlowNode = (node: FlowNodeToken, scope: string): string => {
    const existing = items.get(node.id);
    const shape = node.shape === undefined ? {} : { shape: node.shape };
    if (existing === undefined) {
      items.set(node.id, {
        kind: "leaf",
        id: node.id,
        label: node.label === undefined ? node.id : decodeEntities(node.label),
        parent: scope,
        ...shape,
      });
      addChild(scope, node.id);
    } else if ((node.label !== undefined || node.shape !== undefined) && existing.kind === "leaf") {
      items.set(node.id, {
        ...existing,
        ...(node.label === undefined ? {} : { label: decodeEntities(node.label) }),
        ...shape,
      });
    }
    if (node.mark !== undefined) addMark(node.id, node.mark);
    return node.id;
  };

  const ensureMarker = (kind: "start" | "end", scope: string) => {
    const id = `__${kind}_${scope === "" ? "root" : scope}_${scopeSeq++}`;
    const label = kind === "start" ? "●" : "◉";
    items.set(id, { kind: "leaf", id, label, parent: scope });
    addChild(scope, id);
    return id;
  };

  const lines = source.split(/\r?\n/);
  // statechart writes a YAML front matter block with the title the view returned.
  let first = 0;
  let title: string | undefined;
  let subtitle: string | undefined;
  const opening = lines.findIndex((line) => line.trim() !== "");
  if (opening !== -1 && lines[opening]?.trim() === "---") {
    let closing = -1;
    for (let index = opening + 1; index < lines.length; index++) {
      if (lines[index]?.trim() === "---") {
        closing = index;
        break;
      }
    }
    if (closing === -1)
      throw new ChartSyntaxError(opening + 1, "front matter has no closing `---`");
    for (let index = opening + 1; index < closing; index++) {
      const entry = lines[index]?.trim() ?? "";
      const titleValue = /^title:\s*(.*)$/.exec(entry)?.[1]?.trim();
      if (titleValue !== undefined && titleValue !== "") {
        title = decodeTitle(titleValue.replace(/^"(.*)"$/s, "$1"));
      }
      const subtitleValue = /^subtitle:\s*(.*)$/.exec(entry)?.[1]?.trim();
      if (subtitleValue !== undefined && subtitleValue !== "") {
        subtitle = decodeTitle(subtitleValue.replace(/^"(.*)"$/s, "$1"));
      }
    }
    first = closing + 1;
  }
  for (let index = first; index < lines.length; index++) {
    const raw = lines[index] ?? "";
    const line = index + 1;
    const text = raw.trim();
    if (!text || text.startsWith("%%")) continue;
    if (!seenHeader) {
      if (text === "stateDiagram-v2" || text === "stateDiagram") {
        mode = "state";
        seenHeader = true;
        continue;
      }
      const flowHeader = FLOWCHART_HEADER.exec(text);
      if (flowHeader) {
        mode = "flowchart";
        seenHeader = true;
        direction = flowHeader[1] === "LR" || flowHeader[1] === "RL" ? "LR" : "TB";
        continue;
      }
      throw new ChartSyntaxError(
        line,
        "expected `stateDiagram-v2` (or `flowchart TD|LR`) on the first line",
      );
    }
    const scope = stack[stack.length - 1] ?? "";
    const directionMatch = DIRECTION.exec(text);
    if (directionMatch) {
      const value = directionMatch[1];
      direction = value === "LR" || value === "RL" ? "LR" : "TB";
      continue;
    }
    const classDef = CLASS_DEF.exec(text);
    if (classDef) {
      classDefs.set(classDef[1]!, classDef[2]!);
      continue;
    }
    const classApply = CLASS_APPLY.exec(text);
    if (classApply) {
      for (const id of classApply[1]!.split(",")) {
        addMark(id.trim(), classApply[2]!);
      }
      continue;
    }

    if (mode === "flowchart") {
      if (text === "end") {
        if (stack.length === 1) throw new ChartSyntaxError(line, "unmatched `end`");
        stack.pop();
        continue;
      }
      const subgraph = FLOW_SUBGRAPH.exec(text);
      if (subgraph) {
        const id = subgraph[1]!;
        if (items.has(id)) throw new ChartSyntaxError(line, `subgraph \`${id}\` is declared twice`);
        const rawLabel = subgraph[2] ?? subgraph[3] ?? subgraph[4] ?? subgraph[5];
        const label = decodeEntities(rawLabel !== undefined ? rawLabel.trim() : id);
        items.set(id, { kind: "group", id, label, parent: scope, regions: 1 });
        addChild(scope, id);
        stack.push(id);
        continue;
      }
      const head = readFlowNode(text);
      if (head !== undefined) {
        const dashArrow = FLOW_DASH_ARROW.exec(head.rest);
        const arrowText = dashArrow === null ? /^(-->|==>|-\.->)/u.exec(head.rest)?.[1] : undefined;
        if (dashArrow !== null) {
          const target = readFlowNode(head.rest.slice(dashArrow[0].length).trimStart());
          if (target === undefined || target.rest !== "") {
            throw new ChartSyntaxError(line, `unsupported line \`${text}\``);
          }
          const styled = dashArrow[1] ?? dashArrow[2] ?? dashArrow[3] ?? "";
          const from = upsertFlowNode(head, scope);
          const to = upsertFlowNode(target, scope);
          edges.push({
            from,
            to,
            label: decodeEntities(styled.replace(/^"(.*)"$/s, "$1")),
            scope,
            ...weightOf(
              dashArrow[1] !== undefined
                ? undefined
                : arrowStyle(dashArrow[2] !== undefined ? "==>" : "-.->"),
            ),
          });
          continue;
        }
        if (arrowText === undefined) {
          if (head.rest !== "") throw new ChartSyntaxError(line, `unsupported line \`${text}\``);
          upsertFlowNode(head, scope);
          continue;
        }
        const afterArrow = head.rest.slice(arrowText.length).trimStart();
        const barLabel = FLOW_ARROW_LABEL.exec(afterArrow);
        const tail = barLabel === null ? afterArrow : afterArrow.slice(barLabel[0].length);
        const target = readFlowNode(tail.trimStart());
        if (target === undefined) throw new ChartSyntaxError(line, `unsupported line \`${text}\``);
        const styled = FLOW_TRAILING_LABEL.exec(target.rest)?.[1];
        if (target.rest !== "" && styled === undefined) {
          throw new ChartSyntaxError(line, `unsupported line \`${text}\``);
        }
        const from = upsertFlowNode(head, scope);
        const to = upsertFlowNode(target, scope);
        const label = barLabel?.[1] ?? styled ?? "";
        edges.push({
          from,
          to,
          label: decodeEntities(label.trim().replace(/^"(.*)"$/s, "$1")),
          scope,
          ...weightOf(arrowStyle(arrowText)),
        });
        continue;
      }
      throw new ChartSyntaxError(line, `unsupported line \`${text}\``);
    }

    if (text === "}") {
      if (stack.length === 1) throw new ChartSyntaxError(line, "unmatched `}`");
      stack.pop();
      continue;
    }
    if (text === "--") {
      regions.set(scope, (regions.get(scope) ?? 1) + 1);
      continue;
    }
    const labelled = STATE_LABEL.exec(text);
    if (labelled) {
      const id = labelled[2]!;
      if (items.has(id)) throw new ChartSyntaxError(line, `state \`${id}\` is declared twice`);
      const group = labelled[3] !== undefined;
      items.set(
        id,
        group
          ? { kind: "group", id, label: decodeEntities(labelled[1]!), parent: scope, regions: 1 }
          : { kind: "leaf", id, label: decodeEntities(labelled[1]!), parent: scope },
      );
      addChild(scope, id);
      if (group) {
        stack.push(id);
        regions.set(id, 1);
      }
      continue;
    }
    const plain = STATE_PLAIN.exec(text);
    if (plain) {
      const id = plain[1]!;
      const group = plain[2] !== undefined;
      if (!items.has(id)) {
        items.set(
          id,
          group
            ? { kind: "group", id, label: id, parent: scope, regions: 1 }
            : { kind: "leaf", id, label: id, parent: scope },
        );
        addChild(scope, id);
      }
      if (group) {
        stack.push(id);
        regions.set(id, 1);
      }
      continue;
    }
    const transition = TRANSITION.exec(text);
    if (transition) {
      const rawFrom = transition[1]!;
      const rawTo = transition[2]!;
      const label = decodeEntities(transition[3]?.trim() ?? "");
      const from = rawFrom === "[*]" ? ensureMarker("start", scope) : rawFrom;
      const to = rawTo === "[*]" ? ensureMarker("end", scope) : rawTo;
      edges.push({ from, to, label, scope });
      continue;
    }
    const description = DESCRIPTION.exec(text);
    if (description) {
      const id = description[1]!;
      const label = decodeEntities(description[2]!);
      const existing = items.get(id);
      if (existing?.kind === "leaf") items.set(id, { ...existing, label });
      else if (existing === undefined) {
        items.set(id, { kind: "leaf", id, label, parent: scope });
        addChild(scope, id);
      } else throw new ChartSyntaxError(line, `\`${id}\` is a group and cannot take a label`);
      continue;
    }
    throw new ChartSyntaxError(line, `unsupported line \`${text}\``);
  }
  if (!seenHeader) {
    throw new ChartSyntaxError(
      1,
      "expected `stateDiagram-v2` (or `flowchart TD|LR`) on the first line",
    );
  }
  if (stack.length !== 1) {
    throw new ChartSyntaxError(
      lines.length,
      mode === "flowchart" ? "unclosed `subgraph` block" : "unclosed `state` block",
    );
  }

  // A class line may name a state declared later, so apply the marks once everything is read.
  const withMarks = new Map<string, ChartItem>();
  for (const [id, item] of items) {
    const list = marks.get(id);
    withMarks.set(
      id,
      item.kind === "leaf" && list !== undefined && list.length > 0
        ? { ...item, mark: list[list.length - 1], marks: list }
        : item,
    );
  }
  for (const [id, item] of withMarks) {
    if (item.kind === "group" && regions.size > 0) {
      const count = regions.get(id) ?? 1;
      if (count > 1) withMarks.set(id, { ...item, regions: count });
    }
  }
  for (const edge of edges) {
    for (const endpoint of [edge.from, edge.to]) {
      if (!withMarks.has(endpoint)) throw new ChartSyntaxError(1, `unknown state \`${endpoint}\``);
    }
  }
  return {
    items: withMarks,
    roots,
    children,
    edges,
    classDefs,
    direction,
    ...(title === undefined ? {} : { title }),
    ...(subtitle === undefined ? {} : { subtitle }),
  };
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface ScopeLayout {
  readonly width: number;
  readonly height: number;
  readonly boxes: ReadonlyMap<string, Box>;
}

const PAD = 16;
const GAP_X = 56;
const GAP_Y = 64;
const TITLE_HEIGHT = 28;
const GROUP_TITLE = 22;

const charWidth = (text: string) => {
  let width = 0;
  for (const char of text) width += /[\u3000-\u9fff\uff00-\uffef]/u.test(char) ? 12 : 6.6;
  return width;
};

const wrap = (label: string, limit: number) => {
  const words = label.split(/\s+/u).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (charWidth(next) > limit && current) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  return lines.length === 0 ? [""] : lines;
};

const leafSize = (label: string) => {
  const lines = wrap(label, 176);
  const width = Math.max(96, Math.max(...lines.map(charWidth)) + 28);
  return { width: Math.ceil(width), height: lines.length * 16 + 20, lines };
};

const childrenOf = (chart: ParsedChart, scope: string) => chart.children.get(scope) ?? [];

/** The item of `scope` that holds `node`, or `node` itself when it lives directly here. */
const itemOf = (chart: ParsedChart, scope: string, node: string): string => {
  let current = node;
  for (;;) {
    const item = chart.items.get(current);
    if (item === undefined) return node;
    if (item.parent === scope) return current;
    if (item.parent === "") return current;
    current = item.parent;
  }
};

const layoutScope = (chart: ParsedChart, scope: string): ScopeLayout => {
  const itemIds = childrenOf(chart, scope);
  const boxes = new Map<string, Box>();
  const sizes = new Map<string, { width: number; height: number; lines: string[] }>();
  const inner = new Map<string, ScopeLayout>();
  const regionCount =
    chart.items.get(scope)?.kind === "group" ? (chart.items.get(scope) as ChartGroup).regions : 1;

  for (const id of itemIds) {
    const item = chart.items.get(id);
    if (item === undefined) continue;
    if (item.kind === "leaf") {
      sizes.set(id, leafSize(item.label));
      continue;
    }
    const nested = layoutScope(chart, id);
    inner.set(id, nested);
    sizes.set(id, {
      width: Math.max(160, nested.width + PAD * 2),
      height: nested.height + GROUP_TITLE + PAD,
      lines: [item.label],
    });
  }

  // Longest-path layering on the item graph. Cycles get a fixed point instead of an infinite loop.
  const adjacency = new Map<string, Set<string>>();
  for (const id of itemIds) adjacency.set(id, new Set());
  for (const edge of chart.edges) {
    const from = itemOf(chart, scope, edge.from);
    const to = itemOf(chart, scope, edge.to);
    if (from === to) continue;
    adjacency.get(from)?.add(to);
  }
  const depth = new Map<string, number>();
  const isStart = (id: string) =>
    chart.items.get(id)?.kind === "leaf" && (chart.items.get(id) as ChartLeaf).label === "●";
  for (const id of itemIds) depth.set(id, isStart(id) ? 0 : 0);
  for (let pass = 0; pass < itemIds.length + 1; pass++) {
    let changed = false;
    for (const [from, targets] of adjacency) {
      const base = depth.get(from) ?? 0;
      for (const to of targets) {
        const next = base + 1;
        if ((depth.get(to) ?? 0) < next && next <= itemIds.length) {
          depth.set(to, next);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Column per depth, in declaration order inside a column.
  const columns = new Map<number, string[]>();
  for (const id of itemIds) {
    const key = depth.get(id) ?? 0;
    const list = columns.get(key);
    if (list === undefined) columns.set(key, [id]);
    else list.push(id);
  }
  const ordered = [...columns.keys()].sort((a, b) => a - b);
  const columnWidths = ordered.map((key) =>
    Math.max(...(columns.get(key) ?? []).map((id) => sizes.get(id)?.width ?? 0)),
  );
  const totalWidth =
    columnWidths.reduce((sum, width) => sum + width, 0) +
    GAP_X * Math.max(0, columnWidths.length - 1);
  const tallest = Math.max(
    0,
    ...ordered.map(
      (key) =>
        (columns.get(key) ?? []).reduce((sum, id) => sum + (sizes.get(id)?.height ?? 0), 0) +
        GAP_Y * Math.max(0, (columns.get(key)?.length ?? 1) - 1),
    ),
  );

  const horizontal = chart.direction === "LR" || regionCount > 1;
  if (horizontal) {
    let x = 0;
    for (const [column, key] of ordered.entries()) {
      const ids = columns.get(key) ?? [];
      let y = 0;
      for (const id of ids) {
        const size = sizes.get(id)!;
        boxes.set(id, { x, y, ...size });
        y += size.height + GAP_Y;
      }
      x += columnWidths[column]! + GAP_X;
    }
  } else {
    let y = 0;
    for (const key of ordered) {
      const ids = columns.get(key) ?? [];
      let x = 0;
      for (const id of ids) {
        const size = sizes.get(id)!;
        boxes.set(id, { x, y, ...size });
        x += size.width + GAP_X;
      }
      y += Math.max(...ids.map((id) => sizes.get(id)?.height ?? 0)) + GAP_Y;
    }
  }

  const width = Math.max(
    totalWidth,
    ...ordered.map((key) => {
      const ids = columns.get(key) ?? [];
      return (
        ids.reduce((sum, id) => sum + (sizes.get(id)?.width ?? 0), 0) +
        GAP_X * Math.max(0, ids.length - 1)
      );
    }),
    120,
  );
  const height = Math.max(
    tallest,
    ...ordered.map((key) => {
      const ids = columns.get(key) ?? [];
      return (
        ids.reduce((sum, id) => sum + (sizes.get(id)?.height ?? 0), 0) +
        GAP_Y * Math.max(0, ids.length - 1)
      );
    }),
    60,
  );

  // Keep nested boxes for the renderer without re-laying them out.
  const merged = new Map(boxes);
  for (const [id, nested] of inner) {
    merged.set(`inner:${id}`, { x: 0, y: 0, width: nested.width, height: nested.height });
  }
  return { width, height, boxes: merged };
};

const escapeXml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const edgePath = (from: Box, to: Box, direction: "TB" | "LR", selfLoop = false) => {
  if (selfLoop) {
    const sx = from.x + from.width - 14;
    const sy = from.y;
    const ex = from.x + from.width;
    const ey = from.y + 14;
    return {
      d: `M ${sx} ${sy} C ${sx} ${sy - 22}, ${ex + 24} ${sy - 22}, ${ex} ${ey}`,
      mid: { x: ex + 14, y: sy - 12 },
    };
  }
  const start =
    direction === "LR"
      ? { x: from.x + from.width, y: from.y + from.height / 2 }
      : { x: from.x + from.width / 2, y: from.y + from.height };
  const end =
    direction === "LR" ? { x: to.x, y: to.y + to.height / 2 } : { x: to.x + to.width / 2, y: to.y };
  if (direction === "LR") {
    const dx = Math.max(18, (end.x - start.x) / 2);
    return {
      d: `M ${start.x} ${start.y} C ${start.x + dx} ${start.y}, ${end.x - dx} ${end.y}, ${end.x} ${end.y}`,
      mid: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
    };
  }
  const dy = Math.max(18, (end.y - start.y) / 2);
  return {
    d: `M ${start.x} ${start.y} C ${start.x} ${start.y + dy}, ${end.x} ${end.y - dy}, ${end.x} ${end.y}`,
    mid: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
  };
};

/** The outline a flowchart node declared: `[]` a box, `()` a rounded box, `(())` a circle. */
const nodeOutline = (
  shape: ChartShape | undefined,
  box: Box,
  style: { fill: string; stroke: string; strokeWidth: number },
  dash: string,
): string => {
  const paint = `fill="${style.fill}" stroke="${style.stroke}" stroke-width="${style.strokeWidth}"${dash}`;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  switch (shape) {
    case "hexagon": {
      const inset = Math.min(18, box.width / 4);
      return `<polygon points="${box.x + inset},${box.y} ${box.x + box.width - inset},${box.y} ${box.x + box.width},${cy} ${box.x + box.width - inset},${box.y + box.height} ${box.x + inset},${box.y + box.height} ${box.x},${cy}" ${paint}/>`;
    }
    case "circle":
      return `<ellipse cx="${cx}" cy="${cy}" rx="${box.width / 2}" ry="${box.height / 2}" ${paint}/>`;
    case "stub": {
      const round = Math.min(10, box.height / 2);
      return `<path d="M ${box.x} ${box.y} H ${box.x + box.width} V ${box.y + box.height - round} Q ${box.x + box.width} ${box.y + box.height} ${box.x + box.width - round} ${box.y + box.height} H ${box.x} Z" ${paint}/>`;
    }
    case "round":
      return `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="${box.height / 2}" ${paint}/>`;
    default:
      return `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="8" ${paint}/>`;
  }
};

const SUBTITLE_STRIP_HEIGHT = 44;

/** Draw a parsed chart. Coordinates are local to each scope and translated on the way out. */
export function renderChartSvg(
  chart: ParsedChart,
  options: { readonly subtitle?: string } = {},
): string {
  const parts: string[] = [];
  const root = layoutScope(chart, "");

  const drawScope = (scope: string, layout: ScopeLayout, dx: number, dy: number): void => {
    const direction = chart.direction;
    for (const id of childrenOf(chart, scope)) {
      const box = layout.boxes.get(id);
      const item = chart.items.get(id);
      if (box === undefined || item === undefined) continue;
      if (item.kind === "group") {
        const nested = layout.boxes.get(`inner:${id}`);
        parts.push(
          `<g transform="translate(${dx + box.x} ${dy + box.y})">`,
          `<rect width="${box.width}" height="${box.height}" rx="12" fill="#fcfcfd" stroke="#c3c9d2" stroke-width="1.5" stroke-dasharray="6 4"/>`,
          `<text x="14" y="17" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="600" fill="#4b5563">${escapeXml(item.label)}</text>`,
        );
        const innerLayout = layoutScope(chart, id);
        drawScope(id, innerLayout, PAD, GROUP_TITLE);
        parts.push("</g>");
        void nested;
        continue;
      }
      const style = styleOf(item.marks ?? item.mark, chart.classDefs);
      const lines = wrap(item.label, 176);
      const isMarker = item.label === "●" || item.label === "◉";
      if (isMarker) {
        parts.push(
          `<circle cx="${dx + box.x + box.width / 2}" cy="${dy + box.y + box.height / 2}" r="9" fill="${item.label === "●" ? "#1f2937" : "#ffffff"}" stroke="#1f2937" stroke-width="2"/>`,
        );
        continue;
      }
      const dash =
        style.strokeDasharray === undefined ? "" : ` stroke-dasharray="${style.strokeDasharray}"`;
      parts.push(
        nodeOutline(item.shape, { ...box, x: dx + box.x, y: dy + box.y }, style, dash),
        `<text x="${dx + box.x + box.width / 2}" y="${dy + box.y + 20}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, monospace" font-size="12" fill="${style.color}">`,
        ...lines.map(
          (line, index) =>
            `<tspan x="${dx + box.x + box.width / 2}" dy="${index === 0 ? 0 : 15}">${escapeXml(line)}</tspan>`,
        ),
        "</text>",
      );
    }
    // Edges whose nearest common scope is this one.
    for (const edge of chart.edges) {
      if (edge.scope !== scope) continue;
      const fromId = itemOf(chart, scope, edge.from);
      const toId = itemOf(chart, scope, edge.to);
      const from = layout.boxes.get(fromId);
      const to = layout.boxes.get(toId);
      if (from === undefined || to === undefined) continue;
      const selfLoop = fromId === toId;
      const path = edgePath(
        { x: dx + from.x, y: dy + from.y, width: from.width, height: from.height },
        { x: dx + to.x, y: dy + to.y, width: to.width, height: to.height },
        direction,
        selfLoop,
      );
      parts.push(
        `<path d="${path.d}" fill="none" stroke="#6b7280" stroke-width="${edge.thick ? 2.5 : 1.5}"${edge.dotted ? ' stroke-dasharray="5 3"' : ""} marker-end="url(#arrow)"/>`,
      );
      if (edge.label) {
        const width = charWidth(edge.label) + 12;
        parts.push(
          `<g><rect x="${path.mid.x - width / 2}" y="${path.mid.y - 9}" width="${width}" height="18" rx="4" fill="#ffffff" fill-opacity="0.92"/><text x="${path.mid.x}" y="${path.mid.y + 4}" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" fill="#374151">${escapeXml(edge.label)}</text></g>`,
        );
      }
    }
  };

  const hasSelfLoop = chart.edges.some(
    (edge) => itemOf(chart, edge.scope, edge.from) === itemOf(chart, edge.scope, edge.to),
  );
  const loopPad = hasSelfLoop ? 28 : 0;
  const subtitleText = (options.subtitle ?? chart.subtitle)?.trim();
  const hasSubtitle = subtitleText !== undefined && subtitleText !== "";
  const titleHeight = chart.title === undefined ? 0 : TITLE_HEIGHT;
  const chartHeight = root.height + PAD * 2 + titleHeight + loopPad;
  const subtitleWidth = hasSubtitle ? charWidth(subtitleText) + PAD * 2 : 0;
  const width = Math.max(root.width + PAD * 2 + loopPad, subtitleWidth);
  const height = chartHeight + (hasSubtitle ? SUBTITLE_STRIP_HEIGHT : 0);
  drawScope("", root, PAD, PAD + titleHeight + loopPad);
  const subtitleParts = hasSubtitle
    ? [
        `<line x1="0" y1="${chartHeight}" x2="${Math.ceil(width)}" y2="${chartHeight}" stroke="#e5e7eb" stroke-width="1"/>`,
        `<rect class="pstack-chart-subtitle-bg" x="0" y="${chartHeight + 1}" width="${Math.ceil(width)}" height="${SUBTITLE_STRIP_HEIGHT - 1}" fill="#f9fafb"/>`,
        `<text class="pstack-chart-subtitle" x="${Math.ceil(width) / 2}" y="${chartHeight + 27}" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" fill="#111827">${escapeXml(subtitleText)}</text>`,
      ]
    : [];
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(width)}" height="${Math.ceil(height)}" viewBox="0 0 ${Math.ceil(width)} ${Math.ceil(height)}" role="img" aria-label="statechart">`,
    '<defs><style>@media (prefers-color-scheme: dark) { .pstack-chart-bg { fill: #18181b; } .pstack-chart-title { fill: #f4f4f5; } .pstack-chart-subtitle-bg { fill: #27272a; } .pstack-chart-subtitle { fill: #f4f4f5; } }</style><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#6b7280"/></marker></defs>',
    `<rect class="pstack-chart-bg" width="100%" height="100%" fill="#ffffff"/>`,
    ...(chart.title === undefined
      ? []
      : [
          `<text class="pstack-chart-title" x="${PAD}" y="${PAD + 4}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16" font-weight="600" fill="#111827">${escapeXml(chart.title)}</text>`,
        ]),
    ...parts,
    ...subtitleParts,
    "</svg>",
    "",
  ].join("\n");
}

export interface ChartHost {
  readonly workingDirectory?: WorkingDirectoryHost;
  readonly readFile?: (path: string) => string;
  readonly writeFile?: (path: string, content: string) => void;
  readonly resolveWorkspace?: (exec: ToolRunContext) => Promise<string | undefined>;
}

const OUTPUT_SCHEMA: JsonSchemaNode = {
  type: "object",
  additionalProperties: false,
  properties: {
    input: { type: "string" },
    output: { type: "string" },
    bytes: { type: "number" },
    states: { type: "number" },
    groups: { type: "number" },
    edges: { type: "number" },
    marks: {
      type: "object",
      additionalProperties: false,
      properties: {
        breaks: { type: "number" },
        mayBreak: { type: "number" },
        bugPath: { type: "number" },
        repeats: { type: "number" },
      },
      required: ["breaks", "mayBreak", "bugPath", "repeats"],
    },
  },
  required: ["input", "output", "bytes", "states", "groups", "edges", "marks"],
};

export interface ChartOutcome {
  readonly input: string;
  readonly output: string;
  readonly bytes: number;
  readonly states: number;
  readonly groups: number;
  readonly edges: number;
  readonly marks: { breaks: number; mayBreak: number; bugPath: number; repeats: number };
}

const renderChartOutcome = (outcome: ChartOutcome) =>
  [
    `rendered ${outcome.input} -> ${outcome.output}`,
    `states: ${outcome.states} · groups: ${outcome.groups} · edges: ${outcome.edges} · ${outcome.bytes} bytes`,
    `marks: breaks ${outcome.marks.breaks} · mayBreak ${outcome.marks.mayBreak} · bugPath ${outcome.marks.bugPath} · repeats ${outcome.marks.repeats}`,
  ].join("\n");

const TOOL_DESCRIPTION = [
  "Render a Mermaid `stateDiagram-v2` or `flowchart` diagram (`chart.mmd`, `lemmas.mmd`, `proof.mmd`) to a standalone SVG next to it.",
  "",
  "DSH has no built-in Mermaid renderer, so this tool draws statecharts and flowcharts directly:",
  "states, flowchart nodes (`[]`, `()`, `{{}}`, `(())`, `([])`), `subgraph ... end`, parallel regions,",
  "plain, thick (`==>`) and dotted (`-.->`) edges, an optional bottom subtitle strip (`subtitle`), and",
  "`breaks`/`mayBreak`/`bugPath`/`repeats`, group palette, and `classDef`/`class` marks. It writes",
  "`<input>.svg` by default and returns paths and counts. The `.mmd` stays authoritative; unsupported",
  "syntax is reported with its line number instead of guessing.",
].join("\n");

export function createPstackChartTool(host: ChartHost): ToolDefinition {
  const read = host.readFile ?? ((path: string) => readFileSync(path, "utf8"));
  const write = host.writeFile ?? ((path: string, content: string) => writeFileSync(path, content));
  return {
    name: TOOL_NAME,
    description: TOOL_DESCRIPTION,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        input: { type: "string", description: "Path to the statechart or flowchart `.mmd` file." },
        output: {
          type: "string",
          description: "Where to write the SVG; defaults to `<input>.svg`.",
        },
        subtitle: {
          type: "string",
          description: "Optional subtitle rendered in a dedicated strip below the diagram.",
        },
      },
      required: ["input"],
    },
    output: {
      schema: OUTPUT_SCHEMA,
      render: (_args, value) => [
        { type: "text", text: renderChartOutcome(value as unknown as ChartOutcome) },
      ],
    },
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const raw = args as {
        readonly input?: unknown;
        readonly output?: unknown;
        readonly subtitle?: unknown;
      };
      if (typeof raw.input !== "string" || raw.input.trim() === "") {
        throw new Error("`input` must be the path to a chart.mmd file.");
      }
      if (raw.output !== undefined && typeof raw.output !== "string") {
        throw new Error("`output` must be a path when it is given.");
      }
      if (raw.subtitle !== undefined && typeof raw.subtitle !== "string") {
        throw new Error("`subtitle` must be a string when it is given.");
      }
      const workspace = await host.resolveWorkspace?.(exec);
      const base = workspace ?? process.cwd();
      const input = resolve(base, raw.input);
      const output = resolve(base, raw.output ?? input.replace(/\.mmd$/u, "") + ".svg");
      if (extname(output).toLowerCase() !== ".svg") {
        throw new Error("`output` must end in .svg.");
      }
      const source = read(input);
      if (Buffer.byteLength(source, "utf8") > MAX_INPUT_BYTES) {
        throw new Error(`${input} is larger than ${MAX_INPUT_BYTES} bytes.`);
      }
      const chart = parseChart(source);
      const svg = renderChartSvg(
        chart,
        raw.subtitle === undefined ? undefined : { subtitle: raw.subtitle },
      );
      write(output, svg);
      let states = 0;
      let groups = 0;
      const marks = { breaks: 0, mayBreak: 0, bugPath: 0, repeats: 0 };
      for (const item of chart.items.values()) {
        if (item.kind === "group") groups += 1;
        else {
          states += 1;
          const itemMarks = item.marks ?? (item.mark === undefined ? [] : [item.mark]);
          for (const mark of new Set(itemMarks)) {
            if (
              mark === "breaks" ||
              mark === "mayBreak" ||
              mark === "bugPath" ||
              mark === "repeats"
            ) {
              marks[mark] += 1;
            }
          }
        }
      }
      return {
        input,
        output,
        bytes: Buffer.byteLength(svg, "utf8"),
        states,
        groups,
        edges: chart.edges.length,
        marks,
      } satisfies ChartOutcome;
    },
  };
}

/** The slice of the Cordis context this row uses. */
export interface PstackChartHost {
  readonly tools: ToolsHost;
  readonly workingDirectory: WorkingDirectoryHost;
}

export function apply(ctx: PstackChartHost): void {
  ctx.tools.register(
    createPstackChartTool({
      resolveWorkspace: async (exec) => {
        if (exec.agent === undefined) return undefined;
        try {
          return await ctx.workingDirectory.ensure(exec.agent, exec.signal);
        } catch {
          return undefined;
        }
      },
    }),
  );
}
