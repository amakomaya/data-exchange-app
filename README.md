<img src="docs/images/icon.png" alt="HMIS Report" width="72" align="right" />

# HMIS Report

DHIS2 app that sends a facility's monthly aggregate report from this (local) DHIS2 to HMIS (https://hmis.gov.np/hmis). Developed by Aamako Maya Apps Pvt. Ltd.

**User guide with screenshots: [docs/about.md](docs/about.md)**

## Workflow

1. **Sign in to HMIS** with the facility's HMIS username and password (kept for the browser tab only).
2. **Facility** (remembered) and **Month** (defaults to the last completed Nepali month) are preselected.
3. Data sets are grouped into **Not sent** and **Sent** (with the date sent), with a progress bar for the month. The first unsent one opens automatically, showing the HMIS form filled with local values (filled cells in green).
4. **Confirm and Send** posts the values to HMIS and marks the data set complete; **Next** jumps to the next unsent data set.

## Configuration on the local DHIS2

| What                                                      | Where                                                                                   |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Data sets offered                                         | dataStore `hmisreport/enabled_dataset` → `{ "enabled_dataset": ["<HMIS dataSet id>"] }` |
| HMIS data set an indicator / program indicator belongs to | attribute `q1EFKOJOh6C`                                                                 |
| HMIS data element it fills                                | attribute `b8KbU93phhz`                                                                 |
| HMIS category option combo                                | the indicator's _aggregate export category option combo_                                |
| Facility                                                  | organisation unit **code** = HMIS org unit code                                         |
| OPD (`JduJyrFWhhJ`) age/sex counts                        | SQL view `MqE87cFhgmG` (see `src/hmis/constants.js`)                                    |

HMIS must allow CORS from the local DHIS2 origin.

## Development

```sh
yarn install
yarn start   # dev server
yarn test    # unit tests (mapping + Nepali periods)
yarn build   # build/bundle/hmis-report-<version>.zip, install via App Management
```

Code: `src/hmis/` (API, mapping, Nepali months) and `src/components/` (login + report screens).
