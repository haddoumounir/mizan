import { t, tl } from "@workspace/ui/lib/language";
import {
  type ChartDescription,
  type ChartText,
  countFmt,
  plural,
} from "../chart-description";

interface Flow {
  nodes: readonly { name: string }[];
  links: readonly { source: number; target: number; value: number }[];
}

export function describeFlow(
  { links, nodes }: Flow,
  { formatValue, maxRows, valueLabel = t("Value") }: ChartText
): ChartDescription {
  const nodeName = (index: number) => nodes[index]?.name ?? `Node ${index + 1}`;
  const value = (index: number) => formatValue(links[index]?.value ?? 0);
  const largestFirst = links
    .map((_, index) => index)
    .sort((a, b) => (links[b]?.value ?? 0) - (links[a]?.value ?? 0));
  const indices = largestFirst.slice(0, maxRows).sort((a, b) => a - b);
  const largest = largestFirst[0];
  const describePoint = (index: number) => {
    const link = links[index];
    return link
      ? t("{from} to {to}: {value}", {
          from: nodeName(link.source),
          to: nodeName(link.target),
          value: `${value(index)} ${valueLabel.toLowerCase()}`,
        })
      : "";
  };

  const summary =
    largest === undefined
      ? t("{kind} with no data.", { kind: t("Sankey diagram") })
      : t("Sankey diagram with {nodes} and {links}. Largest link, {largest}.", {
          nodes: plural(nodes.length, "node"),
          links: plural(links.length, "link"),
          largest: describePoint(largest),
        });

  return {
    title: t("Sankey diagram"),
    rowLabel: t("From"),
    columns: [
      { key: "target", label: t("To") },
      { key: "value", label: valueLabel },
    ],
    rows: indices.map((index) => ({
      index,
      header: nodeName(links[index]?.source ?? -1),
      cells: [nodeName(links[index]?.target ?? -1), value(index)],
    })),
    note:
      indices.length < links.length
        ? t("Showing the largest {shown} of {all} {noun}.", {
            shown: countFmt.format(indices.length),
            all: countFmt.format(links.length),
            noun: tl("links"),
          })
        : null,
    summary,
    pointCount: links.length,
    describePoint,
  };
}
