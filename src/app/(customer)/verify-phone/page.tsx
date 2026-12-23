import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account settings" };

export default function VerifyPhonePage() {
  redirect("/account");
}
