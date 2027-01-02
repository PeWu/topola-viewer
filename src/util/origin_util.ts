import {PersonRecord} from 'topola/model';

export enum Origins {
  NONE,
  CITY,
  DEPARTMENT,
}

export interface OriginGroups {
  /** Group names, the most frequent first. */
  labels: string[];
  /** Index in `labels` of the group of each person with a known origin. */
  byPerson: Map<string, number>;
}

/**
 * Returns the name of the city or department of a GEDCOM place, ordered from
 * most to least specific, e.g. "Lyon, 69001, Rhône, Auvergne, France".
 * Numeric parts (postal codes, street numbers) are skipped.
 */
export function originName(
  place: string | undefined,
  mode: Origins,
): string | undefined {
  const parts = (place ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !/^\d/.test(part));
  // shortcut: the department is the second name, which needs at least
  // "city, department, country"; parse per-country formats if this is not enough.
  const department = parts.length >= 3 ? parts[1] : undefined;
  if (mode === Origins.DEPARTMENT) {
    return department;
  }
  if (mode === Origins.CITY && parts.length > 0) {
    // The department tells apart cities with the same name.
    return department ? `${parts[0]} (${department})` : parts[0];
  }
  return undefined;
}

/** Groups people by the city or department where they were born. */
export function groupByOrigin(
  indis: readonly PersonRecord[],
  mode: Origins,
): OriginGroups {
  const groups = new Map<string, {label: string; ids: string[]}>();
  for (const indi of indis) {
    const label = originName(indi.birth?.place, mode);
    if (!label) {
      continue;
    }
    const key = label.toLocaleLowerCase();
    const group = groups.get(key) ?? {label, ids: []};
    group.ids.push(indi.id);
    groups.set(key, group);
  }
  const sorted = [...groups.values()].sort(
    (a, b) => b.ids.length - a.ids.length || a.label.localeCompare(b.label),
  );
  return {
    labels: sorted.map((group) => group.label),
    byPerson: new Map(
      sorted.flatMap((group, i) =>
        group.ids.map((id): [string, number] => [id, i]),
      ),
    ),
  };
}
