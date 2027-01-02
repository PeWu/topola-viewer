import {Loader} from '@mantine/core';
import {useCallback, useState} from 'react';
import {useIntl} from 'react-intl';
import {Chart} from '../chart/chart';
import {
  downloadPdf,
  downloadPng,
  downloadSvg,
  ExportOptions,
  formatExportFooter,
  printChart,
} from '../chart/chart_export';
import {ChartType} from '../chart/chart_types';
import {ErrorMessage, ErrorPopup} from '../components/error_display';
import {LoadingIndicator} from '../components/loading_indicator';
import {ProgressPill} from '../components/progress_pill';
import {DataSourceEnum} from '../datasource/data_source';
import {DonatsoChart} from '../donatso-chart';
import {useGenealogyLoader} from '../hooks/use_genealogy_loader';
import {useGoogleDriveAuth} from '../hooks/use_google_drive_auth';
import {useUrlState} from '../hooks/use_url_state';
import {useWebMcpBridge} from '../hooks/use_webmcp_bridge';
import {GoogleAuthModal} from '../menu/google_auth_modal';
import {TopBar} from '../menu/top_bar';
import {
  ExportTimestamp,
  getFontFamilyStack,
  getGenerationsDown,
  getGenerationsUp,
} from '../sidepanel/config/config';
import {SidePanel} from '../sidepanel/side-panel';
import {analyticsEvent} from '../util/analytics';
import {IndiInfo} from '../util/gedcom_util';
import {isRemoteOriginLoadingLocalUrl} from '../util/local_url';

export enum AppState {
  INITIAL,
  LOADING,
  ERROR,
  SHOWING_CHART,
  LOADING_MORE,
}

/**
 * ViewPage is the page component that orchestrates the genealogy chart workspace.
 * It manages asynchronous data loading, configuration parameters derived from the URL,
 * chart rendering (both Topola 4 and Donatso), side panel settings, and Google Drive auth workflows.
 */
export function ViewPage() {
  // Incremented to expand all the branches collapsed in the chart.
  const [expandAllRequest, setExpandAllRequest] = useState(0);
  const intl = useIntl();

  const {
    chartType,
    standalone,
    showWikiTreeMenus,
    freezeAnimation,
    showSidePanel,
    config,
    selection: urlSelection,
    detail: urlDetail,
    onSelection,
    onDetailSelection,
    onToggleSidePanel,
    onConfigChange,
  } = useUrlState();

  const {
    state,
    loadingStatus,
    data,
    error,
    showErrorPopup,
    sourceSpec,
    updatedSelection,
    detailIndi,
    onDismissErrorPopup,
    resetLoader,
    clearData,
    setLoadingStatus,
    displayErrorPopup,
  } = useGenealogyLoader({
    intl,
    urlSelection,
    urlDetail,
    onAuthError: useCallback((fileId) => {
      triggerAuthError(fileId);
    }, []),
  });

  const {
    showAuthModal,
    failedFileId,
    hasGoogleToken,
    setHasGoogleToken,
    onGoogleSignOut,
    triggerAuthError,
    onAuthSuccess,
    onCancel,
  } = useGoogleDriveAuth({
    onSignOut: clearData,
    onAuthSuccess: resetLoader,
  });

  useWebMcpBridge(data, detailIndi, onSelection);

  function getExportOptions(): ExportOptions | undefined {
    if (config.exportTimestamp !== ExportTimestamp.SHOW) {
      return undefined;
    }
    return {
      footerText: formatExportFooter(intl, {head: data?.gedcom.head}),
      fontFamily: getFontFamilyStack(config.fontFamily),
    };
  }

  function onPrint() {
    analyticsEvent('print');
    void printChart(getExportOptions());
  }

  async function onDownloadPdf() {
    analyticsEvent('download_pdf');
    try {
      await downloadPdf(getExportOptions());
    } catch (_e) {
      displayErrorPopup(
        intl.formatMessage({
          id: 'error.failed_pdf',
          defaultMessage:
            'Failed to generate PDF file.' +
            ' Please try with a smaller diagram or download an SVG file.',
        }),
      );
    }
  }

  async function onDownloadPng() {
    analyticsEvent('download_png');
    try {
      await downloadPng(getExportOptions());
    } catch (_e) {
      displayErrorPopup(
        intl.formatMessage({
          id: 'error.failed_png',
          defaultMessage:
            'Failed to generate PNG file.' +
            ' Please try with a smaller diagram or download an SVG file.',
        }),
      );
    }
  }

  function onDownloadSvg() {
    analyticsEvent('download_svg');
    void downloadSvg(getExportOptions());
  }

  function renderChart(selection: IndiInfo) {
    if (!data) {
      return null;
    }
    if (chartType === ChartType.Donatso) {
      return (
        <DonatsoChart
          data={data.chartData}
          selection={selection}
          onSelection={onSelection}
          onFirstRender={() => setLoadingStatus('')}
        />
      );
    }
    return (
      <Chart
        data={data.chartData}
        selection={selection}
        chartType={chartType}
        onSelection={onSelection}
        onDetailSelection={onDetailSelection}
        freezeAnimation={freezeAnimation}
        colors={config.color}
        colorTarget={config.colorTarget}
        fontFamily={config.fontFamily}
        hideIds={config.id}
        hideSex={config.sex}
        occupations={config.occupations}
        titles={config.titles}
        placeDisplay={config.place}
        placeCount={config.placeCount}
        generationsUp={getGenerationsUp(config)}
        generationsDown={getGenerationsDown(config)}
        expandAllRequest={expandAllRequest}
        onFirstRender={() => setLoadingStatus('')}
      />
    );
  }

  const localNetworkUrl =
    sourceSpec?.source === DataSourceEnum.GEDCOM_URL &&
    isRemoteOriginLoadingLocalUrl(sourceSpec.url, sourceSpec.handleCors)
      ? sourceSpec.url
      : undefined;

  function renderMainArea() {
    switch (state) {
      case AppState.SHOWING_CHART:
      case AppState.LOADING_MORE: {
        if (!data || !updatedSelection) {
          return null;
        }
        const selection = updatedSelection;
        return (
          <div id="content" data-testid="content">
            <ErrorPopup
              open={showErrorPopup}
              message={error}
              onDismiss={onDismissErrorPopup}
            />
            {state === AppState.LOADING_MORE ? (
              <Loader size="sm" className="loading-more" />
            ) : null}
            <div className="pushable">
              <SidePanel
                data={data}
                selectedIndiId={detailIndi || selection.id}
                config={config}
                expanded={showSidePanel}
                onToggle={onToggleSidePanel}
                onConfigChange={onConfigChange}
                onExpandAll={
                  chartType !== ChartType.Fancy &&
                  chartType !== ChartType.Donatso
                    ? () => setExpandAllRequest((n) => n + 1)
                    : undefined
                }
              />
              <div className="pusher">{renderChart(selection)}</div>
            </div>
          </div>
        );
      }

      case AppState.ERROR:
        return (
          <ErrorMessage
            message={error || 'Unknown error'}
            onRetry={localNetworkUrl ? resetLoader : undefined}
          />
        );

      case AppState.INITIAL:
      case AppState.LOADING:
        return (
          <LoadingIndicator
            localNetworkUrl={
              state === AppState.LOADING ? localNetworkUrl : undefined
            }
          />
        );
    }
  }

  return (
    <>
      <ProgressPill loadingStatus={loadingStatus} state={state} />
      <TopBar
        data={data?.chartData}
        allowAllRelativesChart={sourceSpec?.source !== DataSourceEnum.WIKITREE}
        allowPrintAndDownload={chartType !== ChartType.Donatso}
        showingChart={
          state === AppState.SHOWING_CHART || state === AppState.LOADING_MORE
        }
        standalone={standalone}
        eventHandlers={{
          onSelection,
          onPrint,
          onDownloadPdf,
          onDownloadPng,
          onDownloadSvg,
        }}
        showWikiTreeMenus={
          sourceSpec?.source === DataSourceEnum.WIKITREE && showWikiTreeMenus
        }
        hasGoogleToken={hasGoogleToken}
        onGoogleSignOut={onGoogleSignOut}
        onGoogleTokenAcquired={() => setHasGoogleToken(true)}
      />
      {renderMainArea()}
      {showAuthModal && failedFileId && (
        <GoogleAuthModal
          failedFileId={failedFileId}
          onAuthSuccess={onAuthSuccess}
          onCancel={onCancel}
        />
      )}
    </>
  );
}
