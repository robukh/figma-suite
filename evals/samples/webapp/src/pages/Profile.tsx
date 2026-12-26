import { useEffect, useState, type FormEvent } from "react";
import { getProfile, saveProfile, type ProfileData } from "../api/profile";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";

export function Profile() {
  const [form, setForm] = useState<ProfileData>({ name: "", email: "", phone: "" });
  useEffect(() => { getProfile().then(setForm).catch(() => {}); }, []);
  const set = (k: keyof ProfileData) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    await saveProfile(form);
  }

  return (
    <>
      <header className="page-head"><h1>Profile</h1></header>
      <form className="stack" onSubmit={submit}>
        <Field label="Name" value={form.name} onChange={set("name")} autoComplete="name" />
        <Field label="Email" type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        <Field label="Phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
        <div><Button variant="primary" type="submit">Save changes</Button></div>
      </form>
    </>
  );
}
