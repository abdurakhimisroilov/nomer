import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDict } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/AuthForms";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.auth.loginTitle, robots: { index: false } };
}

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : undefined;
  if (await getCurrentUser()) redirect(next ?? "/account");
  const { t } = await getDict();
  return (
    <AuthShell title={t.auth.loginTitle} sub={t.auth.loginSub}>
      <LoginForm t={t.auth} next={next} />
    </AuthShell>
  );
}
