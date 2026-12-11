# Translations

This directory contains translation files for the Topola Viewer application.
These files are used to support multiple languages in the user interface.

## Files

Each file in this directory corresponds to a specific language and contains a
JSON object with translation keys and their corresponding localized strings.

- [bg.json](bg.json): Bulgarian translations.
- [cs.json](cs.json): Czech translations.
- [de.json](de.json): German translations.
- [es.json](es.json): Spanish translations.
- [fi.json](fi.json): Finnish translations.
- [fr.json](fr.json): French translations.
- [hu.json](hu.json): Hungarian translations.
- [it.json](it.json): Italian translations.
- [nl.json](nl.json): Dutch translations.
- [pl.json](pl.json): Polish translations.
- [pt.json](pt.json): Portuguese translations.
- [ru.json](ru.json): Russian translations.
- [sv.json](sv.json): Swedish translations.
- [uk.json](uk.json): Ukrainian translations.

## Usage

These files are loaded by the internationalization (i18n) framework used in the
project to display the UI in the user's preferred language. English strings are
used as defaults directly in the source code. The translation json files are
loaded in [../util/locale.ts](../util/locale.ts).
