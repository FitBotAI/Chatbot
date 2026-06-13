import "./globals.css";

export const metadata = {
  title: "FitBotAI — Personal Gym Assistant",
  description:
    "Asisten personal trainer gym untuk pemula. Tanya apa saja seputar latihan, pola makan, dan fitness.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
