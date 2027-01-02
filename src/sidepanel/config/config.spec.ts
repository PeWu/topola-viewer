import {describe, expect, it} from 'vitest';
import {
  argsToConfig,
  configToArgs,
  DEFALUT_CONFIG,
  ExportTimestamp,
  GenerationLimit,
  getGenerationsDown,
  getGenerationsUp,
  Occupations,
  Titles,
} from './config';

describe('configToArgs', () => {
  it('removes occupations, titles, export timestamp, and generation limits from the URL when default', () => {
    const args = configToArgs(DEFALUT_CONFIG);
    // null removes a previous value from the URL (see getUrlForArgs).
    expect(args.o).toBeNull();
    expect(args.t).toBeNull();
    expect(args.ts).toBeNull();
    expect(args.gu).toBeNull();
    expect(args.gd).toBeNull();
  });

  it('writes occupations, titles, export timestamp, and generation limits to the URL when set', () => {
    const config = {
      ...DEFALUT_CONFIG,
      occupations: Occupations.SHOW,
      titles: Titles.SHOW,
      exportTimestamp: ExportTimestamp.SHOW,
      generationsUp: GenerationLimit.LIMITED,
      generationsUpCount: 4,
      generationsDown: GenerationLimit.LIMITED,
      generationsDownCount: 0,
    };
    const args = configToArgs(config);
    expect(args.o).toBe('s');
    expect(args.t).toBe('s');
    expect(args.ts).toBe('s');
    expect(args.gu).toBe('4');
    expect(args.gd).toBe('0');
    expect(getGenerationsUp(config)).toBe(4);
    expect(getGenerationsDown(config)).toBe(0);
  });

  it('parses export timestamp URL parameter', () => {
    expect(argsToConfig({}).exportTimestamp).toBe(ExportTimestamp.HIDE);
    expect(argsToConfig({ts: 's'}).exportTimestamp).toBe(ExportTimestamp.SHOW);
    expect(argsToConfig({ts: 'h'}).exportTimestamp).toBe(ExportTimestamp.HIDE);
  });

  it('returns undefined generation limits when set to ALL', () => {
    expect(getGenerationsUp(DEFALUT_CONFIG)).toBeUndefined();
    expect(getGenerationsDown(DEFALUT_CONFIG)).toBeUndefined();
  });
});
