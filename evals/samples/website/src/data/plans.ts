export interface Plan { id: string; name: string; /** NOK per month, without VAT */ price: number | null; stands: string; includes: string[]; note?: string }

export const plans: Plan[] = [
  { id: "one", name: "One stand", price: 290, stands: "1 stand", includes: ["Repairs and booking", "Texts to customers, 100 a month"] },
  { id: "shop", name: "Shop", price: 790, stands: "Up to 6 stands", includes: ["Repairs and booking", "Texts to customers, no limit", "Parts stock and orders", "Accounting export (Tripletex, Fiken)"], note: "What most workshops use" },
  { id: "group", name: "Several shops", price: null, stands: "Any number of stands and shops", includes: ["Everything in Shop", "Stock shared between shops", "Reports per shop", "Help with moving your data"] },
];
/** Every plan: 30 days free, no card needed, cancel any month. Paying yearly gives two months free. */
export const terms = { trialDays: 30, yearlyMonthsFree: 2, vat: 0.25 };
