const config = {
    type: 'app',
    name: 'hmis-report',
    title: 'HMIS Monthly Report',
    author: 'Aamako Maya Apps Pvt. Ltd.',
    description:
        'HMIS Monthly Report sends a health facility’s monthly aggregate reports from this DHIS2 to the national HMIS (hmis.gov.np/hmis) in a few clicks. ' +
        '1) Sign in with the facility’s HMIS username and password (kept only for the browser tab). ' +
        '2) Your facility and the last completed Nepali month are selected automatically. ' +
        '3) Every enabled HMIS data set is listed as Not sent or Sent (with the date it was sent), with a progress bar for the month; the first unsent data set opens automatically. ' +
        '4) The official HMIS form is shown filled with values calculated here from mapped indicators, program indicators and OPD records, with filled cells highlighted in green. ' +
        '5) Check the numbers and press Confirm and Send: values are posted to HMIS, the data set is marked complete, and Next takes you to the next unsent data set. ' +
        'Setup: enable data sets in dataStore hmisreport/enabled_dataset, map indicators with the attributes “Data set id(uid) for aggregate HMIS data export” and “Data element for aggregate data export”, and give each facility its HMIS organisation unit code. ' +
        'Developed by Aamako Maya Apps Pvt. Ltd.',
    minDHIS2Version: '2.39',
    coreApp: false,
    entryPoints: {
        app: './src/index.js',
    },
}

module.exports = config
