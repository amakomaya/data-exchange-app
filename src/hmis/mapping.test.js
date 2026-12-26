import {
    countOpdVisits,
    fillForm,
    mapIndicatorValues,
    toDataValues,
} from './mapping.js'
import { recentPeriods } from './nepali.js'

const indicator = (id, de, coc) => ({
    id,
    aggregateExportCategoryOptionCombo: coc,
    attributeValues: [
        { attribute: { id: 'q1EFKOJOh6C' }, value: 'DS1' },
        { attribute: { id: 'b8KbU93phhz' }, value: de },
    ],
})

describe('mapIndicatorValues', () => {
    it('maps analytics rows to data element / category option combo', () => {
        const values = mapIndicatorValues(
            [
                ['ind1', 'ou1', '12'],
                ['ind2', 'ou1', '3.5'],
                ['unknown', 'ou1', '9'],
            ],
            [indicator('ind1', 'deA', 'coc1'), indicator('ind2', 'deB', 'coc2')]
        )
        expect(values).toEqual({ 'deA-coc1': 12, 'deB-coc2': 3.5 })
    })
})

describe('countOpdVisits', () => {
    const grid = {
        headers: [
            'trackedentityid',
            'programstageid',
            'occurreddate',
            'organisationunituid',
            'old_new_value',
            'referred_value',
            'age_group',
            'gender',
            'age_gender',
        ].map((name) => ({ name })),
        rows: [
            ['1', 's', '2026-11-05', 'ou', '1', '', '0_9_YEARS', 'male', ''],
            ['2', 's', '2026-11-30', 'ou', '2', 'x', '0_9_YEARS', '', ''],
            ['3', 's', '2026-12-01', 'ou', '1', '', '0_9_YEARS', 'male', ''],
            ['4', 's', '', 'ou', '1', '', '0_9_YEARS', 'male', ''],
        ],
    }
    it('counts visits in the period by age/gender', () => {
        expect(
            countOpdVisits(grid, {
                startDate: '2026-11-01',
                endDate: '2026-11-30',
            })
        ).toEqual({
            'XjuXeaVPUsr-TTNFd2X49S6': 1, // total, male 0-9
            'HscG3R78Jzc-TTNFd2X49S6': 1, // new, male 0-9
            'XjuXeaVPUsr-I1gylzOskBs': 1, // total, empty gender -> female
            'ZNYzRQGhxpd-I1gylzOskBs': 1, // referred, female 0-9
        })
    })
})

describe('toDataValues', () => {
    it('builds the dataValueSets payload rows', () => {
        expect(toDataValues({ 'deA-coc1': 4 })).toEqual([
            { dataElement: 'deA', categoryOptionCombo: 'coc1', value: 4 },
        ])
    })
})

describe('fillForm', () => {
    it('fills inputs by id, disables them and drops scripts', () => {
        const { html, diff } = fillForm(
            '<input id="deA-coc1-val"><input id="deB-coc1-val"><script>x()</script>',
            { 'deA-coc1': 7 }
        )
        expect(html).toBe(
            '<input id="deA-coc1-val" disabled="" value="7"><input id="deB-coc1-val" disabled="">'
        )
        expect(diff).toBe(0)
    })

    it('shows the HMIS value next to cells that differ', () => {
        const { html, diff } = fillForm(
            '<input id="deA-coc1-val"><input id="deB-coc1-val"><input id="deC-coc1-val">',
            { 'deA-coc1': 7, 'deB-coc1': 3 },
            { 'deA-coc1': '7', 'deB-coc1': '5', 'deC-coc1': '2' }
        )
        expect(diff).toBe(2)
        expect(html).toBe(
            '<input id="deA-coc1-val" disabled="" value="7">' +
                '<input id="deB-coc1-val" disabled="" value="3" data-diff=""><span data-hmis="">5</span>' +
                '<input id="deC-coc1-val" disabled="" data-diff=""><span data-hmis="">2</span>'
        )
    })

    it('drops fixed widths and marks layout tables', () => {
        const { html } = fillForm(
            '<style>body{}</style><table width="1400" border="1"><tr><td style="width:900px;color:red"><table><tr><td>x</td></tr></table></td></tr></table>',
            {}
        )
        expect(html).toBe(
            '<table data-layout=""><tbody><tr><td style="color: red;"><table><tbody><tr><td>x</td></tr></tbody></table></td></tr></tbody></table>'
        )
    })
})

describe('recentPeriods', () => {
    it('lists completed Nepali months with AD date ranges', () => {
        // 2026-12-22 AD = 2083-09-07 BS (Poush), so the last complete month is Mangsir
        const [last, previous] = recentPeriods(2, '2026-12-22')
        expect(last).toEqual({
            id: '208308',
            name: 'Mangsir 2083',
            startDate: '2026-11-17',
            endDate: '2026-12-15',
        })
        expect(previous.id).toBe('208307')
        expect(previous.endDate).toBe('2026-11-16')
    })
    it('crosses the Nepali year boundary', () => {
        const periods = recentPeriods(12, '2026-12-22')
        expect(periods[8]).toMatchObject({ id: '208212', name: 'Chaitra 2082' })
    })
})
