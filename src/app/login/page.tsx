import { redirect } from "next/navigation";

import { getCurrentUser, roleHomePath } from "@/lib/auth";

export default async function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  const user = await getCurrentUser();
  if (user) redirect(roleHomePath(user.role));

  return (
    <main className="login-page mobile-login-page">
      <form className="login-card mobile-login-card form-grid" action="/api/auth/login" method="post">
        <div className="mobile-login-brand">
          <span>老师端优先</span>
          <h1>培训考勤</h1>
          <p>老师可在手机上快速查看今日课程、完成点名并提交考勤。</p>
        </div>

        {searchParams.error ? <div className="mobile-inline-alert">账号或密码错误，请重新输入。</div> : null}

        <div className="form-row">
          <label htmlFor="username">账号</label>
          <input className="input" id="username" name="username" autoComplete="username" required />
        </div>
        <div className="form-row">
          <label htmlFor="password">密码</label>
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button className="btn full" type="submit">登录</button>
      </form>
    </main>
  );
}
