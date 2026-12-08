import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center p-6 text-center">
      <div><h1 className="mb-2 text-3xl">Page not found</h1><p className="mb-6 text-soft">It may have been deleted or moved.</p><Link className="btn-main" href="/">Go home</Link></div>
    </main>
  );
}
