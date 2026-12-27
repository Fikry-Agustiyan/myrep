import { Plus_Jakarta_Sans } from "next/font/google";

export const sora = Plus_Jakarta_Sans({
  variable: "--font-sora",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "optional",
  preload: false,
});

export const inter = sora;
