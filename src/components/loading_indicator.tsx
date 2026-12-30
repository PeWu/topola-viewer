import {Alert, Center, Loader, Stack} from '@mantine/core';
import {useEffect, useState} from 'react';
import {FormattedMessage} from 'react-intl';
import {
  getLocalNetworkPermissionState,
  getUrlAddressSpace,
} from '../util/local_url';

const HINT_DELAY_MS = 300;

export interface LoadingIndicatorProps {
  /** Direct local/loopback URL currently being fetched from a less-private origin. */
  localNetworkUrl?: string;
}

/**
 * Centered loading spinner shown while genealogy data is being fetched.
 * When fetching directly from a local/loopback server (e.g. Gramps) from a
 * public origin, displays a heads-up explaining the browser's local-network
 * permission prompt.
 */
export function LoadingIndicator({localNetworkUrl}: LoadingIndicatorProps) {
  const [showLocalHint, setShowLocalHint] = useState(false);

  useEffect(() => {
    if (!localNetworkUrl) {
      setShowLocalHint(false);
      return;
    }

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const targetSpace = getUrlAddressSpace(localNetworkUrl);

    void getLocalNetworkPermissionState(targetSpace).then((permissionState) => {
      if (cancelled) {
        return;
      }
      if (permissionState === 'prompt') {
        setShowLocalHint(true);
      } else if (permissionState === undefined) {
        // Browser does not expose LNA permission state; delay briefly so fast
        // loads without a prompt do not flash the notice.
        timerId = setTimeout(() => {
          if (!cancelled) {
            setShowLocalHint(true);
          }
        }, HINT_DELAY_MS);
      }
    });

    return () => {
      cancelled = true;
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    };
  }, [localNetworkUrl]);

  return (
    <Center style={{height: '100%'}}>
      <Stack align="center" gap="lg" p="md" maw={520}>
        <Loader size="xl" />
        {showLocalHint && (
          <Alert
            color="blue"
            variant="light"
            data-testid="local-network-hint"
            title={
              <FormattedMessage
                id="loading.local_network_title"
                defaultMessage="Loading data from your computer"
              />
            }
          >
            <FormattedMessage
              id="loading.local_network_hint"
              defaultMessage={
                'Your browser may ask for permission to access other apps and' +
                ' services on this device. This is expected — click Allow so' +
                ' Topola can read your tree directly from your local' +
                ' application (such as Gramps) without uploading your data to' +
                ' any server.'
              }
            />
          </Alert>
        )}
      </Stack>
    </Center>
  );
}
