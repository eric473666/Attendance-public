# 老师端 App 优先改造计划

本项目后续从 Web 优先逐步转为 App 优先。第一阶段聚焦老师端移动体验与架构边界整理，管理端 Web 只做必要维护，后端、数据库、权限和核心业务逻辑尽量复用。

## 当前项目评估

### 技术栈

- Next.js 14 App Router
- React 18
- TypeScript
- Prisma 5
- MySQL/MariaDB
- 账号密码登录，服务端 session cookie：`attendance_session`
- UI 主要依赖全局 CSS 和少量 `lucide-react` 图标

### 路由结构

老师端页面：

- `/teacher/today`：今日考勤
- `/teacher/week`：本周课程
- `/teacher/attendance`：我的考勤记录
- `/teacher/lessons/[id]`：课程/考勤详情
- `/teacher/lessons/[id]/attendance`：点名考勤

管理端页面：

- `/admin/dashboard`
- `/admin/today`
- `/admin/week`
- `/admin/attendance`
- `/admin/reports/monthly`
- `/admin/students`
- `/admin/students/[id]`
- `/admin/teachers`
- `/admin/classes`
- `/admin/schedules`
- `/admin/settings`
- `/admin/lessons/[id]`

登录入口：

- `/login`
- `/api/auth/login`
- `/api/auth/logout`

当前 `/` 会根据角色跳转到 `/admin/dashboard` 或 `/teacher/today`。

### 登录与权限逻辑

认证集中在 `src/lib/auth.ts`：

- `createSession()` 创建服务端 session 并写入 httpOnly cookie。
- `getCurrentUser()` 从 cookie 查 session，返回当前用户和 `teacherId`。
- `requireAdmin()` 用于管理端页面/API。
- `requireTeacher()` 已存在，但老师端当前多数页面实际使用 `requireUser()` 后手动判断。

移动端第一版可以继续复用 session cookie。进入 Capacitor 后需要重点验证：

- iOS WebView 中 cookie 是否稳定保存。
- 退出登录是否能可靠清理 cookie。
- 后台恢复后 session 过期处理。
- API 失败时是否返回移动端可识别的 JSON，而不是只做页面 redirect。

### API 与表单提交

现有接口以后台表单提交为主：

- `/api/auth/login`
- `/api/auth/logout`
- `/api/lessons/[id]/attendance`
- `/api/lessons/[id]/photos`
- `/api/lessons/[id]/photos/[photoId]/delete`
- `/api/students/*`
- `/api/teachers/*`
- `/api/classes/*`
- `/api/schedules/*`
- `/api/reports/monthly/export`

考勤业务核心在 `src/lib/lessons.ts`：

- `getTodayLessonsForTeacher()`
- `getLessonDetail()`
- `submitAttendance()`
- `syncLessonSessionsFromSchedules()`
- `syncLessonSessionsForDates()`

照片上传和校验在 `src/lib/upload.ts`。

结论：老师端 App 可以复用业务函数，但不应继续完全复用后台式 form redirect API。移动端建议新增 JSON API，保留旧接口给现有 Web 页面使用。

### UI 与组件系统

当前管理端和老师端共用：

- `AppShell`
- `LessonTable`
- `AttendanceDetail`
- `AttendanceTools`
- `PhotoPicker`
- `WeekSchedule`
- `BackButton`
- `LogoutButton`

现有 CSS 已做了一些移动端卡片化，但底层仍是 Web 后台优先：

- 老师端和管理端共用同一个 shell。
- 老师端页面仍受表格、后台导航、面板布局影响。
- 点名流程是页面表单 + radio + 传统提交。
- 复杂操作依赖 alert/confirm/redirect 错误提示。

移动端应新建老师端 App 边界，避免继续被管理端 UI 牵制。

### 数据库和后端业务边界

核心模型：

- `User` / `Session`：账号、角色、登录态
- `Teacher`：老师资料
- `Student`：学生资料
- `TeachingClass` / `ClassStudent`：班级与学生
- `CourseSchedule`：课程表规则
- `LessonSession`：具体课程实例
- `AttendanceRecord`：考勤记录
- `AttendancePhoto`：课堂照片
- `AuditLog`：考勤修改记录

移动端第一版不需要改数据库结构。可继续复用：

- 课程实例生成逻辑
- 老师权限校验
- 点名提交事务
- 照片数量和类型校验
- 修改次数限制
- 管理端 CRUD 和月报导出

## 页面保留与重写判断

### 可以废弃或重写的旧老师端 Web 形态

- `/teacher/today` 当前表格/卡片混合形态：建议重写为 App 首页/今日工作台。
- `/teacher/week` 当前横向周课表：第一版可降级为今日课程优先，后续再做移动周视图。
- `/teacher/attendance` 当前筛选面板 + 记录列表：建议重写为移动端记录流。
- `/teacher/lessons/[id]` 当前详情页：建议重写为 App 详情页，突出课程、学生、考勤结果、照片。
- `/teacher/lessons/[id]/attendance` 当前 radio 表单：建议重写为手指友好的学生列表和状态切换。

### 必须保留的管理端能力

- 管理员登录和权限控制
- 首页概览
- 今日考勤查看
- 本周课程查看
- 考勤记录查看
- 月报统计和 Excel 导出
- 学生管理
- 老师管理
- 班级管理
- 课程表管理
- 系统设置
- 现有数据迁移、种子脚本、备份说明

管理端 Web 后续只维护稳定性、必要 bug 修复和与移动端共用后端能力的兼容。

## 建议的新边界

### 路由边界

保留现有 `/admin/*`。

老师端建议逐步迁移为 App 风格路由：

- `/teacher`：重定向到 `/teacher/app`
- `/teacher/app`：今日工作台
- `/teacher/app/today`：今日课程
- `/teacher/app/lessons/[id]`：课程详情
- `/teacher/app/lessons/[id]/attendance`：考勤点名
- `/teacher/app/records`：考勤记录
- `/teacher/app/me`：我的/账号页

旧 `/teacher/today`、`/teacher/week`、`/teacher/attendance` 可以暂时保留，待移动端完整后再跳转或下线。

### 布局边界

新增老师端移动布局，不再复用 `AppShell`：

- `src/app/teacher/app/layout.tsx`
- `src/components/mobile-teacher/MobileTeacherShell.tsx`
- `src/components/mobile-teacher/MobileTopBar.tsx`
- `src/components/mobile-teacher/MobileBottomTabs.tsx`
- `src/components/mobile-teacher/LessonCard.tsx`
- `src/components/mobile-teacher/StudentAttendanceItem.tsx`
- `src/components/mobile-teacher/AttendanceStatusControl.tsx`
- `src/components/mobile-teacher/BottomActionBar.tsx`

移动端布局原则：

- 底部 Tab：工作台、课程、记录、我的
- 顶部导航：标题、返回、状态
- 底部主操作栏：提交、保存、确认
- 页面间跳转替代复杂弹窗
- Toast/inline alert 替代后台式错误页和 alert
- 按钮高度不小于 44px
- 使用 safe area padding 适配 iPhone 状态栏和 Home Indicator

### API 边界

建议新增移动端 JSON API：

- `GET /api/mobile/teacher/home`
- `GET /api/mobile/teacher/today-lessons`
- `GET /api/mobile/teacher/lessons/[id]`
- `GET /api/mobile/teacher/attendance/[id]`
- `POST /api/mobile/teacher/attendance/submit`
- `GET /api/mobile/teacher/records`
- `GET /api/mobile/teacher/profile`
- `POST /api/mobile/teacher/logout`

移动 API 应统一返回：

```ts
type MobileApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };
```

第一版可以继续用同一个 session cookie，不急于引入 bearer token。API 内部优先调用现有 `getLessonDetail()`、`submitAttendance()` 等业务函数。

## 第一版功能范围

第一版老师端 iOS App：

- 账号密码登录
- 今日工作台
- 今日课程
- 课程详情
- 班级学生列表
- 考勤点名
- 出勤、迟到、请假、缺勤状态选择
- 考勤提交
- 考勤记录
- 我的账号
- 退出登录

暂不做：

- 学生端
- 公开注册
- Apple 登录
- 推送通知
- 定位、相机权限深度能力、通讯录等敏感权限
- 离线暂存
- 生物识别登录
- 鸿蒙独立适配

照片上传如继续保留，应优先走普通文件选择，避免第一版申请复杂系统权限。

## 第一阶段实施清单

1. 建立 `codex/mobile-teacher-app` 分支。
2. 新增移动端路线文档。
3. 新增老师端移动路由骨架。
4. 新增移动端老师布局和基础组件目录。
5. 将 `/teacher/app` 首页接入现有老师今日课程数据。
6. 新增 `GET /api/mobile/teacher/home`，先复用现有数据查询。
7. 保留现有管理端和旧老师端页面不动。
8. 跑 `npm run typecheck`、`npm run build`，确认管理端未破坏。

## 第二阶段实施顺序

1. 移动登录页：可先复用 `/login`，再拆出 App 风格登录 UI。
2. 今日工作台：聚合今日课程、待提交数量、最近提交记录。
3. 今日课程列表：卡片式，突出时间、班级、学生数、状态、主操作。
4. 课程详情：移动详情页，展示课程信息、学生列表、照片、考勤状态。
5. 点名页：学生卡片 + 状态分段控制 + 一键全勤 + 底部提交栏。
6. 提交反馈：loading、防重复提交、成功态、失败态。
7. 记录页：移动端列表和轻筛选。
8. 我的页：账号信息、角色、退出登录、版本信息。

## Capacitor 引入时机

等老师端移动体验基本完成，并且浏览器移动视口验证通过后再引入 Capacitor。

Windows 阶段完成：

- 主要 UI 和业务开发
- 移动浏览器视口调试
- lint/typecheck/build
- 管理端回归

Mac 阶段完成：

- `npx cap sync ios`
- Xcode 打开 iOS 工程
- 真机测试
- Signing
- TestFlight
- App Store 上架

## iOS 审核准备

第一版尽量少权限，避免被认为只是网页套壳。需要体现明确 App 价值：

- 今日工作台
- 快速考勤
- 移动端学生列表
- 清晰提交反馈
- 老师账号页

审核备注建议说明：

- 这是学校/机构内部老师端考勤工具。
- 管理员在后台创建老师账号。
- App 不提供公开注册。
- 提供审核用老师测试账号和测试路径。

需要准备：

- 隐私政策页面
- App Store Connect 隐私数据说明
- 审核测试账号
- Bundle ID、图标、启动页、版本号

## 当前已识别风险

- 部分文件中文文案在当前终端输出中显示为乱码，需要在实际页面和文件编码层面确认，避免移动端重构继续复制乱码文案。
- 老师端当前没有独立移动 shell，共用管理端后台导航。
- 老师端 API 多为表单 redirect，不适合 App 弱网和错误处理。
- 照片上传写入本地 `public/uploads`，Capacitor 首版可以沿用服务端上传，但未来要评估对象存储和移动网络压缩。
- 当前 session cookie 方案理论上可用，但必须在 iOS WebView 真机验证持久性和退出登录行为。
- 现有 `requireTeacher()` 没有被老师端页面充分使用，移动端 API 应统一使用老师权限守卫。

