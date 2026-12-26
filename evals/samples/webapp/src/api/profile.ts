import { reply } from "./fake";

export interface ProfileData { name: string; email: string; phone: string }
let saved: ProfileData = { name: "Mara Lind", email: "mara@lindcoffee.example", phone: "" };
export const getProfile = () => reply(saved, 200);
/** Rejects when the server cannot be reached (?fail). */
export const saveProfile = async (next: ProfileData) => { await reply(null, 900); saved = next; };
