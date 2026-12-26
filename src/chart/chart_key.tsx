import {Paper} from '@mantine/core';
import {IconChevronDown, IconChevronRight} from '@tabler/icons-react';
import {ReactNode, useEffect, useState} from 'react';
import {FormattedMessage} from 'react-intl';
import {ChartColors} from '../sidepanel/config/config';
import './chart_key.css';

/** Line styles that need an explanation, with the elements that have them. */
const SELECTORS = {
  marriage: '.link.additional-marriage',
  quay2: '.quay-2 .frame, .link.quay-2',
  quay1: '.quay-1 .frame, .link.quay-1',
  quay0: '.quay-0 .frame, .link.quay-0',
};

export type LineKind = keyof typeof SELECTORS;

export function findLineKinds(root: Pick<Element, 'querySelector'>) {
  return (Object.keys(SELECTORS) as LineKind[]).filter((kind) =>
    root.querySelector(SELECTORS[kind]),
  );
}

/** The dash patterns used by the chart library. */
const DASHES: Record<LineKind, string> = {
  marriage: '2',
  quay2: '8 4',
  quay1: '3 3',
  quay0: '1 3',
};

function Entry(props: {dash?: string; children: ReactNode}) {
  return (
    <li>
      <svg width={36} height={20} aria-hidden="true">
        <line
          x1={2}
          x2={34}
          y1={10}
          y2={10}
          stroke="#000"
          strokeWidth={2}
          strokeDasharray={props.dash}
        />
      </svg>
      <span>{props.children}</span>
    </li>
  );
}

export function ChartKeyContent(props: {
  kinds: LineKind[];
  colors: ChartColors;
}) {
  const has = (kind: LineKind) => props.kinds.includes(kind);
  return (
    <div className="chart-key-body">
      <ul>
        <Entry>
          <FormattedMessage
            id="chart_key.solid"
            defaultMessage="Solid: parent and child, or the frame of a box"
          />
        </Entry>
        {has('marriage') ? (
          <Entry dash={DASHES.marriage}>
            <FormattedMessage
              id="chart_key.marriage"
              defaultMessage="Dotted between boxes: the same person with another partner"
            />
          </Entry>
        ) : null}
        {has('quay2') ? (
          <Entry dash={DASHES.quay2}>
            <FormattedMessage
              id="chart_key.quay2"
              defaultMessage="Secondary source, such as recorded later"
            />
          </Entry>
        ) : null}
        {has('quay1') ? (
          <Entry dash={DASHES.quay1}>
            <FormattedMessage
              id="chart_key.quay1"
              defaultMessage="Questionable source"
            />
          </Entry>
        ) : null}
        {has('quay0') ? (
          <Entry dash={DASHES.quay0}>
            <FormattedMessage
              id="chart_key.quay0"
              defaultMessage="Unreliable source or an estimate (the box is also faded)"
            />
          </Entry>
        ) : null}
      </ul>
      {has('quay2') || has('quay1') || has('quay0') ? (
        <p className="chart-key-note">
          <FormattedMessage
            id="chart_key.quay_note"
            defaultMessage="Source quality comes from the file (QUAY). A solid line can also mean that no quality is recorded."
          />
        </p>
      ) : null}
      {props.colors === ChartColors.NO_COLOR ? null : (
        <p>
          {props.colors === ChartColors.COLOR_BY_SEX ? (
            <FormattedMessage
              id="chart_key.color_sex"
              defaultMessage="The colour shows the sex of the person."
            />
          ) : (
            <FormattedMessage
              id="chart_key.color_generation"
              defaultMessage="The same colour means the same generation."
            />
          )}
        </p>
      )}
    </div>
  );
}

/** A collapsible explanation of the lines and colours of the chart. */
export function ChartKey(props: {colors: ChartColors}) {
  const [open, setOpen] = useState(false);
  const [kinds, setKinds] = useState<LineKind[]>([]);

  // The chart is drawn outside React, and changes when branches are expanded.
  useEffect(() => {
    const chart = document.getElementById('chart');
    if (!open || !chart) {
      return;
    }
    const update = () => setKinds(findLineKinds(chart));
    update();
    const observer = new MutationObserver(update);
    observer.observe(chart, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [open]);

  return (
    <Paper shadow="sm" withBorder className="chart-key">
      <button
        type="button"
        className="chart-key-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
        <FormattedMessage
          id="chart_key.title"
          defaultMessage="What do the lines mean?"
        />
      </button>
      {open ? <ChartKeyContent kinds={kinds} colors={props.colors} /> : null}
    </Paper>
  );
}
