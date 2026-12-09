import {CloseButton} from '@mantine/core';
import {useState} from 'react';
import {FormattedMessage, useIntl} from 'react-intl';
import {useLocation} from 'react-router';
import {getV3Url, V3_RELATIVE_PATH} from './v4_banner_url';

const DISMISSED_STORAGE_KEY = 'topola_v4_banner_dismissed';

function isBannerDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistBannerDismissed(): void {
  try {
    window.localStorage.setItem(DISMISSED_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage errors (e.g. private browsing / restricted iframes).
  }
}

export interface V4BannerProps {
  /** Only show in standalone viewer mode (hidden in embedded/static deployments). */
  standalone: boolean;
}

/**
 * Dismissible notice banner letting users switch back to the classic v3 viewer
 * if they encounter an issue in v4.
 */
export function V4Banner({standalone}: V4BannerProps) {
  const intl = useIntl();
  // Subscribe to React Router location changes so the v3 link stays in sync
  // with the current hash route.
  useLocation();
  const [dismissed, setDismissed] = useState(isBannerDismissed);

  if (!standalone || dismissed) {
    return null;
  }

  const v3Url =
    typeof window !== 'undefined'
      ? getV3Url(window.location.href)
      : V3_RELATIVE_PATH;

  function onDismiss() {
    persistBannerDismissed();
    setDismissed(true);
  }

  return (
    <div
      className="v4-banner"
      data-testid="v4-banner"
      role="status"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '6px 12px',
        backgroundColor: '#e7f5ff',
        borderBottom: '1px solid #a5d8ff',
        color: '#1864ab',
        fontSize: 13,
        lineHeight: 1.4,
        flexShrink: 0,
        zIndex: 100,
      }}
    >
      <span style={{flex: 1, textAlign: 'center'}}>
        <FormattedMessage
          id="banner.v4_notice"
          defaultMessage="You're using the new Topola 4 viewer. If you run into any issues, {link}."
          values={{
            link: (
              <a
                key="v3-link"
                href={v3Url}
                style={{
                  color: 'inherit',
                  fontWeight: 600,
                  textDecoration: 'underline',
                }}
              >
                <FormattedMessage
                  id="banner.switch_to_v3"
                  defaultMessage="switch to the previous version (v3)"
                />
              </a>
            ),
          }}
        />
      </span>
      <CloseButton
        size="sm"
        onClick={onDismiss}
        style={{color: '#1864ab', flexShrink: 0}}
        aria-label={intl.formatMessage({
          id: 'banner.dismiss',
          defaultMessage: 'Dismiss banner',
        })}
      />
    </div>
  );
}
