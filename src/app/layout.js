import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = {
  metadataBase: new URL("https://contentcraft-ai-two.vercel.app"),
  title: { default: "ContentCraft AI: from idea to first draft", template: "%s · ContentCraft AI" },
  openGraph: { title: "ContentCraft AI: from idea to first draft", description: "Drafts that write themselves in front of you, in your own voice. Try it without signing up.", images: ["/preview.png"], type: "website" },
  twitter: { card: "summary_large_image" },
  description: "Write first drafts of blog posts, emails and social posts, then edit and organise them in one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" className={sans.variable} suppressHydrationWarning>
      <head>
        {/* Not deferred: it must run before the page is drawn, or a dark screen flashes white. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme.js" />
      </head>
      <body>
        {children}
        <Toaster position="bottom-center" theme="system" />
      </body>
    </html>
  );
}
