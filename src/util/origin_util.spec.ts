import {describe, expect, it} from 'vitest';
import {groupByOrigin, originName, Origins} from './origin_util';

describe('originName', () => {
  const place = 'Lyon, 69001, Rhône, Auvergne-Rhône-Alpes, France';

  it('returns the city or the department', () => {
    expect(originName(place, Origins.CITY)).toBe('Lyon (Rhône)');
    expect(originName(place, Origins.DEPARTMENT)).toBe('Rhône');
  });

  it('skips empty parts', () => {
    expect(originName(', Lyon, , Rhône, France', Origins.DEPARTMENT)).toBe(
      'Rhône',
    );
  });

  it('does not take a country for a department', () => {
    expect(originName('Paris, France', Origins.DEPARTMENT)).toBeUndefined();
    expect(originName(undefined, Origins.CITY)).toBeUndefined();
  });
});

describe('groupByOrigin', () => {
  it('groups people, the largest group first', () => {
    const groups = groupByOrigin(
      [
        {id: 'I1', birth: {place: 'Nice, Alpes-Maritimes, France'}},
        {id: 'I2', birth: {place: 'Lyon, Rhône, France'}},
        {id: 'I3', birth: {place: 'LYON, Rhône, France'}},
        {id: 'I4'},
      ],
      Origins.CITY,
    );
    expect(groups.labels).toEqual(['Lyon (Rhône)', 'Nice (Alpes-Maritimes)']);
    expect([...groups.byPerson]).toEqual([
      ['I2', 0],
      ['I3', 0],
      ['I1', 1],
    ]);
  });
});
