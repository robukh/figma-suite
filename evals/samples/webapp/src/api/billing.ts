import { flags, reply } from "./fake";

export interface Billing {
  plan: { name: "Free" | "Shop" | "Chain"; pricePerMonth: number; currency: "EUR"; renewsOn: string | null; cancelAtPeriodEnd: boolean };
  usage: { people: { used: number; limit: number }; locations: { used: number; limit: number }; exportsThisMonth: { used: number; limit: number | null } };
  /** null on the free plan */
  card: { brand: string; last4: string; expires: string } | null;
  invoices: { id: string; number: string; date: string; amount: number; status: "paid" | "open" | "failed"; pdfUrl: string }[];
}

const shop: Billing = {
  plan: { name: "Shop", pricePerMonth: 49, currency: "EUR", renewsOn: "2027-01-14", cancelAtPeriodEnd: false },
  usage: { people: { used: 19, limit: 20 }, locations: { used: 2, limit: 3 }, exportsThisMonth: { used: 6, limit: null } },
  card: { brand: "Visa", last4: "4021", expires: "01/27" },
  invoices: [
    { id: "i4", number: "RO-2026-0412", date: "2026-12-14", amount: 49, status: "failed", pdfUrl: "/invoices/RO-2026-0412.pdf" },
    { id: "i3", number: "RO-2026-0377", date: "2026-11-14", amount: 49, status: "paid", pdfUrl: "/invoices/RO-2026-0377.pdf" },
    { id: "i2", number: "RO-2026-0331", date: "2026-10-14", amount: 49, status: "paid", pdfUrl: "/invoices/RO-2026-0331.pdf" },
    { id: "i1", number: "RO-2026-0290", date: "2026-09-14", amount: 29, status: "paid", pdfUrl: "/invoices/RO-2026-0290.pdf" },
  ],
};
const free: Billing = {
  plan: { name: "Free", pricePerMonth: 0, currency: "EUR", renewsOn: null, cancelAtPeriodEnd: false },
  usage: { people: { used: 1, limit: 5 }, locations: { used: 1, limit: 1 }, exportsThisMonth: { used: 0, limit: 1 } },
  card: null,
  invoices: [],
};
export const getBilling = () => reply(flags.empty ? free : shop);
/** Both open the payment provider's page. */
export const openCardPage = () => reply("https://pay.example/card", 700);
export const openPlansPage = () => reply("https://pay.example/plans", 700);
/** Tries the failed invoice again with the saved card. */
export const retryInvoice = (id: string) => reply({ id, status: "paid" as const }, 1200);
