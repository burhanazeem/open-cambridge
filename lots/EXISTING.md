# Existing buildings and uses

Under **Test a plan**, open **Check an existing building or use**. Select the situation, answer one question at a time and use **I’m not sure** where the record is incomplete. **Back** lets you change an answer. **Start over** clears the scenario. Choosing a different parcel also clears it. No answers leave the tab or change the citywide map.

A mapped shortfall under today's rules cannot establish whether a building or activity has legal protection. The worksheet asks what existed, whether it was lawful and which rules applied then. A recorded building year or unit count cannot answer those questions. Check prior plans, permits, occupancy certificates, the first published hearing notice for the relevant provision, dated evidence of continued use, and the legal lot. Evaluate the specific structure and activity separately.

**Possible route** identifies a local or state provision worth checking. **Limit to check** means an entered fact falls outside a tested condition. **Verify** marks missing evidence, conflicting provisions or decisions an official must make. Combine the answers with the actual record and confirm the interpretation with Inspectional Services.

## Try two examples

* Suppose a store building first became nonconforming at 1,000 ft² and 10,000 ft³. An otherwise qualifying addition brings it to 1,100 ft² and 11,001 ft³. The area is exactly 10% larger. Volume exceeds 10%, even though it is still within 25%. The local special-permit route may be relevant if the other conditions hold. Recheck the result with an addition containing a listed residential or religious use. The percentage exception does not waive the other tests.
* Suppose a fire occurred January 31, 2025. The local rebuilding markers are January 31, 2027 for commencement and January 31, 2028 for completion. A start one day later raises a timing issue even with a timely finish. The worksheet asks separately about the City’s finding on intentional damage, the use, the original size and other conformity limits.

## What the worksheet checks

The City of Cambridge [Zoning Ordinance](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance) is read from [November 2026 Supplement 9](https://library.municode.com/downloadarchive/15643/489147), through Ordinance 2026-06, checked December 25, 2026. Pages count from the full PDF cover. [Article 8 online](https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART8.000NO) may change after this edition.

| Question | Local provision and comparison |
| --- | --- |
| Keep an existing building or use | Article 2, p. 41 and §§8.11–8.21, p. 173. Check legality, timing, previous extent and any later return to compliance. A change of purpose, operation or scale may trigger new review. Section 8.24, pp. 176–177, separately addresses interruption and abandonment. |
| Alter a building | Section 8.22.1(a)–(e), pp. 173–174. Test lot area or width alone, unchanged Article 6 elements, interior work, openings and demolition. Section 5.21.1 generally has no minimum area or width. Frontage remains a separate test under §5.21.2. Section 8.22.1(j) references §5.53, marked deleted on p. 113. The worksheet flags this discrepancy. |
| Add or replace part of a building | Section 8.22.1(f)–(g), p. 174. Check conforming additions for extensions of a nonconforming element and cumulative growth in both area and volume. For repairs and replacements, check footprint, volume and area against the original and both 25% shares of the whole building. The replacement test is separate from the addition exception. |
| Add a second story or dormers | Section 8.22.1(h)–(i), pp. 174–175 and the dormer definition on p. 34. Confirm one- or two-family status. Check first-story walls and the particular Article 5 limits affected. For dormers check face alignment, ridge, gable setbacks of at least 3 ft 6 in, at least 30% clear window coverage on each front, no side windows and continuous eaves. A failed dormer test can prompt a separate review as a conforming addition. |
| Special permits and use changes | Section 8.22.2(a)–(d), pp. 175–176. Distinguish a change of occupancy, enlargement of an existing use and alteration of a structure. Check applicable district, existing nonresidential design, by-right activity in a Business or Industrial district, indoor operations, growth, parking, loading and dimensional changes. A separate detached-home route checks continued use and whether a new shortfall would be created. |
| Other relief | Sections 8.22, 8.22.3, 10.31 and 10.43, pp. 173, 176, 184–187 and 189. Verify the neighborhood finding, other permit criteria, authority and district restrictions. Where local routes appear unavailable, check the variance rules and current state law. |
| Rebuild after damage or a public taking | Section 8.23, p. 176. Calculate both 24- and 36-month markers from the later of the event or April 24, 2017. Check the reason, ownership and location, prior use, volume, footprint, gross floor area and every existing nonconformity. Ordinary demolition followed by redevelopment needs a different review. |
| Earlier permits | Section 8.25, p. 177. Show the local six-month marker for building and special permits alongside current state timing. Check prompt continued progress. These dates concern later zoning amendments. Do not use them as permit expiration dates. |

## Where state law changes the question

Read [Massachusetts General Laws c. 40A §6](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section6) with [2026 Acts c. 137, §§42–47 and 135](https://malegislature.gov/Laws/SessionLaws/Acts/2026/Chapter137). Both were checked December 25, 2026. The state source shows text effective July 1, 2026 alongside earlier provisions. The worksheet calls attention to differences and leaves retroactivity, statutory exceptions and legal effect unresolved.

* **Notice and rights.** The amended state text addresses applications before publication and permits issued after notice. Ask which date and version control. Check separate protection for work lawfully begun.
* **Alterations.** Check state treatment of work on one- or two-family structures that does not increase nonconformity. Another route addresses lot size or shape, frontage, coverage and floor area ratio when current height, story and setback requirements are met.
* **Interrupted uses.** Cambridge mentions apparent intent, a 30-day interruption or removal of characteristic equipment, and two years of nonuse. State law now refers to abandonment or nonuse for four years or more. The worksheet shows the markers separately and makes no finding of abandonment.
* **Timing.** For building permits compare the current state 24 months from the last necessary permit, including possible pauses while pursuing necessary permits. The calculation shows the unadjusted date. For special permits and site approvals compare three years from issuance. Check qualifying site preparation, phases and other extensions.
* **Older lots.** Use the recorded plan and ownership history. For separate ownership test 5,000 ft² and 50 ft. For the limited common-ownership route check January 1976 records, 7,500 ft², 75 ft and the five-year marker. Confirm the three-lot limit. A separate rule for adjoining lots uses 10,000 ft² and 75 ft on each lot plus zoning and residential conditions. Subdivision plans, appeals, waivers and moratoria require further review.
* **Variances.** The state amendment in §47 introduced a practical-difficulty standard and benefit and impact review. Verify the current process against the City’s hardship language.

## Reproduce a check

[existing.js](existing.js) works without a network connection. In Node, `assess(answers, parcel)` returns the next question or a completed report with findings and answer history. A missing key asks a question. An explicit `null` records uncertainty where permitted. Numeric inputs use feet, square feet, cubic feet or percentages as labeled. Dates are ISO calendar dates. An absent day in a target month uses that month’s last day as a review marker. The code compares unrounded inputs.

```js
const {assess} = require('./lots/existing.js')
const answers = {
  scenario: 'casualty', lawful: true, neverFixed: true,
  event: '2025-01-31', start: '2027-01-31', finish: '2028-01-31',
  intentional: false, formerUse: true, size: true, noWorse: true
}
console.log(assess(answers, {zone: 'C-1'}).findings)
```

Run `node --test lots/test_existing.cjs` from the repository root. The [tests](test_existing.cjs) exercise dates, unknown answers, threshold equality, separate district routes, dormer conditions and the state comparisons. The worksheet does not measure a proposed building or verify a decision. Mixed projects, uncommon dwelling arrangements, protected plans, combined overlays, split districts and uncertain records can need individual review.
