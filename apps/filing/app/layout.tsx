import type { Metadata } from "next";
import "@blueprintjs/core/lib/css/blueprint.css";
import "@blueprintjs/icons/lib/css/blueprint-icons.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Filex Filing — TY2024 wage-only estimate",
  description:
    "Sample consumer filing wizard for tax year 2024. Wage-only federal estimate from ordinary brackets. Not a filed return and not tax advice.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bp6-body">{children}</body>
    </html>
  );
}
