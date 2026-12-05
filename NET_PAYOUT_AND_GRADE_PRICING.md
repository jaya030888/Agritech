# Net Payout & Grade Logic

> **Note:** All example figures below are **illustrative seeded examples**, not live market data.

## 1. Net Payout Formula (`src/services/matching.ts`)

For a given `headlinePrice` (₹/quintal):

```text
transportDeduction  = Math.round(distanceKm * transportRatePerKmPerQuintal)
mandiFeeDeduction   = Math.round((headlinePrice * mandiFeePct) / 100)
creditCostDeduction = Math.round((headlinePrice * creditCostPct) / 100)

netPayoutPerQuintal = Math.max(
  0,
  headlinePrice - transportDeduction - mandiFeeDeduction - creditCostDeduction
)
totalNetPayout = netPayoutPerQuintal * quantityQuintals
```

### Default Assumptions in `seedData.ts`
- `transportRatePerKmPerQuintal`: `₹2.50 / km / quintal`
- `creditCostPct`: `0%` (`Immediate UPI/Cash`), `1.5%` (`7-Day Credit`), `3.0%` (`15-Day Credit`)
- **Color Signals** (compared to bundled sample MSP `₹2,300/Q` for Paddy):
  - **Green (`good`):** `netPayoutPerQuintal >= mspPerQuintal - 20`
  - **Amber (`fair`):** `netPayoutPerQuintal >= mspPerQuintal - 130`
  - **Red (`low`):** below `mspPerQuintal - 130`

## 2. Worked Examples (Exact Output from `rankBuyersForListing` on Seeded Paddy Listing, 100 Q)

### Example 1: Nalanda Agro Rice Mill (FPO Gate)
- Headline Grade A: `₹2,320/Q`
- Transport (`8 km × ₹2.5`): `-₹20/Q`
- Mandi Fee (`0%`): `-₹0/Q`
- Payment (`Immediate UPI/Cash`, `0%`): `-₹0/Q`
- **Net Payout:** `₹2,300/Q` (`₹2,30,000` total) — **Green (`good`)**, **Net Rank #1** (Headline Rank #2)

### Example 2: Bihar Sharif Bulk Trader
- Headline Grade A: `₹2,290/Q`
- Transport (`18 km × ₹2.5`): `-₹45/Q`
- Mandi Fee (`1%` of `2290`): `-₹23/Q`
- Payment (`7-Day Credit`, `1.5%` of `2290`): `-₹34/Q`
- **Net Payout:** `₹2,188/Q` (`₹2,18,800` total) — **Amber (`fair`)**, **Net Rank #2** (Headline Rank #3)

### Example 3: Patna Private Mandi Trader
- Headline Grade A: `₹2,380/Q`
- Transport (`45 km × ₹2.5`): `-₹113/Q` (`Math.round(112.5)`)
- Mandi Fee (`2%` of `2380`): `-₹48/Q` (`Math.round(47.6)`)
- Payment (`15-Day Credit`, `3%` of `2380`): `-₹71/Q` (`Math.round(71.4)`)
- **Net Payout:** `₹2,148/Q` (`₹2,14,800` total) — **Red (`low`)**, **Net Rank #3** (Headline Rank #1)

## 3. Grade-to-Price Contract Rule (`computeContractHeadlinePrice`)

- Buyer locks `Grade A` price, `Grade B` price, `Floor` price, and `Floor Rule` before inspection.
- When `inspectedGrade` is `'A'` or `'B'`, `computedHeadlinePrice = lockedGradePrices[grade]`, and net payout is computed from that locked price.
- When `inspectedGrade` is `'Below Floor'`, `computedHeadlinePrice` is `undefined` and the UI displays that the buyer does not purchase under the contract.
