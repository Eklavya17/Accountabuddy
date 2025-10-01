import "@/styles/globals.css";

import { Providers } from "./providers";
import { getServerAuthSession } from "@/lib/auth";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerAuthSession();

  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-50 antialiased">
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
