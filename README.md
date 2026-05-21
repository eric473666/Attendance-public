# 培训考勤管理系统

面向教培机构内部使用的考勤、排课、课消与账号管理系统。

## 技术栈

- Next.js 14
- React 18
- TypeScript
- Prisma 5
- MariaDB / MySQL
- xlsx

## 安全说明

本仓库不保存真实生产环境信息。以下内容必须只保存在服务器、本地私有文档或密码管理器中，不要提交到 Git：

- `.env` 与真实 `DATABASE_URL`
- VPS 公网 IP、内网 IP、NAS 地址、SSH 用户名、SSH key 路径
- 真实域名解析、反向代理细节、部署目录
- 备份脚本路径、备份目录、远端同步目标
- 数据库账号密码、管理员初始密码、老师或学生真实密码
- 上传文件、课堂照片、运行日志

`.gitignore` 已忽略 `.env`、`.next`、`public/uploads`、`dev-*.log`、`mobile/` 等本地或生成内容。

公开仓库中只应保留泛化部署步骤和示例配置。真实服务器资料请另存在本地私有文档。

## 本地开发

安装依赖：

```bash
npm install
```

准备环境变量：

```bash
cp .env.example .env
```

`.env` 示例：

```env
DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/DATABASE"
```

生成 Prisma Client：

```bash
npm run db:generate
```

执行数据库迁移：

```bash
npm run db:deploy
```

启动开发服务：

```bash
npm run dev
```

默认访问地址：

```text
http://localhost:3000
```

## 常用命令

```bash
npm run typecheck
npm run build
npm run db:generate
npm run db:deploy
npm run db:seed
```

如需清理或重新生成测试数据，请优先使用项目内已有脚本，并确认目标数据库是本地或测试库。

## 数据库初始化示例

以下仅为示例，请替换为真实但不提交的数据库名、用户名和强密码：

```sql
CREATE DATABASE <database_name>
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER '<database_user>'@'localhost'
  IDENTIFIED BY '<strong_password>';

GRANT ALL PRIVILEGES ON <database_name>.*
  TO '<database_user>'@'localhost';

FLUSH PRIVILEGES;
```

## 生产部署要点

生产环境建议：

- 使用服务器本地 `.env` 保存真实连接串。
- 使用进程管理工具运行 `npm run start`。
- 部署前执行 `npm run typecheck` 和 `npm run build`。
- 数据库迁移使用 `npm run db:deploy`，不要在生产环境随意重置数据库。
- 上传目录、日志目录、备份目录应放在 Git 仓库之外，或确保被 `.gitignore` 忽略。

泛化部署流程：

```bash
git clone <repo-url> <app-dir>
cd <app-dir>
npm ci
cp .env.example .env
npm run db:generate
npm run db:deploy
npm run build
npm run start
```

## 备份建议

生产环境至少备份：

- 业务数据库
- 上传文件目录
- 生产环境 `.env`
- 反向代理配置

建议保留：

- 本机滚动备份
- 远端异地备份
- 定期恢复演练记录

备份目标、账号、IP、SSH key 路径和脚本路径不要提交到仓库。

## 主要页面

管理端：

- `/admin/dashboard`
- `/admin/today`
- `/admin/week`
- `/admin/records`
- `/admin/students`
- `/admin/teachers`
- `/admin/classes`
- `/admin/schedules`
- `/admin/change-requests`
- `/admin/billing`
- `/admin/teacher-settlement`
- `/admin/settings`

老师端：

- `/teacher/app`
- `/teacher/app/today`
- `/teacher/app/week`
- `/teacher/app/records`
- `/teacher/app/change-requests`
- `/teacher/app/me`

学生端：

- `/parent/app`
- `/parent/app/lessons`
- `/parent/app/attendance`
- `/parent/app/photos`
- `/parent/app/me`

## 账号说明

测试账号由 seed 脚本生成，仅用于本地或测试环境。公开部署前必须修改或禁用默认密码。

学生账号随学生信息保存，账号名默认使用学生姓名。老师账号和学生账号密码可在对应端“我的”页面修改；管理员也可以在后台查看账号名并重置密码。

## 业务模块

当前系统覆盖：

- 统一课次与场次模型
- 管理端课程表与课程变更审批
- 老师端点名考勤、照片上传、调课和临时加课申请
- 学生管理、老师管理、班级管理
- 学生课时账户、购买批次、FIFO 扣课流水
- 老师工资结算
- 学生端课时、出勤、照片查看预留

## 注意事项

- 不要提交 `.env`、上传文件和运行日志。
- 不要在 README 或代码注释中写入真实服务器信息。
- 不要把生产数据库、SSH、NAS、对象存储等真实凭据放入示例文件。
- 如果仓库曾经公开过真实信息，应同时处理 Git 历史记录，并轮换相关密钥和密码。
