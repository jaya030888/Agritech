# Business Model (Proposal — Not Implemented)

> **Status:** Proposed business model only. No payment or billing logic is implemented in this hackathon build.

## Who Pays & Why
- **Farmer / FPO side:** **Free.** Smallholders and FPOs should not face an upfront fee to list crops or compare net payouts.
- **Buyer side:** Small transaction or subscription fee charged mainly to bulk buyers (rice mills, flour mills, feed processors, bulk traders) who gain pre-screened lots and lower procurement friction.

## Disintermediation (Leakage) Risk
- Studies on ride-hailing and freelance marketplaces (e.g., EMAC 2023; INFORMS *Operations Research* 2025, cited in the project research) show that charging purely for introductions encourages buyers and sellers to exchange phone numbers and complete deals off-platform.
- Revealing contact numbers immediately after matching makes bypass easy.

## How Leakage Would Be Reduced
1. **Contact Gating (Implemented in Demo):** Phone numbers remain masked until both sides accept the grade-locked contract (`ContractsTab.tsx`).
2. **Charge for Repeat-Use Value (Future Scope):** Instead of charging only for the introduction, monetize services users keep needing on every trade:
   - Tamper-evident inspection and dispute records
   - Payment protection / escrow settlement
   - Verified logistics coordination
