# 大学物理交互实验室

公开演示：**https://xin02350-eng.github.io/university-physics-lab/**

48 个交互模型、144 组范例，包含力学、电磁学、波动、热学及近代物理。支持中文 / English、三维器件、二维分析、范例引导、参数比较与数据导出。

本仓库发布 v43 性能优化版本，并保留三维渲染源码和回归检查。数字和图像为模型计算或结构示意，具体假设与适用范围见各实验说明。实验笔记和项目保存在访问者自己的浏览器中。

## 本地查看

通过任意静态 HTTP 服务打开根目录 index.html。网站通过 GitHub Pages 从 main 分支根目录公开发布，.nojekyll 保留静态文件路径。

## 结构

- models/：数值模型
- index.html：交互实验入口
- 48-model-review.html：器件图库
- experiment-examples.html：范例对照
- assets/models/：48 份独立三维模型

原有资源来源说明随 assets/ 保留。

## 设备与浏览器兼容

- WebGL 2：沿用完整器件、物理材质、环境照明和后处理。
- WebGL 1：使用同一份器件和动画，固定 Three.js r162，采用兼容玻璃、阴影和抗锯齿。折射和遮蔽效果有区别，实验参数、几何结构和计算保持一致。
- 无可用 GPU、着色器编译失败：自动进入可操作的二维分析，仍可调整参数、查看结果和导出记录。
- 图形上下文恢复后重建环境反光，并保留时间、条件和视角。后台停止推进实验与绘制，回到前台不会跳过离开的时间。
- 三维程序按需加载；程序和器件资源有限次重试。器件 SHA-256 校验失败也会重试。离开模型或切到二维会取消未完成的器件请求。
- 小屏、触摸操作、横屏演示和减少动态效果设置均有适配。加载中的结构预览始终与交互三维区分。

验证范围与边界见 [兼容检查记录](docs/compatibility-20261208.md)。WebKit/iPhone 模拟不等同于实体 iPhone 或 Safari 实机验收；网络限速测试不代表所有网络环境。

## 构建和检查

需要 Node.js 和 npm。依赖版本由 package-lock.json 固定：

```sh
npm ci
npm run build
python -m http.server 50870
```

另一个终端安装测试浏览器后运行检查：

```sh
npx playwright install chromium firefox webkit
npm run test:packed
npm run test:intent
npm run test:boot
npm run test:idle
npm run test:browsers
npm run test:recovery
npm run test:platform
npm run test:gl1
npm run test:exports
npm run test:parity
```

默认测试地址为 http://127.0.0.1:50870/，报告写入 test-results/。可通过 PHYSICS_TEST_URL、PHYSICS_REPORT_DIR 修改；已有 Chrome/Edge 可通过 PHYSICS_CHROME_EXECUTABLE、PHYSICS_EDGE_EXECUTABLE 指定。test:parity 对照仓库中的 v38 固定提交，需保留该提交的 Git 历史。


## v41 加载与绘制

修改源码后执行 npm run build。入口由 entry-files.json 确定，生成 exhibit.js 和 exhibit.css。渲染器仍在首次打开模型时按需请求。48 份 .glb.p1 为原始器件的无损压缩文件，需以二进制方式提供，不能额外设置 Content-Encoding: gzip。浏览器还原后按原清单校验，校验成功才持久缓存，下载或解码失败可重试原 GLB。修改原始器件时须同步更新精确模型清单中的哈希和版本 URL。

播放时省去屏幕空间环境遮蔽，磁偏转静态装置复用阴影。暂停及导出时使用完整渲染。性能因设备而异。运行 npm run test:packed 可验证全量模型的字节一致性与二次访问缓存。


## v42 交互响应

桌面设备在鼠标悬停或键盘聚焦 260 毫秒后，每个页面最多预取一份模型。触屏、节省流量、已知慢速网络和后台页面跳过预取。预取不创建图形上下文。打开实验后复用已有请求。

拖动滑块时更新数值和图表，释放或停顿 160 毫秒时提交三维装配。调整期间暂停三维时钟并阻止导出过期画面。电子束和光电效应仪表使用对应参数的静态读数，粒子运动仍随时间更新。实验入口脚本和样式的网络错误各重试一次，执行中断的程序不重复执行。


## v43 场景复用与按需更新

实验室在参数、时刻、语言、画布尺寸与像素密度不变时复用二维画面。普通装置切换语言只更新文字和显示状态。将文字绘入纹理的相对论、概率和核物理面板仍按需重新生成。动态构件在同一个装置内共用相同半径的球体和圆柱几何，变形的曲线仍有独立缓冲区。

支持原生 gzip 解压的浏览器使用异步解压，旧浏览器保留兼容解码。模型校验完成时再次检查当前实验与页面可见性，放弃已经离开的场景。桌面直接打开实验的链接时，满足设备条件可提前请求主渲染程序。普通像素密度下使用原校标 JPEG 内嵌的预览图，高密度屏保留原图。附录页使用现有实验室页签图标。

运行 npm run test:idle 可检查语言切换后仪器节点、相机和读数的保留，以及暂停、调整窗口、恢复播放时的画布刷新。
