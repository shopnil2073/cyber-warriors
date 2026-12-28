import type { Metadata } from "next";
import CreatorPage from "../components/creator/CreatorPage";

export const metadata: Metadata = {
  title: "Siam Hossain · Web Developer & CSE Student",
  description: "Siam Hossain from Tangail, Bangladesh: web developer and CSE student at Ocean University of China.",
};

export default function Page() {
  return <CreatorPage />;
}