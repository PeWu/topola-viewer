import '@fontsource/lato/400-italic.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700-italic.css';
import '@fontsource/lato/700.css';
import '@fontsource/montserrat/400-italic.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/700.css';
import {createTheme, MantineProvider} from '@mantine/core';
import '@mantine/core/styles.css';
import 'canvas-toBlob';
import {detect} from 'detect-browser';
import {useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {IntlProvider} from 'react-intl';
import {HashRouter as Router, useLocation} from 'react-router';
import {App} from './app';
import './index.css';
import {getMessagesForLanguage, resolveLanguage} from './util/locale';
import {MediaContextProvider, mediaStyles} from './util/media';

const theme = createTheme({
  fontFamily: "Lato, 'Helvetica Neue', Arial, Helvetica, sans-serif",
  headings: {
    fontFamily: "Lato, 'Helvetica Neue', Arial, Helvetica, sans-serif",
  },
});

function LocalizedApp() {
  const location = useLocation();
  const language = resolveLanguage({
    hashSearch: location.search,
    windowSearch: typeof window !== 'undefined' ? window.location.search : '',
    navigatorLanguage:
      typeof navigator !== 'undefined' ? navigator.language : undefined,
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <IntlProvider locale={language} messages={getMessagesForLanguage(language)}>
      <App />
    </IntlProvider>
  );
}

const browser = detect();

// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const container = document.getElementById('root')!;
const root = createRoot(container);

if (browser && browser.name === 'ie') {
  root.render(
    <p>
      Topola Genealogy Viewer does not support Internet Explorer. Please try a
      different (modern) browser.
    </p>,
  );
} else {
  root.render(
    <MediaContextProvider>
      <style>{mediaStyles}</style>
      <MantineProvider theme={theme}>
        <Router>
          <LocalizedApp />
        </Router>
      </MantineProvider>
    </MediaContextProvider>,
  );
}
