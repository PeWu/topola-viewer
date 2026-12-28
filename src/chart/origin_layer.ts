import {
  CoreTheme,
  createLinkRouter,
  Layer,
  LayoutNode,
  LayoutResult,
} from 'topola/core';
import {OriginGroups} from '../util/origin_util';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PADDING = 7;
const LINK_WIDTH = 14;
const OPACITY = 0.45;
const TILE = 8;
const LEGEND_ROW = 22;
const LEGEND_GAP = 24;
const LEGEND_FONT_SIZE = 12;

const COLORS = [
  '#1f77b4',
  '#d9480f',
  '#2b8a3e',
  '#9c36b5',
  '#a61e4d',
  '#5c4033',
];

/** Hatching and grid motifs, drawn in a tile of `TILE` x `TILE`. */
const MOTIFS = [
  'M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6', // diagonal /
  'M-2 6 L2 10 M0 0 L8 8 M6 -2 L10 2', // diagonal \
  'M0 4 H8', // horizontal
  'M4 0 V8', // vertical
  'M0 4 H8 M4 0 V8', // grid
  'M0 0 L8 8 M8 0 L0 8', // diagonal grid
];

function svgEl(
  parent: Element,
  tag: string,
  attrs: Record<string, string | number>,
): SVGElement {
  const el = parent.ownerDocument.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    el.setAttribute(name, String(value));
  }
  parent.appendChild(el);
  return el;
}

/** Returns the groups shared by at least two people shown in the chart. */
function visibleGroups(
  nodes: readonly LayoutNode[],
  origins: OriginGroups,
): number[] {
  const people = new Map<number, Set<string>>();
  for (const node of nodes) {
    for (const id of [node.indiId, node.spouseId]) {
      const group = id ? origins.byPerson.get(id) : undefined;
      if (id && group !== undefined) {
        people.set(group, (people.get(group) ?? new Set()).add(id));
      }
    }
  }
  return [...people.keys()]
    .filter((group) => (people.get(group)?.size ?? 0) > 1)
    .sort((a, b) => a - b);
}

/** Where the legend goes: a column left of the chart, so that it hides nothing. */
function legendBox(
  nodes: readonly LayoutNode[],
  labels: string[],
  measure: (label: string) => number,
) {
  const width = Math.max(...labels.map(measure)) + 26;
  const left = Math.min(...nodes.map((node) => node.x + node.bounds.x));
  const top = Math.min(...nodes.map((node) => node.y + node.bounds.y));
  return {
    x: left - width - LEGEND_GAP,
    y: top,
    width,
    height: labels.length * LEGEND_ROW,
  };
}

/**
 * Background layer that hatches the people born in the same place, and the
 * links between parents and children who share it.
 *
 * Only presentation attributes are used, so that exported files look the same.
 */
export function createOriginLayer<TTheme extends CoreTheme>(
  origins: OriginGroups,
  /** Fills the space between parents and children, instead of tracing links. */
  areas = false,
): Layer<TTheme> {
  const measureLabel = (
    measurer: Parameters<NonNullable<Layer['getBounds']>>[1]['measurer'],
    fontFamily: string,
  ) => {
    return (label: string) =>
      measurer.measureWidth(label, {
        fontSize: LEGEND_FONT_SIZE,
        fontFamily,
      });
  };
  const patternId = (instanceId: string, group: number) =>
    `origin-${instanceId}-${group}`;
  const removePatterns = (svgDefs: Element, instanceId: string) =>
    svgDefs
      .querySelectorAll(`[id^="origin-${instanceId}-"]`)
      .forEach((pattern) => pattern.remove());

  return {
    id: 'origins',
    slot: 'back',

    getBounds({nodes}, {theme, measurer}) {
      const groups = visibleGroups(nodes, origins);
      if (groups.length === 0) {
        return null;
      }
      return legendBox(
        nodes,
        groups.map((group) => origins.labels[group]),
        measureLabel(measurer, theme.fontFamily),
      );
    },

    render({group, svgDefs, instanceId, layout, theme, measurer, animation}) {
      removePatterns(svgDefs, instanceId);
      for (const old of Array.from(group.children)) {
        if (old.getAttribute('class') === 'origin-artwork') {
          old.setAttribute('class', 'origin-leaving');
          animation.disappear(old as SVGElement);
        }
      }
      const shown = visibleGroups(layout.nodes, origins);
      if (shown.length === 0) {
        return;
      }
      const artwork = svgEl(group, 'g', {class: 'origin-artwork'});
      const route = createLinkRouter(layout as LayoutResult, theme);
      const nodesById = new Map(layout.nodes.map((node) => [node.id, node]));

      shown.forEach((originGroup) => {
        // 6 motifs and 6 colours, shifted so that 36 groups look different.
        const color =
          COLORS[
            (originGroup + Math.floor(originGroup / MOTIFS.length)) %
              COLORS.length
          ];
        const pattern = svgEl(svgDefs, 'pattern', {
          id: patternId(instanceId, originGroup),
          width: TILE,
          height: TILE,
          patternUnits: 'userSpaceOnUse',
        });
        svgEl(pattern, 'path', {
          d: MOTIFS[originGroup % MOTIFS.length],
          stroke: color,
          'stroke-width': 1.5,
          fill: 'none',
        });
        const paint = `url(#${patternId(instanceId, originGroup)})`;
        const isMember = (id: string | undefined) =>
          id !== undefined && origins.byPerson.get(id) === originGroup;

        // One translucent group per origin: overlapping shapes merge into one.
        const shapes = svgEl(artwork, 'g', {opacity: OPACITY});
        const boxOf = (node: LayoutNode, id: string) => {
          const box =
            node.regions.find((r) => r.kind === 'person' && r.id === id) ??
            node.bounds;
          return {
            left: node.x + box.x - PADDING,
            right: node.x + box.x + box.width + PADDING,
            top: node.y + box.y - PADDING,
            bottom: node.y + box.y + box.height + PADDING,
          };
        };
        // Every shape is drawn clockwise, so that overlaps stay filled.
        let area = '';
        for (const node of layout.nodes) {
          for (const id of [node.indiId, node.spouseId]) {
            if (id && isMember(id)) {
              const box = boxOf(node, id);
              area += `M${box.left} ${box.top}H${box.right}V${box.bottom}H${box.left}Z`;
            }
          }
        }

        const tracedLinks: string[] = [];
        for (const link of layout.links) {
          const parents = nodesById.get(link.fromNodeId);
          const child = nodesById.get(link.toNodeId);
          const childId = link.childIndiId;
          if (
            link.kind !== 'parentChild' ||
            !parents ||
            !child ||
            !childId ||
            !isMember(childId)
          ) {
            continue;
          }
          const members = [parents.indiId, parents.spouseId].filter(
            (id): id is string => id !== undefined && isMember(id),
          );
          if (members.length === 0) {
            continue;
          }
          if (areas) {
            // A trapezoid from the parents down to the child.
            const boxes = members.map((id) => boxOf(parents, id));
            const left = Math.min(...boxes.map((box) => box.left));
            const right = Math.max(...boxes.map((box) => box.right));
            const bottom = Math.max(...boxes.map((box) => box.bottom));
            const to = boxOf(child, childId);
            area += `M${left} ${bottom}H${right}L${to.right} ${to.top}H${to.left}Z`;
          } else {
            const points = route(link);
            if (points.length > 0) {
              tracedLinks.push(
                `M${points.map((p) => `${p.x} ${p.y}`).join('L')}`,
              );
            }
          }
        }

        if (areas) {
          svgEl(shapes, 'path', {d: area, fill: color, 'fill-opacity': 0.3});
        }
        svgEl(shapes, 'path', {d: area, fill: paint});
        for (const d of tracedLinks) {
          svgEl(shapes, 'path', {
            d,
            stroke: paint,
            'stroke-width': LINK_WIDTH,
            'stroke-linejoin': 'round',
            fill: 'none',
          });
        }
      });

      const box = legendBox(
        layout.nodes,
        shown.map((i) => origins.labels[i]),
        measureLabel(measurer, theme.fontFamily),
      );
      shown.forEach((originGroup, row) => {
        const y = box.y + row * LEGEND_ROW;
        svgEl(artwork, 'rect', {
          x: box.x,
          y,
          width: 18,
          height: 16,
          rx: 3,
          fill: `url(#${patternId(instanceId, originGroup)})`,
          stroke: '#888',
          'stroke-width': 0.5,
        });
        const text = svgEl(artwork, 'text', {
          x: box.x + 26,
          y: y + 12,
          'font-family': theme.fontFamily,
          'font-size': LEGEND_FONT_SIZE,
          fill: '#333',
        });
        text.textContent = origins.labels[originGroup];
      });
      animation.appear(artwork);
    },

    dispose({svgDefs, instanceId}) {
      removePatterns(svgDefs, instanceId);
    },
  };
}
