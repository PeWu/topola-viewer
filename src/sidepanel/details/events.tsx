import {Text} from '@mantine/core';
import flatMap from 'array.prototype.flatmap';
import {GedcomEntry} from 'parse-gedcom';
import {IntlShape, useIntl} from 'react-intl';
import {parseGedcomDate} from 'topola/gedcom';
import {DateOrRange} from 'topola/model';
import {calcAge} from '../../util/age_util';
import {compareDates, formatDateOrRange} from '../../util/date_util';
import {
  dereference,
  GedcomData,
  getData,
  getFileName,
  getImageFileEntry,
  getNonImageFileEntry,
  mapToSource,
  pointerToId,
  resolveDate,
  resolveFileUrl,
  resolveType,
  Source,
} from '../../util/gedcom_util';
import {FileEntry} from './additional-files';
import {EventExtras, Image} from './event-extras';
import {PersonLink} from './person-link';
import {TranslatedTag} from './translated-tag';

interface Props {
  gedcom: GedcomData;
  indi: string;
  entries: GedcomEntry[];
  images?: Map<string, string>;
  imageBaseUrl?: string;
}

interface EventData {
  tag: string;
  type?: string;
  date?: DateOrRange;
  age?: string;
  personLink?: GedcomEntry;
  place?: string[];
  images?: Image[];
  files?: FileEntry[];
  notes?: string[][];
  sources?: Source[];
  indi: string;
}

const BIRTH_EVENT_TAGS = ['BIRT'];
const INDI_EVENT_TAGS = [
  'ADOP',
  'BAPM',
  'BARM',
  'BASM',
  'BLES',
  'CENS',
  'CHR',
  'CHRA',
  'CONF',
  'EDUC',
  'EMIG',
  'EVEN',
  'FAMS',
  'FCOM',
  'GRAD',
  'IMMI',
  'NATU',
  'ORDN',
  'OCCU',
  'PROP',
  'RESI',
  'RETI',
  'WILL',
  '_DEG',
  '_ELEC',
  '_MDCL',
  '_MILT',
];

const FAMILY_EVENT_TAGS = [
  'ANUL',
  'CENS',
  'DIV',
  'DIVF',
  'ENGA',
  'EVEN',
  'MARB',
  'MARC',
  'MARL',
  'MARR',
  'MARS',
];
const LIFE_EVENT_TAGS = [...INDI_EVENT_TAGS, ...FAMILY_EVENT_TAGS];
const DEATH_EVENT_TAGS = ['DEAT'];
const AFTER_DEATH_EVENT_TAGS = ['BURI', 'CREM', 'PROB'];
const SORTED_EVENT_TYPE_GROUPS = [
  BIRTH_EVENT_TAGS,
  LIFE_EVENT_TAGS,
  DEATH_EVENT_TAGS,
  AFTER_DEATH_EVENT_TAGS,
];

export const ALL_SUPPORTED_EVENT_TYPES = [
  ...BIRTH_EVENT_TAGS,
  ...LIFE_EVENT_TAGS,
  ...DEATH_EVENT_TAGS,
  ...AFTER_DEATH_EVENT_TAGS,
];

function EventHeader(props: {event: EventData}) {
  const intl = useIntl();
  return (
    <div className="item-header">
      <Text
        span
        className="header"
        fw={700}
        style={{
          fontSize: '15px',
          lineHeight: 1.2857,
          color: 'rgba(0, 0, 0, 0.87)',
        }}
      >
        <TranslatedTag tag={getEventTitle(props.event)} />
      </Text>
      {props.event.date ? (
        <Text
          span
          className="header sub"
          fw={700}
          style={{
            fontSize: '12px',
            lineHeight: 1.2,
            color: 'rgba(0, 0, 0, 0.87)',
            textAlign: 'right',
          }}
        >
          {formatDateOrRange(props.event.date, intl)}
        </Text>
      ) : null}
    </div>
  );
}

function getEventTitle(event: EventData) {
  if (event.tag === 'EVEN' && event.type) {
    return event.type;
  }
  return event.tag;
}

function getSpouse(indi: string, familyEntry: GedcomEntry, gedcom: GedcomData) {
  const spouseReference = familyEntry.tree
    .filter((familySubEntry) => ['WIFE', 'HUSB'].includes(familySubEntry.tag))
    .find((familySubEntry) => pointerToId(familySubEntry.data) !== indi);

  if (!spouseReference) {
    return undefined;
  }
  return dereference(spouseReference, gedcom, (gedcom) => gedcom.indis);
}

function getAge(
  eventEntry: GedcomEntry,
  indi: string,
  gedcom: GedcomData,
  intl: IntlShape,
): string | undefined {
  if (!DEATH_EVENT_TAGS.includes(eventEntry.tag)) {
    return undefined;
  }
  const deathDate = resolveDate(eventEntry);

  const birthDate = gedcom.indis[indi].tree
    .filter((indiSubEntry) => BIRTH_EVENT_TAGS.includes(indiSubEntry.tag))
    .map((birthEvent) => resolveDate(birthEvent))
    .find((topolaDate) => topolaDate);

  if (!birthDate || !deathDate) {
    return undefined;
  }
  return calcAge(birthDate?.data, deathDate?.data, intl);
}

function eventPlace(entry: GedcomEntry) {
  const place = entry.tree.find((subEntry) => subEntry.tag === 'PLAC');
  return place?.data ? getData(place) : undefined;
}

function eventImages(
  entry: GedcomEntry,
  gedcom: GedcomData,
  images?: Map<string, string>,
  imageBaseUrl?: string,
): Image[] {
  const result: Image[] = [];
  entry.tree
    .filter((subEntry) => 'OBJE' === subEntry.tag)
    .forEach((objectEntryReference) => {
      const objectEntry = dereference(
        objectEntryReference,
        gedcom,
        (gedcom) => gedcom.other,
      );
      const fileEntry = getImageFileEntry(objectEntry);
      if (fileEntry) {
        result.push({
          url: resolveFileUrl(fileEntry.data, images, imageBaseUrl),
          filename: getFileName(fileEntry) || '',
        });
      }
    });
  return result;
}

function eventFiles(
  entry: GedcomEntry,
  gedcom: GedcomData,
  images?: Map<string, string>,
  imageBaseUrl?: string,
): FileEntry[] {
  const result: FileEntry[] = [];
  entry.tree
    .filter((subEntry) => 'OBJE' === subEntry.tag)
    .forEach((objectEntryReference) => {
      const objectEntry = dereference(
        objectEntryReference,
        gedcom,
        (gedcom) => gedcom.other,
      );
      const fileEntry = getNonImageFileEntry(objectEntry);
      if (fileEntry) {
        result.push({
          url: resolveFileUrl(fileEntry.data, images, imageBaseUrl),
          filename: getFileName(fileEntry),
          titl: objectEntry.tree.find((entry) => entry.tag === 'TITL')?.data,
        });
      }
    });
  return result;
}

function eventSources(entry: GedcomEntry, gedcom: GedcomData): Source[] {
  return entry.tree
    .filter((subEntry) => 'SOUR' === subEntry.tag)
    .map((sourceEntryReference) => mapToSource(sourceEntryReference, gedcom));
}

function eventNotes(entry: GedcomEntry, gedcom: GedcomData): string[][] {
  const externalNotes = entry.tree
    .filter((subEntry) => subEntry.tag === 'NOTE')
    .map((note) => dereference(note, gedcom, (gedcom) => gedcom.other));

  //for generic 'EVEN' tag 'TYPE is mandatory and is part of the header, for other types it can be worth it to display it as a note
  const type =
    entry.tag !== 'EVEN'
      ? entry.tree.filter((subEntry) => subEntry.tag === 'TYPE')
      : [];

  //entry.data contains event description, so it's also displayed in notes section
  return (
    [entry, ...type, ...externalNotes]
      .filter((entry) => !!entry.data)
      /* In Gedcom 'Y' only indicates event occurred, but it doesn't contain any valuable information
      like place, date or description, so it should be omitted when fetching entry data. */
      .filter((entry) => entry.data !== 'Y')
      .map((note) => getData(note))
  );
}

function toEvent(
  entry: GedcomEntry,
  gedcom: GedcomData,
  indi: string,
  intl: IntlShape,
  images?: Map<string, string>,
  imageBaseUrl?: string,
): EventData[] {
  if (entry.tag === 'FAMS') {
    return toFamilyEvents(entry, gedcom, indi, images, imageBaseUrl);
  }
  return toIndiEvent(entry, gedcom, indi, intl, images, imageBaseUrl);
}

function toIndiEvent(
  entry: GedcomEntry,
  gedcom: GedcomData,
  indi: string,
  intl: IntlShape,
  images?: Map<string, string>,
  imageBaseUrl?: string,
): EventData[] {
  const date = resolveDate(entry) || null;
  return [
    {
      tag: entry.tag,
      date: date ? parseGedcomDate(date.data) : undefined,
      type: resolveType(entry),
      age: getAge(entry, indi, gedcom, intl),
      place: eventPlace(entry),
      images: eventImages(entry, gedcom, images, imageBaseUrl),
      files: eventFiles(entry, gedcom, images, imageBaseUrl),
      notes: eventNotes(entry, gedcom),
      sources: eventSources(entry, gedcom),
      indi: indi,
    },
  ];
}

function toFamilyEvents(
  entry: GedcomEntry,
  gedcom: GedcomData,
  indi: string,
  images?: Map<string, string>,
  imageBaseUrl?: string,
): EventData[] {
  const family = dereference(entry, gedcom, (gedcom) => gedcom.fams);
  return flatMap(FAMILY_EVENT_TAGS, (tag) =>
    family.tree.filter((entry) => entry.tag === tag),
  ).map((familyEvent) => {
    const date = resolveDate(familyEvent) || null;
    return {
      tag: familyEvent.tag,
      date: date ? parseGedcomDate(date.data) : undefined,
      type: resolveType(familyEvent),
      personLink: getSpouse(indi, family, gedcom),
      place: eventPlace(familyEvent),
      images: eventImages(familyEvent, gedcom, images, imageBaseUrl),
      files: eventFiles(familyEvent, gedcom, images, imageBaseUrl),
      notes: eventNotes(familyEvent, gedcom),
      sources: eventSources(familyEvent, gedcom),
      indi: indi,
    };
  });
}

function Event(props: {event: EventData}) {
  return (
    <div className="item">
      <div className="content">
        <EventHeader event={props.event} />
        {!!props.event.age && (
          <div
            style={{
              fontSize: '14px',
              lineHeight: 1,
              color: 'rgba(0, 0, 0, 0.6)',
              margin: '0 0 7px 0',
            }}
          >
            {props.event.age}
          </div>
        )}
        {!!props.event.personLink && (
          <PersonLink person={props.event.personLink} />
        )}
        {!!props.event.place && (
          <div
            style={{
              fontSize: '14px',
              lineHeight: 1.4285,
              color: 'rgba(0, 0, 0, 0.87)',
            }}
          >
            {props.event.place}
          </div>
        )}
        <EventExtras
          images={props.event.images}
          notes={props.event.notes}
          sources={props.event.sources}
          indi={props.event.indi}
          files={props.event.files}
        />
      </div>
    </div>
  );
}

export function Events(props: Props) {
  const intl = useIntl();

  const events = flatMap(SORTED_EVENT_TYPE_GROUPS, (eventTypeGroup) =>
    props.entries
      .filter((entry) => eventTypeGroup.includes(entry.tag))
      .map((eventEntry) =>
        toEvent(
          eventEntry,
          props.gedcom,
          props.indi,
          intl,
          props.images,
          props.imageBaseUrl,
        ),
      )
      .flatMap((events) => events)
      .sort((event1, event2) => compareDates(event1.date, event2.date)),
  );
  if (events.length) {
    return (
      <>
        {events.map((event, index) => (
          <Event event={event} key={index} />
        ))}
      </>
    );
  }
  return null;
}
