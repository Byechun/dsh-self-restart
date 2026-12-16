# 重启应用

在侧栏底部（设置按钮旁边）放一个「重启」按钮，窄栏时只显示图标。

点击后弹出确认框。确认后由后台 PowerShell 小助手等待片刻，结束当前 DeepSeek Harness 进程并重新启动桌面应用；随后应用和 Host 会重新打开。

- 需要桌面版（Windows Electron）环境。
- 重启会中断当前正在进行的回答与任务，请先保存好要保留的内容。
- 重启助手脚本位于插件目录的 `restart-helper.ps1`，日志默认写到 `%TEMP%\dsh-self-restart-helper.log`。
