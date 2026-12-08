import Link from "next/link";
import { redirect } from "next/navigation";
import { startDemo } from "@/lib/actions";
import { getUser } from "@/lib/session";
import { ActionButton } from "./forms";
import AuthForm from "./AuthForm";
import Logo from "./Logo";

export default async function AuthPage({ isNew = false }) {
  if (await getUser()) redirect("/app");
  const title = isNew ? "Create an account" : "Sign in";
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Link href="/" className="mb-8 flex justify-center"><Logo /></Link>
      <div className="card p-6 sm:p-8">
        <h1 className="mb-5 text-2xl">{title}</h1>
        <AuthForm isNew={isNew} />
        <p className="mt-5 text-soft">{isNew ? "Already have an account? " : "New here? "}<Link className="link" href={isNew ? "/sign-in" : "/sign-up"}>{isNew ? "Sign in" : "Create an account"}</Link></p>
      </div>
      <div className="mt-6 text-center"><p className="mb-3 text-soft">Just looking?</p><ActionButton action={startDemo} busy="Opening the demo…">Try the demo</ActionButton></div>
    </main>
  );
}
