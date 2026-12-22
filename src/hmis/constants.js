// Target HMIS instance (national DHIS2)
export const HMIS_URL = 'https://hmis.gov.np/hmis'

// Attribute on local indicators / program indicators: HMIS data set they belong to
export const DATASET_ATTRIBUTE = 'q1EFKOJOh6C'
// Attribute on local indicators / program indicators: HMIS data element to fill
export const DATA_ELEMENT_ATTRIBUTE = 'b8KbU93phhz'
// dataStore hmisreport/enabled_dataset -> { enabled_dataset: [dataSetIds] }
export const DATASTORE_PATH = 'dataStore/hmisreport/enabled_dataset'

// The OPD data set is counted from tracker events through a SQL view
export const OPD_DATASET = 'JduJyrFWhhJ'
export const OPD_SQL_VIEW = 'MqE87cFhgmG'
export const OPD_TOTAL_DE = 'XjuXeaVPUsr'
export const OPD_NEW_DE = 'HscG3R78Jzc' // old_new_value === '1'
export const OPD_REFERRED_DE = 'ZNYzRQGhxpd' // referred_value not empty
// `${age_group}-${gender}` -> HMIS category option combo
export const OPD_AGE_GENDER_COC = {
    '0_9_YEARS-female': 'I1gylzOskBs',
    '0_9_YEARS-male': 'TTNFd2X49S6',
    '10_14_YEARS-female': 'ciTvZ1HjQTw',
    '10_14_YEARS-male': 'SDgsEKTs0IH',
    '15_19_YEARS-female': 'RnH2ZpATWSI',
    '15_19_YEARS-male': 'ffNSZ7u5Y5P',
    '20_59_YEARS-female': 'sfmUgn8yywu',
    '20_59_YEARS-male': 'iUcXHCikw4W',
    '60_69_YEARS-female': 'COAFy42YNLg',
    '60_69_YEARS-male': 'D7tJYC2XYrC',
    'GREATER_70-female': 'M0yrPwi8vEK',
    'GREATER_70-male': 'DYUdGTQhgf9',
}
