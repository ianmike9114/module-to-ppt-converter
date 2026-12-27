import "./globals.css";

export const metadata = {
  title: "DepEd PPT Generator",
  description: "Make a week of lesson slides from a topic or a module",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
