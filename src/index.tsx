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
import {createRoot} from 'react-dom/client';
import {IntlProvider} from 'react-intl';
import {HashRouter as Router} from 'react-router';
import {App} from './app';
import './index.css';

import messages_bg from './translations/bg.json';
import messages_cs from './translations/cs.json';
import messages_de from './translations/de.json';
import messages_es from './translations/es.json';
import messages_fi from './translations/fi.json';
import messages_fr from './translations/fr.json';
import messages_hu from './translations/hu.json';
import messages_it from './translations/it.json';
import messages_nl from './translations/nl.json';
import messages_pl from './translations/pl.json';
import messages_pt from './translations/pt.json';
import messages_ru from './translations/ru.json';
import messages_sv from './translations/sv.json';
import messages_uk from './translations/uk.json';
import {MediaContextProvider, mediaStyles} from './util/media';

const theme = createTheme({
  fontFamily: "Lato, 'Helvetica Neue', Arial, Helvetica, sans-serif",
  headings: {
    fontFamily: "Lato, 'Helvetica Neue', Arial, Helvetica, sans-serif",
  },
});

const messages: {[language: string]: {[message_id: string]: string}} = {
  bg: messages_bg,
  cs: messages_cs,
  de: messages_de,
  es: messages_es,
  fi: messages_fi,
  fr: messages_fr,
  hu: messages_hu,
  it: messages_it,
  nl: messages_nl,
  pl: messages_pl,
  pt: messages_pt,
  ru: messages_ru,
  sv: messages_sv,
  uk: messages_uk,
};
const language = navigator.language && navigator.language.split(/[-_]/)[0];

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
    <IntlProvider locale={language} messages={messages[language]}>
      <MediaContextProvider>
        <style>{mediaStyles}</style>
        <MantineProvider theme={theme}>
          <Router>
            <App />
          </Router>
        </MantineProvider>
      </MediaContextProvider>
    </IntlProvider>,
  );
}
