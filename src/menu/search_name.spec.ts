import {GedcomEntry, parse} from 'parse-gedcom';
import {describe, expect, it} from 'vitest';
import {buildSearchIndex} from './search_index';
import {getSearchName} from './search_name';

function record(...lines: string[]): GedcomEntry {
  return parse(['0 @I1@ INDI', ...lines].join('\n'))[0];
}

const ANNA = {id: 'I1', firstName: 'Anna', lastName: 'Andersson'};

describe('getSearchName', () => {
  it('reads a name of type married', () => {
    const entry = record(
      '1 NAME Anna /Andersson/',
      '1 NAME Anna /Berg/',
      '2 TYPE married',
    );
    expect(getSearchName(ANNA, entry)).toEqual({
      name: 'Anna Andersson',
      marriedNames: ['Berg'],
    });
  });

  it('reads _MARNM with and without slashes, without repeats', () => {
    const entry = record(
      '1 NAME Anna /Andersson/',
      '2 _MARNM Berg',
      '1 _MARNM Anna /Berg/',
      '1 _MARNM Ek',
    );
    expect(getSearchName(ANNA, entry).marriedNames).toEqual(['Berg', 'Ek']);
  });

  it('shows the birth name when the married name comes first', () => {
    const entry = record(
      '1 NAME Anna /Berg/',
      '2 TYPE married',
      '1 NAME Anna /Andersson/',
      '2 TYPE birth',
    );
    expect(getSearchName({...ANNA, lastName: 'Berg'}, entry)).toEqual({
      name: 'Anna Andersson',
      marriedNames: ['Berg'],
    });
  });

  it('shows a separate maiden name as the birth name', () => {
    const indi = {...ANNA, lastName: 'Berg', maidenName: 'Andersson'};
    expect(getSearchName(indi, record('1 NAME Anna /Berg/'))).toEqual({
      name: 'Anna Andersson',
      marriedNames: ['Berg'],
    });
  });

  it('does not guess a married name', () => {
    const entry = record('1 NAME Anna /Andersson/', '1 FAMS @F1@');
    expect(getSearchName(ANNA, entry).marriedNames).toEqual([]);
  });

  it('keeps the only name when it is a married one', () => {
    const entry = record('1 NAME Anna /Berg/', '2 TYPE married');
    expect(getSearchName({...ANNA, lastName: 'Berg'}, entry)).toEqual({
      name: 'Anna Berg',
      marriedNames: [],
    });
  });
});

describe('search by married name', () => {
  it('finds a person by a married name recorded in the file', () => {
    const index = buildSearchIndex(
      {indis: [ANNA], fams: []},
      {I1: record('1 NAME Anna /Andersson/', '2 _MARNM Öberg')},
    );
    for (const query of ['Öberg', 'oberg', 'Anna Öberg', 'Andersson']) {
      expect(index.search(query).map((result) => result.id)).toEqual(['I1']);
    }
    expect(index.search('Öberg')[0].marriedNames).toEqual(['Öberg']);
  });
});
