import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/daily/pwa-register";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aditya | My personal Tracker",
  description: "Your personal course library, daily routines and steady progress.",
  appleWebApp: { capable: true, title: "Aditya | My personal Tracker", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#064e3b" };

// Picks this week's colour theme before first paint (see globals.css). Emerald is the
// original theme; the order cycles every 8 ISO weeks, counted in Asia/Kolkata.
const weekThemeScript = `(function(){try{
var t=["emerald","sky","violet","rose","amber","indigo","teal","fuchsia"];
var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date()).split("-");
var d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));var n=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-n);
var w=Math.ceil(((d-Date.UTC(d.getUTCFullYear(),0,1))/864e5+1)/7);
var y=d.getUTCFullYear();var k=t[(y*53+w)%t.length];
if(k!=="emerald")document.documentElement.setAttribute("data-week-theme",k);
}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: weekThemeScript }} />
      </head>
      <body className="min-h-full flex flex-col"><PwaRegister />{children}</body>
    </html>
  );
}
