import {ModelData} from 'topola/model';
import {ColorTarget} from 'topola/toolkit';
import {
  AllowedFont,
  ChartColors,
  Ids,
  Occupations,
  Origins,
  PlaceDisplay,
  Sex,
  Titles,
} from '../sidepanel/config/config';
import {IndiInfo} from '../util/gedcom_util';
import {OriginGroups} from '../util/origin_util';

export type {IndiInfo};

/** Supported chart types. */
export enum ChartType {
  Hourglass,
  Relatives,
  Donatso,
  Fancy,
  Transit,
}

export interface ChartProps {
  data: ModelData;
  selection: IndiInfo;
  chartType: ChartType;
  onSelection: (indiInfo: IndiInfo) => void;
  onDetailSelection: (indiInfo: IndiInfo) => void;
  freezeAnimation?: boolean;
  colors?: ChartColors;
  colorTarget?: ColorTarget;
  fontFamily?: AllowedFont;
  hideIds?: Ids;
  hideSex?: Sex;
  occupations?: Occupations;
  titles?: Titles;
  placeDisplay?: PlaceDisplay;
  placeCount?: number;
  origins?: Origins;
  /** Whether origins are drawn as areas, in the hourglass chart. */
  originAreas?: boolean;
  /** People grouped as `origins` tells, set by the `Chart` component. */
  originGroups?: OriginGroups;
  /** Generations shown above the selected person (undefined: all). */
  generationsUp?: number;
  /** Generations shown below the selected person (undefined: all). */
  generationsDown?: number;
  /** Incremented to expand all the branches collapsed with [-] buttons. */
  expandAllRequest?: number;
  /** Called once after the initial layout and SVG render completes. */
  onFirstRender?: () => void;
}
