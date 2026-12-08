import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = {
  metadataBase: new URL("https://contentcraft-ai-two.vercel.app"),
  title: { default: "ContentCraft AI: from idea to first draft", template: "%s · ContentCraft AI" },
  description: "Write first drafts of blog posts, emails and social posts, then edit and organise them in one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" className={sans.variable}>
      <body>
        {children}
        <Toaster position="bottom-center" richColors />
      </body>
    </html>
  );
}
