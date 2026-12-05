# 原创 3D 资产源
jianghu-mesh.js 以米为单位，Y 向上、+Z 向前；运行时 Babylon VertexData 导入。角色 21 部件、4669 顶点、7456 三角面；松树每种 14 部件、1467 顶点、2240 三角面，运行时按材质合并实例化。每个网格有位置、UV、索引，Babylon 计算法线。曲面、程序纹理原创，不复制既有 IP。布片/头发为层级旋转，非真实布料物理或蒙皮；资产未经过人类美术师审核。后续可将几何导出 GLB 并引入骨骼动画，但本轮不改变引擎和加载器。

## ASCENSION II 原创 GLB
`node assets/cultivator-glb.js cultivator.glb` 导出真正 glTF 2.0 二进制；源为江湖曲面模型。24个关节，21个 primitive，JOINTS_0/WEIGHTS_0、inverseBindMatrices、法线、UV、PBR材质、Glide/Surge 循环关键帧。原坐标以 Y up +Z forward 为准，导出时镜像 X 配合 Babylon 左手系导入。固定双脚/飞剑锚点、上身/袖/袍/发及丝带蒙皮；不是物理布料、动作捕捉或艺术家手工高模。运行时通过 Babylon.js 8.0.0 官方 loaders 读取生成 GLB，CI 同时验证磁盘 GLB 与 Blob 方式。独立模型不含场景动态织物纹理和原飞剑（游戏侧锚定）。保留原几何源和导出器，未引入第三方人物模型。

## ASCENSION III 环境资产
`mountain-world.js` 原创确定性高度采样、连续法线及岩/林顶点色、周期多尺度噪声纹理、真实河道横截面网格、曲枝针叶三角网格和林群布局。内侧与 Flight.height 完全共享，外圈超过 ±230m 才添加远山起伏，玩家横向范围 ±98m 不变。云以不规则噪声 alpha 多层三维面片构建，不是体积云。所有生成源可编辑，无新增外部素材/依赖。

## ASCENSION IV
wind-flight.js 是纯表现模块。三档松树 LOD 基于原始连续枝条及完整针叶小组，保留所有树木位置、根网格和近景几何，52/128m 为初始试验阈值（待实际视觉和性能调校）。Babylon 原生实例 LOD 参考 https://doc.babylonjs.com/features/featuresDeepDive/mesh/LOD 。两条固定26段历史的剑气网格、16条世界空间风线、按速度/俯冲响应的相机参数；低动态禁用风线/滚转/FOV变化。无物理改动。