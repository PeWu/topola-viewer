import {Button, Checkbox, Radio, Stack, Text, Tooltip} from '@mantine/core';
import {ParsedQuery} from 'query-string';
import {ReactNode} from 'react';
import {FormattedMessage} from 'react-intl';
import type {ColorTarget} from 'topola/toolkit';
import {GedcomData} from '../../util/gedcom_util';
import {Origins} from '../../util/origin_util';
import {DEFAULT_PLACE_DISPLAY_COUNT, PlaceDisplay} from '../../util/place_util';
import {SourceHead} from '../head/head';

export {Origins, PlaceDisplay};
export type {ColorTarget};

export enum ChartColors {
  NO_COLOR,
  COLOR_BY_SEX,
  COLOR_BY_GENERATION,
}

export enum Ids {
  HIDE,
  SHOW,
}

export enum Sex {
  HIDE,
  SHOW,
}

export enum Occupations {
  HIDE,
  SHOW,
}

export enum Titles {
  HIDE,
  SHOW,
}

/** Whether to show all generations above/below the selected person. */
export enum GenerationLimit {
  ALL,
  LIMITED,
}

export const DEFAULT_GENERATION_LIMIT_COUNT = 3;
const MAX_GENERATION_LIMIT_COUNT = 99;

export const DEFAULT_FONT_FAMILY = 'Montserrat';

export const ALLOWED_FONTS = [
  'Montserrat',
  'Roboto',
  'Open Sans',
  'Lato',
  'Lora',
  'Merriweather',
] as const;

export type AllowedFont = (typeof ALLOWED_FONTS)[number];

export function isAllowedFont(value: string | undefined): value is AllowedFont {
  return (
    value !== undefined && (ALLOWED_FONTS as readonly string[]).includes(value)
  );
}

/**
 * Lazy CSS chunk loaders for optional chart fonts. `Montserrat` (default chart
 * font) and `Lato` (UI font) are bundled eagerly in `src/index.tsx`.
 */
const LAZY_FONT_LOADERS: Partial<
  Readonly<Record<AllowedFont, () => Promise<unknown>>>
> = {
  Roboto: () => import('../../fonts/roboto'),
  'Open Sans': () => import('../../fonts/open_sans'),
  Lora: () => import('../../fonts/lora'),
  Merriweather: () => import('../../fonts/merriweather'),
};

const LOADED_FONT_PROMISES = new Map<AllowedFont, Promise<void>>();

const SERIF_FONTS: ReadonlySet<AllowedFont> = new Set(['Lora', 'Merriweather']);

export function getFontFamilyStack(font: AllowedFont): string {
  const quoted = font.includes(' ') ? `'${font}'` : font;
  return SERIF_FONTS.has(font)
    ? `${quoted}, Georgia, serif`
    : `${quoted}, verdana, arial, sans-serif`;
}

/**
 * Ensures the locally bundled `@font-face` CSS and font faces for the given
 * chart font are loaded. Default fonts (`Montserrat`, `Lato`) are already
 * bundled eagerly; optional fonts are dynamically imported on first use.
 */
export function ensureChartFontLoaded(font: AllowedFont): Promise<void> {
  if (typeof document === 'undefined') {
    return Promise.resolve();
  }
  const existing = LOADED_FONT_PROMISES.get(font);
  if (existing) {
    return existing;
  }
  const loader = LAZY_FONT_LOADERS[font];
  const promise = (async () => {
    if (loader) {
      await loader();
    }
    const quoted = font.includes(' ') ? `"${font}"` : font;
    if (document.fonts?.load) {
      await Promise.all([
        document.fonts.load(`400 12px ${quoted}`).catch(() => undefined),
        document.fonts.load(`700 12px ${quoted}`).catch(() => undefined),
        document.fonts.load(`italic 400 12px ${quoted}`).catch(() => undefined),
      ]);
    }
  })();
  LOADED_FONT_PROMISES.set(font, promise);
  promise.catch(() => {
    if (LOADED_FONT_PROMISES.get(font) === promise) {
      LOADED_FONT_PROMISES.delete(font);
    }
  });
  return promise;
}

/** Waits for any in-flight chart font loads before reading `document.styleSheets`. */
export async function waitForPendingChartFonts(): Promise<void> {
  if (LOADED_FONT_PROMISES.size === 0) {
    return;
  }
  await Promise.all(
    Array.from(LOADED_FONT_PROMISES.values()).map((p) =>
      p.catch(() => undefined),
    ),
  );
}

export interface Config {
  color: ChartColors;
  colorTarget: ColorTarget;
  fontFamily: AllowedFont;
  id: Ids;
  sex: Sex;
  place: PlaceDisplay;
  placeCount: number;
  occupations: Occupations;
  titles: Titles;
  origins: Origins;
  originAreas: boolean;
  generationsUp: GenerationLimit;
  generationsUpCount: number;
  generationsDown: GenerationLimit;
  generationsDownCount: number;
}

export const DEFALUT_CONFIG: Config = {
  color: ChartColors.COLOR_BY_GENERATION,
  colorTarget: 'background',
  fontFamily: DEFAULT_FONT_FAMILY,
  id: Ids.SHOW,
  sex: Sex.SHOW,
  place: PlaceDisplay.FULL,
  placeCount: DEFAULT_PLACE_DISPLAY_COUNT,
  occupations: Occupations.HIDE,
  titles: Titles.HIDE,
  origins: Origins.NONE,
  originAreas: false,
  generationsUp: GenerationLimit.ALL,
  generationsUpCount: DEFAULT_GENERATION_LIMIT_COUNT,
  generationsDown: GenerationLimit.ALL,
  generationsDownCount: DEFAULT_GENERATION_LIMIT_COUNT,
};

const COLOR_ARG = new Map<string, ChartColors>([
  ['n', ChartColors.NO_COLOR],
  ['g', ChartColors.COLOR_BY_GENERATION],
  ['s', ChartColors.COLOR_BY_SEX],
]);
const COLOR_ARG_INVERSE = new Map<ChartColors, string>();
COLOR_ARG.forEach((v, k) => COLOR_ARG_INVERSE.set(v, k));

const COLOR_TARGET_ARG = new Map<string, ColorTarget>([
  ['b', 'background'],
  ['f', 'frame'],
  ['n', 'name'],
]);
const COLOR_TARGET_ARG_INVERSE = new Map<ColorTarget, string>();
COLOR_TARGET_ARG.forEach((v, k) => COLOR_TARGET_ARG_INVERSE.set(v, k));

const ID_ARG = new Map<string, Ids>([
  ['h', Ids.HIDE],
  ['s', Ids.SHOW],
]);
const ID_ARG_INVERSE = new Map<Ids, string>();
ID_ARG.forEach((v, k) => ID_ARG_INVERSE.set(v, k));

const SEX_ARG = new Map<string, Sex>([
  ['h', Sex.HIDE],
  ['s', Sex.SHOW],
]);
const SEX_ARG_INVERSE = new Map<Sex, string>();
SEX_ARG.forEach((v, k) => SEX_ARG_INVERSE.set(v, k));

const PLACE_ARG = new Map<string, PlaceDisplay>([
  ['f', PlaceDisplay.FULL],
  ['s', PlaceDisplay.SHORT],
  ['h', PlaceDisplay.HIDE],
]);
const PLACE_ARG_INVERSE = new Map<PlaceDisplay, string>();
PLACE_ARG.forEach((v, k) => PLACE_ARG_INVERSE.set(v, k));

const OCCUPATIONS_ARG = new Map<string, Occupations>([
  ['h', Occupations.HIDE],
  ['s', Occupations.SHOW],
]);
const OCCUPATIONS_ARG_INVERSE = new Map<Occupations, string>();
OCCUPATIONS_ARG.forEach((v, k) => OCCUPATIONS_ARG_INVERSE.set(v, k));

const TITLES_ARG = new Map<string, Titles>([
  ['h', Titles.HIDE],
  ['s', Titles.SHOW],
]);
const TITLES_ARG_INVERSE = new Map<Titles, string>();
TITLES_ARG.forEach((v, k) => TITLES_ARG_INVERSE.set(v, k));

const ORIGINS_ARG = new Map<string, Origins>([
  ['n', Origins.NONE],
  ['c', Origins.CITY],
  ['d', Origins.DEPARTMENT],
]);
const ORIGINS_ARG_INVERSE = new Map<Origins, string>();
ORIGINS_ARG.forEach((v, k) => ORIGINS_ARG_INVERSE.set(v, k));

function parseGenerationCount(value: string | undefined): number | undefined {
  const count = parseInt(value ?? '', 10);
  return count >= 0 && count <= MAX_GENERATION_LIMIT_COUNT ? count : undefined;
}

export function argsToConfig(args: ParsedQuery<unknown>): Config {
  const getParam = (name: string) => {
    const value = args[name];
    return typeof value === 'string' ? value : undefined;
  };

  const rawFont = getParam('ff');
  const placeCount = parseInt(getParam('pn') ?? '', 10);
  // A generation limit is present in the URL only when it is set.
  const generationsUp = parseGenerationCount(getParam('gu'));
  const generationsDown = parseGenerationCount(getParam('gd'));
  return {
    color: COLOR_ARG.get(getParam('c') ?? '') ?? DEFALUT_CONFIG.color,
    colorTarget:
      COLOR_TARGET_ARG.get(getParam('ct') ?? '') ?? DEFALUT_CONFIG.colorTarget,
    fontFamily: isAllowedFont(rawFont) ? rawFont : DEFALUT_CONFIG.fontFamily,
    id: ID_ARG.get(getParam('i') ?? '') ?? DEFALUT_CONFIG.id,
    sex: SEX_ARG.get(getParam('s') ?? '') ?? DEFALUT_CONFIG.sex,
    place: PLACE_ARG.get(getParam('p') ?? '') ?? DEFALUT_CONFIG.place,
    placeCount: placeCount >= 1 ? placeCount : DEFALUT_CONFIG.placeCount,
    occupations:
      OCCUPATIONS_ARG.get(getParam('o') ?? '') ?? DEFALUT_CONFIG.occupations,
    titles: TITLES_ARG.get(getParam('t') ?? '') ?? DEFALUT_CONFIG.titles,
    origins: ORIGINS_ARG.get(getParam('og') ?? '') ?? DEFALUT_CONFIG.origins,
    originAreas: getParam('oa') === 's',
    generationsUp:
      generationsUp !== undefined
        ? GenerationLimit.LIMITED
        : DEFALUT_CONFIG.generationsUp,
    generationsUpCount: generationsUp ?? DEFALUT_CONFIG.generationsUpCount,
    generationsDown:
      generationsDown !== undefined
        ? GenerationLimit.LIMITED
        : DEFALUT_CONFIG.generationsDown,
    generationsDownCount:
      generationsDown ?? DEFALUT_CONFIG.generationsDownCount,
  };
}

export function configToArgs(config: Config): ParsedQuery {
  const result: ParsedQuery = {};
  const color = COLOR_ARG_INVERSE.get(config.color);
  if (color) {
    result.c = color;
  }
  result.ct =
    config.colorTarget !== DEFALUT_CONFIG.colorTarget
      ? (COLOR_TARGET_ARG_INVERSE.get(config.colorTarget) ?? null)
      : null;
  result.ff =
    config.fontFamily !== DEFALUT_CONFIG.fontFamily ? config.fontFamily : null;
  const id = ID_ARG_INVERSE.get(config.id);
  if (id) {
    result.i = id;
  }
  const sex = SEX_ARG_INVERSE.get(config.sex);
  if (sex) {
    result.s = sex;
  }
  const place = PLACE_ARG_INVERSE.get(config.place);
  result.p = place && config.place !== PlaceDisplay.FULL ? place : null;
  result.pn =
    config.place === PlaceDisplay.SHORT &&
    config.placeCount !== DEFALUT_CONFIG.placeCount
      ? String(config.placeCount)
      : null;
  // Set to null when hidden (the default), so that a previous `o=s` or `t=s`
  // is removed from the URL and the setting can be changed back to "hide".
  result.o =
    config.occupations !== DEFALUT_CONFIG.occupations
      ? (OCCUPATIONS_ARG_INVERSE.get(config.occupations) ?? null)
      : null;
  result.t =
    config.titles !== DEFALUT_CONFIG.titles
      ? (TITLES_ARG_INVERSE.get(config.titles) ?? null)
      : null;
  result.og =
    config.origins !== DEFALUT_CONFIG.origins
      ? (ORIGINS_ARG_INVERSE.get(config.origins) ?? null)
      : null;
  result.oa = config.originAreas ? 's' : null;
  result.gu =
    config.generationsUp === GenerationLimit.LIMITED
      ? String(config.generationsUpCount)
      : null;
  result.gd =
    config.generationsDown === GenerationLimit.LIMITED
      ? String(config.generationsDownCount)
      : null;
  return result;
}

/** Maximum number of generations above the selected person, if limited. */
export function getGenerationsUp(config: Config): number | undefined {
  return config.generationsUp === GenerationLimit.LIMITED
    ? config.generationsUpCount
    : undefined;
}

/** Maximum number of generations below the selected person, if limited. */
export function getGenerationsDown(config: Config): number | undefined {
  return config.generationsDown === GenerationLimit.LIMITED
    ? config.generationsDownCount
    : undefined;
}

const NUMBER_INPUT_STYLE = {
  width: '6em',
  marginLeft: '1.5em',
  padding: '6px 10px',
  fontSize: '11px',
  lineHeight: 1.2,
  color: 'rgba(0, 0, 0, 0.87)',
  border: '1px solid rgba(34, 36, 38, 0.15)',
  borderRadius: 4,
} as const;

/** Settings item with "all" / "limit to [N]" choices. */
function GenerationLimitItem(props: {
  title: ReactNode;
  limit: GenerationLimit;
  count: number;
  onChange: (limit: GenerationLimit, count: number) => void;
}) {
  return (
    <div className="item" style={{padding: '0 15px 0 25px'}}>
      <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
        {props.title}
      </Text>
      <Radio.Group
        value={props.limit === GenerationLimit.LIMITED ? 'limited' : 'all'}
        onChange={(val) =>
          props.onChange(
            val === 'limited' ? GenerationLimit.LIMITED : GenerationLimit.ALL,
            props.count,
          )
        }
      >
        <Stack gap={4}>
          <Radio
            value="all"
            label={
              <FormattedMessage
                id="config.generations.ALL"
                defaultMessage="all"
              />
            }
          />
          <div style={{display: 'flex', alignItems: 'center'}}>
            <Radio
              value="limited"
              label={
                <FormattedMessage
                  id="config.generations.LIMITED"
                  defaultMessage="limit to"
                />
              }
            />
            {props.limit === GenerationLimit.LIMITED && (
              <input
                type="number"
                min={0}
                max={MAX_GENERATION_LIMIT_COUNT}
                style={NUMBER_INPUT_STYLE}
                value={props.count}
                onChange={(e) => {
                  const n = parseGenerationCount(e.target.value);
                  if (n !== undefined) {
                    props.onChange(GenerationLimit.LIMITED, n);
                  }
                }}
              />
            )}
          </div>
        </Stack>
      </Radio.Group>
    </div>
  );
}

export function ConfigPanel(props: {
  gedcom: GedcomData;
  config: Config;
  onChange: (patch: Partial<Config>) => void;
  /** Expands all the branches collapsed with the chart's [-] buttons. */
  onExpandAll?: () => void;
}) {
  return (
    <form className="details" onSubmit={(e) => e.preventDefault()}>
      <Stack gap={14}>
        {SourceHead(props.gedcom)}
        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.colors" defaultMessage="Colors" />
          </Text>
          <Radio.Group
            value={
              props.config.color === ChartColors.NO_COLOR
                ? 'none'
                : props.config.color === ChartColors.COLOR_BY_GENERATION
                  ? 'generation'
                  : 'gender'
            }
            onChange={(val) => {
              const color =
                val === 'none'
                  ? ChartColors.NO_COLOR
                  : val === 'generation'
                    ? ChartColors.COLOR_BY_GENERATION
                    : ChartColors.COLOR_BY_SEX;
              props.onChange({color});
            }}
          >
            <Stack gap={4}>
              <Radio
                value="none"
                label={
                  <FormattedMessage
                    id="config.colors.NO_COLOR"
                    defaultMessage="none"
                  />
                }
              />
              <Radio
                value="generation"
                label={
                  <FormattedMessage
                    id="config.colors.COLOR_BY_GENERATION"
                    defaultMessage="by generation"
                  />
                }
              />
              <Radio
                value="gender"
                label={
                  <FormattedMessage
                    id="config.colors.COLOR_BY_SEX"
                    defaultMessage="by sex"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage
              id="config.colorTarget"
              defaultMessage="Color style"
            />
          </Text>
          <Radio.Group
            value={props.config.colorTarget}
            onChange={(val) => {
              if (val === 'background' || val === 'frame' || val === 'name') {
                props.onChange({colorTarget: val});
              }
            }}
          >
            <Stack gap={4}>
              <Radio
                value="background"
                label={
                  <FormattedMessage
                    id="config.colorTarget.background"
                    defaultMessage="background"
                  />
                }
              />
              <Radio
                value="frame"
                label={
                  <FormattedMessage
                    id="config.colorTarget.frame"
                    defaultMessage="frame"
                  />
                }
              />
              <Radio
                value="name"
                label={
                  <FormattedMessage
                    id="config.colorTarget.name"
                    defaultMessage="name"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.font" defaultMessage="Font" />
          </Text>
          <select
            aria-label="Font"
            value={props.config.fontFamily}
            style={{
              width: '100%',
              padding: '6px 10px',
              fontSize: '13px',
              lineHeight: 1.2,
              color: 'rgba(0, 0, 0, 0.87)',
              backgroundColor: '#fff',
              border: '1px solid rgba(34, 36, 38, 0.15)',
              borderRadius: 4,
            }}
            onChange={(e) => {
              const next = e.target.value;
              if (isAllowedFont(next)) {
                props.onChange({fontFamily: next});
              }
            }}
          >
            {ALLOWED_FONTS.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.ids" defaultMessage="IDs" />
          </Text>
          <Radio.Group
            value={props.config.id === Ids.HIDE ? 'hide' : 'show'}
            onChange={(val) =>
              props.onChange({id: val === 'hide' ? Ids.HIDE : Ids.SHOW})
            }
          >
            <Stack gap={4}>
              <Radio
                value="hide"
                label={
                  <FormattedMessage
                    id="config.ids.HIDE"
                    defaultMessage="hide"
                  />
                }
              />
              <Radio
                value="show"
                label={
                  <FormattedMessage
                    id="config.ids.SHOW"
                    defaultMessage="show"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.sex" defaultMessage="Sex" />
          </Text>
          <Radio.Group
            value={props.config.sex === Sex.HIDE ? 'hide' : 'show'}
            onChange={(val) =>
              props.onChange({sex: val === 'hide' ? Sex.HIDE : Sex.SHOW})
            }
          >
            <Stack gap={4}>
              <Radio
                value="hide"
                label={
                  <FormattedMessage
                    id="config.sex.HIDE"
                    defaultMessage="hide"
                  />
                }
              />
              <Radio
                value="show"
                label={
                  <FormattedMessage
                    id="config.sex.SHOW"
                    defaultMessage="show"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.places" defaultMessage="Places" />
          </Text>
          <Radio.Group
            value={
              props.config.place === PlaceDisplay.HIDE
                ? 'hide'
                : props.config.place === PlaceDisplay.SHORT
                  ? 'short'
                  : 'full'
            }
            onChange={(val) => {
              const place =
                val === 'hide'
                  ? PlaceDisplay.HIDE
                  : val === 'short'
                    ? PlaceDisplay.SHORT
                    : PlaceDisplay.FULL;
              props.onChange({place});
            }}
          >
            <Stack gap={4}>
              <Radio
                value="hide"
                label={
                  <FormattedMessage
                    id="config.places.HIDE"
                    defaultMessage="hide"
                  />
                }
              />
              <div style={{display: 'flex', alignItems: 'center'}}>
                <Radio
                  value="short"
                  label={
                    <FormattedMessage
                      id="config.places.SHORT"
                      defaultMessage="short"
                    />
                  }
                />
                {props.config.place === PlaceDisplay.SHORT && (
                  <input
                    type="number"
                    min={1}
                    max={10}
                    style={NUMBER_INPUT_STYLE}
                    value={props.config.placeCount}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      if (n >= 1) {
                        props.onChange({placeCount: n});
                      }
                    }}
                  />
                )}
              </div>
              <Radio
                value="full"
                label={
                  <FormattedMessage
                    id="config.places.FULL"
                    defaultMessage="full"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage
              id="config.occupations"
              defaultMessage="Occupations"
            />
          </Text>
          <Radio.Group
            value={
              props.config.occupations === Occupations.SHOW ? 'show' : 'hide'
            }
            onChange={(val) =>
              props.onChange({
                occupations:
                  val === 'show' ? Occupations.SHOW : Occupations.HIDE,
              })
            }
          >
            <Stack gap={4}>
              <Radio
                value="hide"
                label={
                  <FormattedMessage
                    id="config.occupations.HIDE"
                    defaultMessage="hide"
                  />
                }
              />
              <Radio
                value="show"
                label={
                  <FormattedMessage
                    id="config.occupations.SHOW"
                    defaultMessage="show"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.titles" defaultMessage="Titles" />
          </Text>
          <Radio.Group
            value={props.config.titles === Titles.SHOW ? 'show' : 'hide'}
            onChange={(val) =>
              props.onChange({
                titles: val === 'show' ? Titles.SHOW : Titles.HIDE,
              })
            }
          >
            <Stack gap={4}>
              <Radio
                value="hide"
                label={
                  <FormattedMessage
                    id="config.titles.HIDE"
                    defaultMessage="hide"
                  />
                }
              />
              <Radio
                value="show"
                label={
                  <FormattedMessage
                    id="config.titles.SHOW"
                    defaultMessage="show"
                  />
                }
              />
            </Stack>
          </Radio.Group>
        </div>

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage
              id="config.origins"
              defaultMessage="Geographic origins"
            />
          </Text>
          <Radio.Group
            value={String(props.config.origins)}
            onChange={(val) => props.onChange({origins: Number(val)})}
          >
            <Stack gap={4}>
              <Radio
                value="0"
                label={
                  <FormattedMessage
                    id="config.origins.NONE"
                    defaultMessage="hide"
                  />
                }
              />
              <Radio
                value="1"
                label={
                  <FormattedMessage
                    id="config.origins.CITY"
                    defaultMessage="by city"
                  />
                }
              />
              <Radio
                value="2"
                label={
                  <FormattedMessage
                    id="config.origins.DEPARTMENT"
                    defaultMessage="by department"
                  />
                }
              />
            </Stack>
          </Radio.Group>
          {props.config.origins !== Origins.NONE && (
            <Checkbox
              mt={8}
              checked={props.config.originAreas}
              onChange={(e) =>
                props.onChange({originAreas: e.currentTarget.checked})
              }
              label={
                <FormattedMessage
                  id="config.origins.areas"
                  defaultMessage="background areas (hourglass view)"
                />
              }
            />
          )}
        </div>

        <GenerationLimitItem
          title={
            <FormattedMessage
              id="config.generations_up"
              defaultMessage="Generations above"
            />
          }
          limit={props.config.generationsUp}
          count={props.config.generationsUpCount}
          onChange={(generationsUp, generationsUpCount) =>
            props.onChange({generationsUp, generationsUpCount})
          }
        />

        <GenerationLimitItem
          title={
            <FormattedMessage
              id="config.generations_down"
              defaultMessage="Generations below"
            />
          }
          limit={props.config.generationsDown}
          count={props.config.generationsDownCount}
          onChange={(generationsDown, generationsDownCount) =>
            props.onChange({generationsDown, generationsDownCount})
          }
        />

        <div className="item" style={{padding: '0 15px 0 25px'}}>
          <Text className="sub-header" size="xs" fw={700} tt="uppercase" mb={4}>
            <FormattedMessage id="config.branches" defaultMessage="Branches" />
          </Text>
          <Tooltip
            position="bottom-start"
            multiline
            w={240}
            label={
              <FormattedMessage
                id="config.expand_all.tooltip"
                defaultMessage="Shows again all the branches hidden with the [-] buttons of the chart."
              />
            }
          >
            <Button
              variant="default"
              size="xs"
              disabled={!props.onExpandAll}
              onClick={() => props.onExpandAll?.()}
            >
              <FormattedMessage
                id="config.expand_all"
                defaultMessage="Expand all branches"
              />
            </Button>
          </Tooltip>
        </div>
      </Stack>
    </form>
  );
}
