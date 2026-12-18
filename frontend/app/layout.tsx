import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { ClientLayout } from "../components/ClientLayout";
import App from "./_app";
import Providers from "./Providers";
// import { Provider } from "@radix-ui/react-toast";

export const metadata: Metadata = {
  title: "Career will - Staff panel",
  description: "Admin panel to manage students",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" href="/logo/logo.png" />
      </head>
      <body>
        <Providers>
          <App>
            <ClientLayout>{children}</ClientLayout>
          </App>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
