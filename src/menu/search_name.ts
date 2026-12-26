import {GedcomEntry} from 'parse-gedcom';
import {PersonRecord} from 'topola/model';

export interface SearchName {
  /** The name at birth, or the main name if that is all there is. */
  name: string;
  /** Married surnames recorded in the file. */
  marriedNames: string[];
}

function child(entry: GedcomEntry, tag: string): GedcomEntry | undefined {
  return entry.tree.find((subEntry) => subEntry.tag === tag);
}

function type(name: GedcomEntry): string {
  return child(name, 'TYPE')?.data.trim().toLowerCase() || '';
}

/** The surname between slashes, or the whole value if there are none. */
function surname(value: string): string {
  return (/\/([^/]*)/.exec(value)?.[1] ?? value).trim();
}

function fullName(value: string): string {
  return value.replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Names of a person as shown in the search results. Married names are only
 * taken from the file, never guessed from the name of the spouse. They are read
 * from names of type "married" and from the _MARNM extension.
 *
 * @param entry The GEDCOM record of the person, if available.
 */
export function getSearchName(
  indi: PersonRecord,
  entry?: GedcomEntry,
): SearchName {
  const mainName = fullName(`${indi.firstName || ''} ${indi.lastName || ''}`);
  if (!entry) {
    return {name: mainName, marriedNames: []};
  }
  const names = entry.tree.filter((subEntry) => subEntry.tag === 'NAME');
  const married = names.flatMap((name) => [
    ...(type(name) === 'married'
      ? [child(name, 'SURN')?.data || surname(name.data)]
      : []),
    ...name.tree
      .filter((subEntry) => subEntry.tag === '_MARNM')
      .map((subEntry) => surname(subEntry.data)),
  ]);
  married.push(
    ...entry.tree
      .filter((subEntry) => subEntry.tag === '_MARNM')
      .map((subEntry) => surname(subEntry.data)),
  );

  let name = mainName;
  let birthSurname = indi.lastName || '';
  if (indi.maidenName) {
    // The main name is the married one when there is a separate maiden name.
    married.push(indi.lastName || '');
    birthSurname = indi.maidenName;
    name = fullName(`${indi.firstName || ''} ${indi.maidenName}`);
  } else if (names[0] && type(names[0]) === 'married') {
    const birth = names.find((name) => type(name) !== 'married');
    if (birth) {
      birthSurname = surname(birth.data);
      name = fullName(birth.data);
    }
  }

  const seen = new Set([birthSurname.toLocaleLowerCase()]);
  const marriedNames = married.filter((value) => {
    const key = value.trim().toLocaleLowerCase();
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
  return {name, marriedNames};
}
