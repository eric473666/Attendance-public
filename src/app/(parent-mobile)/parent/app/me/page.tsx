import { LogoutButton } from "@/components/LogoutButton";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireParent } from "@/lib/auth";
import { getParentStudents } from "@/lib/parent-portal";

export default async function ParentMePage({
  searchParams,
}: {
  searchParams?: { passwordSaved?: string; passwordError?: string };
}) {
  const user = await requireParent();
  const links = await getParentStudents(user.id);

  return (
    <>
      <MobilePageHeader title="我的" eyebrow="学生账号" />
      <section className="mobile-profile-hero parent-profile-hero">
        <div className="mobile-avatar">{user.name.slice(0, 1)}</div>
        <div>
          <span>学生</span>
          <strong>{user.name}</strong>
          <em>{user.username}</em>
        </div>
      </section>

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>绑定学生</span>
            <h2>{links.length} 个孩子</h2>
          </div>
        </div>
        <div className="parent-ledger-list">
          {links.map((link) => (
            <article className="parent-ledger-card" key={link.id}>
              <div>
                <strong>{link.student.name}</strong>
                <span>{link.student.grade ?? "未设置年级"}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mobile-section" id="change-password">
        <div className="mobile-section-head">
          <div>
            <span>账号安全</span>
            <h2>修改密码</h2>
          </div>
        </div>
        {searchParams?.passwordSaved ? <span className="badge ok">密码已修改</span> : null}
        {searchParams?.passwordError ? <span className="badge warn">密码修改失败，请检查原密码和新密码。</span> : null}
        <form className="form-grid" action="/api/account/password" method="post">
          <div className="form-row">
            <label>原密码</label>
            <input className="input" type="password" name="currentPassword" autoComplete="current-password" required />
          </div>
          <div className="form-row">
            <label>新密码</label>
            <input className="input" type="password" name="newPassword" autoComplete="new-password" minLength={6} required />
          </div>
          <div className="form-row">
            <label>确认新密码</label>
            <input className="input" type="password" name="confirmPassword" autoComplete="new-password" minLength={6} required />
          </div>
          <button className="btn full" type="submit">保存新密码</button>
        </form>
      </section>

      <section className="mobile-section">
        <LogoutButton />
      </section>
    </>
  );
}
