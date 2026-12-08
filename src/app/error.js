"use client";

export default function ErrorPage({ reset }) {
  return (
    <main className="grid min-h-[70vh] place-items-center p-6 text-center">
      <div role="alert"><h1 className="mb-2 text-2xl">This page didn’t load</h1><p className="mb-6 text-soft">We couldn’t reach the database. It usually comes back within a minute.</p><button className="btn-main" onClick={reset}>Try again</button></div>
    </main>
  );
}
