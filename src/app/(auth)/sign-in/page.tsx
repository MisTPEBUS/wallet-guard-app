import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { auth } from "@/server/auth/auth";
import {
  signInWithGoogle,
  signInWithLine,
} from "@/server/actions/auth.actions";

const DEFAULT_REDIRECT = "/dashboard";

/** Auth.js 可能回傳的 error 查詢參數 */
const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "這個 email 已使用其他方式登入過，請改用原本的登入方式。",
  AccessDenied: "授權未完成，請再試一次。",
  Configuration: "伺服器設定有誤，請稍後再試。",
  OAuthSignin: "無法連線到登入服務，請稍後再試。",
  OAuthCallback: "登入服務回應異常，請再試一次。",
};

/**
 * 把 callbackUrl 收斂成安全的站內路徑。
 *
 * callbackUrl 來自查詢字串，是攻擊者可控的輸入。未驗證就交給 redirectTo
 * 會造成開放重導：一條 ?callbackUrl=https://evil.com 的連結能讓使用者
 * 在登入成功後被送去外部網站，且網址列全程都在本站，極難察覺。
 *
 * middleware 導向登入頁時帶的是絕對網址（例如
 * http://localhost:3000/dashboard），所以不能只接受相對路徑，
 * 而是以 host 比對來判斷是否同源，再只取 pathname 與 search。
 */
async function toSafeCallbackUrl(raw: string | undefined): Promise<string> {
  if (!raw) return DEFAULT_REDIRECT;

  const host = (await headers()).get("host");
  if (!host) return DEFAULT_REDIRECT;

  let parsed: URL;
  try {
    // 相對路徑以本站為基準解析；絕對網址則保留自己的 origin 供下一步比對
    parsed = new URL(raw, `http://${host}`);
  } catch {
    return DEFAULT_REDIRECT;
  }

  // 擋掉 javascript: 這類 scheme
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return DEFAULT_REDIRECT;
  }

  // 擋掉 //evil.com 與 https://evil.com/：兩者解析後 host 都不等於本站
  if (parsed.host !== host) return DEFAULT_REDIRECT;

  return `${parsed.pathname}${parsed.search}`;
}

export default async function SignInPage({
  searchParams,
}: {
  // Next.js 15 起 searchParams 是 Promise，必須 await
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const target = await toSafeCallbackUrl(callbackUrl);

  // 已登入就不該停在登入頁
  const session = await auth();
  if (session?.user) {
    redirect(target);
  }

  const message = error
    ? (ERROR_MESSAGES[error] ?? "登入失敗，請再試一次。")
    : null;

  return (
    <main className="flex min-h-svh items-center justify-center px-4">
      <div className="bg-card border-border w-full max-w-sm rounded-xl border p-5">
        <h1 className="text-lg font-bold">登入 Ledgerly</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          記一筆帳，看清楚錢花去哪。
        </p>

        {message !== null && (
          <p
            role="alert"
            className="bg-expense-subtle text-expense mt-4 rounded-md px-3 py-2 text-sm"
          >
            {message}
          </p>
        )}

        <div className="mt-6 space-y-3">
          <form action={signInWithGoogle.bind(null, target)}>
            <Button type="submit" className="h-11 w-full">
              使用 Google 登入
            </Button>
          </form>

          <form action={signInWithLine.bind(null, target)}>
            <Button type="submit" variant="secondary" className="h-11 w-full">
              使用 LINE 登入
            </Button>
          </form>
        </div>

        {/*
          對應 FEATURES F-01：Google 與 LINE 若 email 相同，Auth.js 預設會
          拒絕帳號連結並回傳 OAuthAccountNotLinked。v1 接受此行為，
          因此在使用者選擇之前先告知。
        */}
        <p className="text-text-assistive mt-6 text-xs">
          請固定使用同一種登入方式。若以相同 email
          改用另一種方式登入，系統會拒絕以保護你的資料。
        </p>
      </div>
    </main>
  );
}
