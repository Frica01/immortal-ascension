# 开发记录
## PROLOGUE · 御剑入云 v0.1
根据《一弹入魂》《暴力拆迁》反馈，转向复杂3D。采用 Babylon.js 8.0.0 而非 Canvas 投影。先实现御剑飞行实验：三维山谷、江河、雾气、8道灵环、实时升降/侧移/冲刺、结算重飞。程序化曲面角色只是原创首轮占位资产，未宣称高精度骨骼模型。使用 V5.0 engine-other、craft-design、style-realistic、craft-playtest。独立飞行模型经 Node 测试；Chromium 只验收引擎断网失败路径。引擎文件获取受运行环境网络限制，未完成3D实机画面。停止于候选交付，不自动部署、不创建仓库、不打APK。

## GitHub 试玩接力
仓库 Frica01/immortal-ascension，用户已授权公开 Pages 预览。首个提交 9dafa6ee67f3ba8f90604dc82292c0b9cefcb74a；index.html 为独立预览原样同步，固定 CDN Babylon.js 8.0.0。此轮新增 GitHub CI：本地 npm 安装固定版本、软件 WebGL 启动/输入/重飞截图与逻辑回归。真实 GPU、设备、上线访问及 CI 结论均须按实际证据确认。原始完整工程和历史本地证据保留于 immortal-flight-source.zip；仓库未上传原始压缩包或未验证的二进制资产。以下旧文档中的本地入口说明是原始工程说明；当前线上入口为根目录 index.html。开发候选，不是正式发行。
