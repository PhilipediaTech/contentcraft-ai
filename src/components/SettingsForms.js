"use client";

import { useState } from "react";
import { changePassword, deleteAccount, saveProfile } from "@/lib/actions";
import { ActionForm, Dialog, Field } from "./forms";

export default function SettingsForms({ name, email, demo }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="max-w-xl space-y-5">
      <section className="card">
        <h2 className="mb-4 text-lg">About you</h2>
        <ActionForm action={saveProfile} submit="Save">
          <Field name="name" label="Name" autoComplete="name" maxLength={80} defaultValue={name} />
          {!demo && <p><span className="block font-medium">Email</span><span className="break-all text-soft">{email}</span></p>}
        </ActionForm>
      </section>
      {!demo && (
        <section className="card">
          <h2 className="mb-4 text-lg">Password</h2>
          <ActionForm action={changePassword} submit="Change password" onDone={(form) => form.reset()}>
            <Field name="current" label="Current password" type="password" autoComplete="current-password" />
            <Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters. Other devices are signed out." />
          </ActionForm>
        </section>
      )}
      <section className="card">
        <h2 className="mb-1 text-lg">Delete account</h2>
        <p className="mb-4 text-soft">This removes your account and every draft in it. It cannot be undone.</p>
        <button className="btn-plain text-danger" onClick={() => setDeleting(true)}>Delete my account</button>
      </section>
      {deleting && (
        <Dialog title="Delete your account?" onClose={() => setDeleting(false)}>
          <ActionForm action={deleteAccount} submit="Yes, delete everything">
            <p>Your drafts and projects will be gone for good.</p>
            {!demo && <Field name="current" label="Your password" type="password" autoComplete="current-password" />}
          </ActionForm>
        </Dialog>
      )}
    </div>
  );
}
