"use client";

import { signIn, signUp } from "@/lib/actions";
import { ActionForm, Field } from "./forms";

export default function AuthForm({ isNew }) {
  return (
    <ActionForm action={isNew ? signUp : signIn} submit={isNew ? "Create account" : "Sign in"}>
      {isNew && <Field name="name" label="Your name" autoComplete="name" />}
      <Field name="email" label="Email" type="email" autoComplete="email" />
      <Field name="password" label="Password" type="password" autoComplete={isNew ? "new-password" : "current-password"} hint={isNew ? "At least 8 characters." : undefined} />
    </ActionForm>
  );
}
