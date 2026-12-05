# User Flow & Tap Counts

## 1. Farmer / FPO Flow (Default Tab: `1. Sell & Net Payout`)

Measured against `src/components/SellTab.tsx`:

1. **Step 1 — Pick Crop:** Tap one of the 3 crop icon cards (`Paddy`, `Wheat`, `Maize`). Tapping a crop card automatically advances to Step 2 (**1 tap**).
2. **Step 2 — Quantity & Expected Price:** Adjust quantity with `+` / `-` or preset buttons (`25 Q`, `50 Q`, `100 Q`, `200 Q`) and tap `Next` (**1–2 taps**).
3. **Step 3 — District & Village:** District and village are pre-filled from the last entry (`Nalanda`, `Harnaut`). Tap `Next` (**1 tap**).
4. **Step 4 — Photo / Moisture (Optional):** Optionally attach a photo (auto-compressed on-phone) or skip AI, then tap **`Done — See Best Offer`** (**1 tap**).

- **Total taps to post a listing (using defaults):** **4 taps** (`Crop card -> Next -> Next -> Done`).
- **Taps to check offers & request a visit:** **1 tap** on the green `Best Offer` card's **`Request Visit ->`** button (or **0 extra taps** to view the ranked offers already visible on the right/below).

## 2. Buyer Flow (`2. Buyer Grade Offers`)

1. Open `2. Buyer Grade Offers` tab (**1 tap**).
2. Enter buyer name, type, district, distance (km), payment terms, mandi fee %, Grade A price, Grade B price, Floor price, and Floor rule.
3. Tap **`Lock Grade Prices & Publish Offer`** (**1 tap**).

## 3. Inspection & Deal Flow (`3. Inspection & Deal`)

1. Open `3. Inspection & Deal` tab (auto-opened when farmer requests a sample/visit).
2. Status trail displays: `Listed -> Interested -> Sample/Visit -> Inspected -> Offer -> Deal`.
3. Buyer selects `Inspected Grade` (`A`, `B`, or `Below Floor`), adds notes, and taps **`Lock Inspected Grade & Compute Net Payout`**.
4. System computes Headline Price and Net Payout automatically from the locked contract.
5. Seller taps **`Accept Deal & Reveal Phone`** (which unlocks both phone numbers) or **`Dispute Grade`** and saves a dispute reason.
