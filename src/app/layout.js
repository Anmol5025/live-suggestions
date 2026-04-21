import "./globals.css";

export const metadata = {
  title: "TwinMind Live Suggestions",
  description: "Real-time AI-powered web application for live suggestions",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
