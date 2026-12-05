# PROLOGUE · 御剑入云 v0.1
状态：独立本地候选，真实 Babylon.js 渲染待验，不是正式上线版本。
玩家反馈：前两款实验低龄、方块感、等待时间长；本项目不再追求极小体积，不做伪3D，不预先堆叠任务、经济、境界。用户授权自主开发，宿主/服务实际权限和网络限制仍适用。
实现：固定 Babylon.js 8.0.0，连续地形三角网格、顶点地表色、河流、雾/云、PBR材质、御剑人物原创截面曲面（非骨骼动画、非商业级资产），跟随相机，灵环、冲刺/灵力、山体安全高度、重飞、合成风声与命中反馈；横屏优先，触控拖动、摇杆、御风按钮与键鼠。仅一段飞行路线，不含战斗、修仙成长、存档、联机。
依赖：正式入口先尝试 vendor/babylon.js，再尝试固定版本 cdnjs。独立 preview 内联本项目 JS，仅向固定 CDN 加载引擎。无内置引擎包。离线需预先获得引擎并保存到 vendor/babylon.js。Babylon.js Apache-2.0，来源 https://cdnjs.com/libraries/babylonjs/8.0.0 。正式发布需审查依赖完整性、许可证及本地锁定资产。
证据：tests/flight.test.cjs 真实独立逻辑测试，evidence/flight-results.json；模拟命中8/8、23.8秒，无操作0/8、36.52秒，撞山策略45次安全接触；同输入重放一致。tests/browser_failure.py 用 Chromium 模拟阻断引擎网络，三个视口错误提示及重试按钮检查通过，见 evidence/browser-failure.json。不是成功渲染证据。环境 DNS/npm/CDN 获取失败，未运行 Babylon.js 场景、未做真实截图、未确认GPU、移动端性能、实际音频或人体体验。下一步优先实际引擎启动、目视验收飞行场景、输入/重飞和GPU，若画质不够，直接进入真正3D资产生产，而非堆玩法。

## GitHub 试玩接力
仓库 Frica01/immortal-ascension，用户已授权公开 Pages 预览。首个提交 9dafa6ee67f3ba8f90604dc82292c0b9cefcb74a；index.html 为独立预览原样同步，固定 CDN Babylon.js 8.0.0。此轮新增 GitHub CI：本地 npm 安装固定版本、软件 WebGL 启动/输入/重飞截图与逻辑回归。真实 GPU、设备、上线访问及 CI 结论均须按实际证据确认。原始完整工程和历史本地证据保留于 immortal-flight-source.zip；仓库未上传原始压缩包或未验证的二进制资产。以下旧文档中的本地入口说明是原始工程说明；当前线上入口为根目录 index.html。开发候选，不是正式发行。
