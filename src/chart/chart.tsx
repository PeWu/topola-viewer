import {useEffect, useMemo, useRef} from 'react';
import {useIntl} from 'react-intl';
import {Origins, PlaceDisplay} from '../sidepanel/config/config';
import {Media} from '../util/media';
import {groupByOrigin} from '../util/origin_util';
import {DEFAULT_PLACE_DISPLAY_COUNT, shortenPlace} from '../util/place_util';
import {usePrevious} from '../util/previous-hook';
import {ChartProps} from './chart_types';
import {ChartWrapper, ZOOM_FACTOR} from './chart_wrapper';

export function Chart(props: ChartProps) {
  const chartWrapper = useRef(new ChartWrapper());
  const prevProps = usePrevious(props);
  const intl = useIntl();
  const prevLocale = usePrevious(intl.locale);

  const placeDisplay = props.placeDisplay ?? PlaceDisplay.FULL;
  const placeCount = props.placeCount ?? DEFAULT_PLACE_DISPLAY_COUNT;

  const processedData = useMemo(() => {
    if (placeDisplay === PlaceDisplay.FULL) {
      return props.data;
    }
    return {
      ...props.data,
      indis: props.data.indis.map((indi) => ({
        ...indi,
        birth: indi.birth
          ? {
              ...indi.birth,
              place: shortenPlace(indi.birth.place, placeDisplay, placeCount),
            }
          : undefined,
        death: indi.death
          ? {
              ...indi.death,
              place: shortenPlace(indi.death.place, placeDisplay, placeCount),
            }
          : undefined,
      })),
      fams: props.data.fams.map((fam) => ({
        ...fam,
        marriage: fam.marriage
          ? {
              ...fam.marriage,
              place: shortenPlace(fam.marriage.place, placeDisplay, placeCount),
            }
          : undefined,
      })),
    };
  }, [props.data, placeDisplay, placeCount]);

  // From the full places, whatever the chart displays of them.
  const origins = props.origins ?? Origins.NONE;
  const originGroups = useMemo(
    () =>
      origins === Origins.NONE
        ? undefined
        : groupByOrigin(props.data.indis, origins),
    [props.data, origins],
  );

  useEffect(() => {
    const wrapper = chartWrapper.current;
    return () => {
      wrapper.dispose();
    };
  }, []);

  useEffect(() => {
    const propsWithProcessedData: ChartProps = {
      ...props,
      data: processedData,
      originGroups,
    };
    if (prevProps) {
      // Collapsed branches are kept when settings change, but not when
      // expanding all branches or loading another tree.
      const expandAllChanged =
        props.expandAllRequest !== prevProps.expandAllRequest;
      if (expandAllChanged || props.data !== prevProps.data) {
        chartWrapper.current.expandAll();
      }
      const initialRender =
        props.data !== prevProps.data ||
        props.chartType !== prevProps.chartType ||
        props.colors !== prevProps.colors ||
        props.colorTarget !== prevProps.colorTarget ||
        props.fontFamily !== prevProps.fontFamily ||
        props.hideIds !== prevProps.hideIds ||
        props.hideSex !== prevProps.hideSex ||
        props.occupations !== prevProps.occupations ||
        props.titles !== prevProps.titles ||
        props.placeDisplay !== prevProps.placeDisplay ||
        props.placeCount !== prevProps.placeCount ||
        props.origins !== prevProps.origins ||
        props.originAreas !== prevProps.originAreas ||
        intl.locale !== prevLocale;
      const limitsChanged =
        props.generationsUp !== prevProps.generationsUp ||
        props.generationsDown !== prevProps.generationsDown;
      const resetPosition =
        props.chartType !== prevProps.chartType ||
        props.data !== prevProps.data ||
        props.selection.id !== prevProps.selection.id ||
        props.selection.generation !== prevProps.selection.generation ||
        limitsChanged ||
        expandAllChanged;
      chartWrapper.current.renderChart(propsWithProcessedData, intl, {
        initialRender,
        resetPosition,
        limitsChanged,
        expandAll: expandAllChanged,
      });
    } else {
      chartWrapper.current.renderChart(propsWithProcessedData, intl, {
        initialRender: true,
        resetPosition: true,
      });
      // Clear the loading pill now that the chart SVG is in the DOM.
      props.onFirstRender?.();
    }
  });

  return (
    <div id="svgContainer">
      <Media greaterThanOrEqual="large" className="zoom">
        <button
          className="zoom-in"
          onClick={() => chartWrapper.current.zoom(ZOOM_FACTOR)}
        >
          +
        </button>
        <button
          className="zoom-out"
          onClick={() => chartWrapper.current.zoom(1 / ZOOM_FACTOR)}
        >
          −
        </button>
      </Media>
      <svg id="chartSvg">
        <g id="chart" data-testid="chart" />
      </svg>
    </div>
  );
}
