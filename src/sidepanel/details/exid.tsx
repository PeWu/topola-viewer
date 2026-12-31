import {GedcomEntry} from 'parse-gedcom';
import {getExidData, getExidUrl} from '../../util/gedcom_util';

/**
 * Returns the display lines for an EXID entry. When the entry has an HTTP(S)
 * TYPE URI, the full URI is rendered as a link that opens in a new tab. Other
 * identifiers stay plain text. The URL comes from the GEDCOM data itself
 * (TYPE followed by EXID), so no external URL rules are inferred here.
 */
export function getExidDisplayLines(entry: GedcomEntry): React.ReactNode[] {
  const [value, ...rest] = getExidData(entry);
  const url = getExidUrl(entry);
  return [
    url ? (
      <a href={url} target="_blank" rel="noopener noreferrer">
        {value}
      </a>
    ) : (
      value
    ),
    ...rest,
  ];
}
