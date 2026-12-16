# dsh-self-restart

给 DeepSeek Harness 桌面端（Windows）侧栏底部加一个「重启」按钮。

![DeepSeek Harness](https://img.shields.io/badge/DSH-%5E0.3.0--rc.2-blue)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)

## 做什么

- 侧栏底部、设置按钮旁边多一个「重启」按钮；窄栏只显示图标。
- 点击弹出确认框，确认后向本地服务发 `POST /api/dsh-self-restart/restart`。
- Host 端通过 Windows WMI（`Win32_Process.Create`）把后台 PowerShell 小助手（`restart-helper.ps1`）放到桌面应用的 Job 对象之外启动；小助手稍等约 2.5 秒（先让确认响应回到界面）后结束所有 `DeepSeek Harness.exe` 进程，再以原可执行文件路径重新启动桌面应用。
- `GET /api/dsh-self-restart/alive` 返回当前 Host pid，用于确认进程是否换新。

## 要求

- Windows 桌面版（Electron）。Host 通过 `DSH_DESKTOP_NODE_EXECUTABLE`（若设置）或 Electron 自己的 `process.execPath` 找到桌面可执行文件；普通命令行 `dsh web`、非 Windows 环境不可用。
- DSH `^0.3.0-rc.2`。
- 重启会中断当前正在进行的回答与任务，确认前请先把要紧的内容看完。

## 安装插件

先把仓库下载到本地（`Code` → `Download ZIP`，或 `git clone`）：

```powershell
git clone https://github.com/Byechun/dsh-self-restart.git
```

然后在 DSH 里安装仓库根目录：

- 桌面端：**Plugins** → **Add plugin**，选择 `dsh-self-restart` 文件夹。
- 或者在会话里让 Agent 执行：`plugin_manager action=install_bundle target=<克隆出来的 dsh-self-restart 绝对路径>`。

安装后在 **Plugins** 里确认 `dsh-self-restart` 处于启用、active 状态；侧栏没立刻出现按钮的话刷新一次页面。

## 附带一个 DSH skill

仓库里的 `skills/dsh-self-restart/SKILL.md` 是给 Agent 用的安装、验证和排错指引，不是重启按钮本身。想要的话把整个 `skills/dsh-self-restart/` 文件夹放到：

- 项目级：`<项目>/.dsh/skills/dsh-self-restart/`
- 用户级：`~/.dsh/skills/dsh-self-restart/`

本地技能目录需要 profile 启用了 `@deepseek-ai/dsh-skill-filesystem`（DSH 只扫描技能根目录下一层的 `<name>/SKILL.md`）。

## 说明与排错

- 小助手脚本默认把日志写到 `%TEMP%\dsh-self-restart-helper.log`。
- 小助手必须由 WMI 创建：直接作为 Host 子进程启动会继承桌面应用的 Windows Job，杀完 Host 后小助手自己也会被终止，日志里就只有 `stopped pid=` 没有 `relaunched:`。
- 只会在 `payload.confirm === true` 时真正重启；开发时可传 `{"confirm": true, "dryRun": true}` 只检查可执行文件与助手脚本。
- 如果重启失败，先看日志里有没有 `stopped pid=` / `relaunched:`；再确认 `%TEMP%\dsh-self-restart-helper.log` 是否被占用。
- 该按钮不依赖 renderer 的 Electron preload 能力，浏览器里打开同一 Host 也会显示，但非 Windows 桌面环境会返回 `unsupported-platform`。
