# 我欲成仙 · 御剑入云
## 快速试玩
有网络的电脑：解压后运行 `python -m http.server 8080`，访问 http://localhost:8080/ 。默认先加载 vendor/babylon.js，失败则使用固定版本的 cdnjs。需要支持 WebGL 的浏览器。
也可以直接打开独立试玩 HTML（另行提供），首次需联网加载 Babylon.js。
## 本地引擎
从 https://cdnjs.com/libraries/babylonjs/8.0.0 获取 babylon.js 放在 vendor/babylon.js，或在有网络的终端运行 `npm install --ignore-scripts --no-audit --no-fund` 后将 node_modules/babylonjs/babylon.js 复制到该路径。依赖版本 8.0.0。此安装命令尚未在本环境联网执行。第三方引擎许可 Apache-2.0；本包未包含引擎二进制/脚本。
## 操作
WASD/方向键或者拖动屏幕进行横移、升降；空格/御风按钮加速。穿过8道金色灵环，抵达终点可重飞。横屏优先。
## 测试
`node tests/flight.test.cjs`；可选安装 Python Playwright 与 Chromium 后运行 `python tests/browser_failure.py`（只测网络失败处理）。
当前版本是未完成真实引擎验收的候选。详见 CONTEXT.md。

## GitHub 试玩接力
仓库 Frica01/immortal-ascension，用户已授权公开 Pages 预览。首个提交 9dafa6ee67f3ba8f90604dc82292c0b9cefcb74a；index.html 为独立预览原样同步，固定 CDN Babylon.js 8.0.0。此轮新增 GitHub CI：本地 npm 安装固定版本、软件 WebGL 启动/输入/重飞截图与逻辑回归。真实 GPU、设备、上线访问及 CI 结论均须按实际证据确认。原始完整工程和历史本地证据保留于 immortal-flight-source.zip；仓库未上传原始压缩包或未验证的二进制资产。以下旧文档中的本地入口说明是原始工程说明；当前线上入口为根目录 index.html。开发候选，不是正式发行。
