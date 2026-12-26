<img src="images/icon.png" alt="HMIS Report icon" width="96" align="right" />

# About HMIS Report

**HMIS Report** is a DHIS2 app that sends a health facility's monthly aggregate reports from the local DHIS2 (for example _ehmis.gokarneshwormun.gov.np_) to the national HMIS at **https://hmis.gov.np/hmis**, in a couple of clicks per data set.

The facility records services in the local DHIS2 (tracker programs, aggregate data). The app calculates the HMIS monthly values from that data, shows them inside the official HMIS form so you can check them, and posts them to HMIS when you confirm.

Developed by **Aamako Maya Apps Pvt. Ltd.**

---

## 1. Sign in to HMIS

<img src="images/login.jpg" alt="Sign in to HMIS" width="420" />

-   Open **HMIS Report** from the DHIS2 app menu.
-   Enter the facility's **HMIS username and password** (the account you use on hmis.gov.np) and press **Sign in**.
-   The username is remembered. The sign-in is kept only for the current browser tab; closing the tab or pressing **Sign out** forgets it.

## 2. Report screen

![Report screen](images/report.jpg)

| Area                | What it shows                                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Facility**        | The health facilities under your DHIS2 user that have an HMIS code. The last one you used is selected.                        |
| **Month**           | Nepali months (e.g. _Mangsir 2083_). The last completed month is selected.                                                    |
| **Progress**        | `5 / 22 data sets sent for Mangsir 2083`, with a progress bar.                                                                |
| **Not sent / Sent** | Every HMIS data set enabled for reporting. Grey dot = not sent yet; green dot = already sent, with the date it was sent (BS). |
| **Report card**     | The selected data set: facility, month, number of values, and a **Not sent** / **Sent** tag.                                  |
| **Data box**        | The official HMIS form filled with your values. Filled cells are **green**, empty cells are grey. The form is read-only.      |

## 3. Confirm and Send

1. The first **not sent** data set opens automatically.
2. Check the numbers in the form.
3. Press **Confirm and Send**. The values are posted to HMIS and the data set is marked **complete** for that month.
4. The result is shown (imported / updated / ignored). The data set moves to **Sent**, and **Next** opens the next unsent data set.

If a data set was already sent, the button says **Send again**; sending again updates the values in HMIS.

On screen, a Nepali hint repeats the status: _यो महिनाको डाटा हाल सम्म पठाइएको छैन ।_ (not sent yet), or _… मिति २०८३-०८-२० मा पठाईसकेको छ ।_ (already sent on that date).

## 4. Messages you may see

| Message                                             | Meaning / what to do                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| _Invalid HMIS username or password._                | Check the HMIS account details.                                           |
| _Could not reach HMIS (hmis.gov.np)._               | Internet problem or HMIS is down. Try again later.                        |
| _Facility code … was not found in HMIS._            | The organisation unit code in DHIS2 must equal the facility code in HMIS. |
| _None of your organisation units has an HMIS code._ | Ask the administrator to assign you to a facility that has a code.        |
| _No data found for (month)._                        | Nothing was recorded for this data set in that month.                     |
| _HMIS import: WARNING_ with a list                  | HMIS rejected some values; the list says which.                           |

---

## How the values are calculated

-   **Indicators and program indicators** are linked to HMIS through two attributes:
    -   _Data set id(uid) for aggregate HMIS data export_ (`q1EFKOJOh6C`): which HMIS data set they belong to.
    -   _Data element for aggregate data export_ (`b8KbU93phhz`): which HMIS data element they fill.
    -   Their **aggregate export category option combo** gives the HMIS disaggregation (cell).
-   Values come from DHIS2 analytics for the facility and the Nepali month's date range.
-   **OPD** (`JduJyrFWhhJ`) age/sex counts (total, new visits, referred) are counted from the SQL view _Reporting Status - DO NOT TOUCH_ (`MqE87cFhgmG`).
-   HMIS uses Nepali monthly periods, e.g. `208308` = Mangsir 2083.

## Administrator setup

| What                         | Where                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| Data sets offered in the app | dataStore namespace `hmisreport`, key `enabled_dataset`: `{ "enabled_dataset": ["<HMIS data set id>"] }` |
| Indicator mapping            | the two attributes above on indicators / program indicators                                              |
| Facilities                   | organisation unit **code** = HMIS organisation unit code                                                 |
| User access                  | assign users to their facility (or a parent) in DHIS2                                                    |
| Install / update             | App Management → Manual install → upload `hmis-report-<version>.zip`                                     |
