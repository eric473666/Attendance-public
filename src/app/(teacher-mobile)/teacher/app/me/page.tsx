import Link from "next/link";
import { ChevronRight, FileText, GraduationCap, LogOut, UsersRound } from "lucide-react";

import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireTeacher } from "@/lib/auth";
import { currentMonthValue, getMonthRange } from "@/lib/date";
import { prisma } from "@/lib/prisma";

function lessonHours(startTime: Date, endTime: Date) {
  return Math.max(0, (endTime.getTime() - startTime.getTime()) / 3600000);
}

export default async function TeacherAppMePage({
  searchParams,
}: {
  searchParams?: { passwordSaved?: string; passwordError?: string };
}) {
  const user = await requireTeacher();
  if (!user.teacherId) return null;

  const month = currentMonthValue();
  const { start, end } = getMonthRange(month);
  const lessons = await prisma.lessonSession.findMany({
    where: {
      teacherId: user.teacherId,
      lessonDate: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    select: {
      id: true,
      status: true,
      startTime: true,
      endTime: true,
      attendanceRecords: { select: { status: true } },
    },
  });
  const [classCount, studentLinks] = await Promise.all([
    prisma.teachingClass.count({
      where: {
        teacherId: user.teacherId,
        status: "ACTIVE",
        isActive: true,
      },
    }),
    prisma.classStudent.findMany({
      where: {
        leftAt: null,
        class: {
          teacherId: user.teacherId,
          status: "ACTIVE",
          isActive: true,
        },
        student: { status: "ACTIVE" },
      },
      select: { studentId: true },
    }),
  ]);

  const submittedLessons = lessons.filter((lesson) => lesson.status === "SUBMITTED");
  const submittedHours = submittedLessons.reduce((sum, lesson) => sum + lessonHours(lesson.startTime, lesson.endTime), 0);
  const attendedCount = submittedLessons.reduce(
    (sum, lesson) => sum + lesson.attendanceRecords.filter((record) => record.status === "PRESENT" || record.status === "LATE").length,
    0,
  );

  return (
    <>
      <MobilePageHeader eyebrow="账号" title="我的" />

      <section className="mobile-profile-hero">
        <div className="mobile-avatar">{user.name.slice(0, 1)}</div>
        <h2>{user.name}</h2>
        <span>老师账号 · {user.username}</span>
      </section>

      <section className="mobile-month-stats">
        <div className="mobile-section-head">
          <div>
            <span>{month}</span>
            <h2>本月数据</h2>
          </div>
        </div>
        <div className="mobile-profile-stat-grid">
          <div>
            <strong>{submittedLessons.length}</strong>
            <span>已提交课程</span>
          </div>
          <div>
            <strong>{submittedHours.toFixed(1)}</strong>
            <span>已完成课时</span>
          </div>
          <div>
            <strong>{lessons.length - submittedLessons.length}</strong>
            <span>待处理课程</span>
          </div>
          <div>
            <strong>{attendedCount}</strong>
            <span>到课人次</span>
          </div>
        </div>
      </section>

      <section className="mobile-profile-menu">
        <Link href="/teacher/app/classes">
          <span>
            <GraduationCap size={20} strokeWidth={2.3} />
            我的班级
          </span>
          <em>{classCount} 个</em>
          <ChevronRight size={18} />
        </Link>
        <Link href="/teacher/app/students">
          <span>
            <UsersRound size={20} strokeWidth={2.3} />
            我的学生
          </span>
          <em>{new Set(studentLinks.map((link) => link.studentId)).size} 人</em>
          <ChevronRight size={18} />
        </Link>
        <button type="button">
          <span>
            <FileText size={20} strokeWidth={2.3} />
            工资条与课酬导出
          </span>
          <em>规划中</em>
          <ChevronRight size={18} />
        </button>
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

      <section className="mobile-info-list">
        <div>
          <span>角色</span>
          <strong>老师</strong>
        </div>
        <div>
          <span>账号状态</span>
          <strong>可用</strong>
        </div>
        <div>
          <span>当前版本</span>
          <strong>移动端预览版</strong>
        </div>
      </section>

      <form className="mobile-logout-form" action="/api/auth/logout" method="post">
        <button type="submit">
          <LogOut size={20} strokeWidth={2.3} />
          退出登录
        </button>
      </form>
    </>
  );
}
