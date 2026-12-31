# Ganvas 架构决策记录（ADR）与模块地图

> Ganvas = Game + Canvas。浏览器内的可视化游戏创作工具，当前主方向：**像素 RPG / 视觉小说的素材工作台与场景组装**。
> 本文档只含技术架构；产品路线与决策过程不在仓库内。

## 定位一句话

生成器们（agent-sprite-forge / 即梦 / LiblibAI / PixelLab …）负责产出素材，**Ganvas 负责让任何人在自己的游戏里当场看到、改到、锁住风格**——测试、组装、迭代的画布层。

## 架构决策（ADR）

### D1 · 三件套分层：Schema / Runtime / Renderer

每个游戏品类 = 一组配置，编辑器壳不感知品类细节。

| 层 | 职责 | 位置 |
|---|---|---|
| Schema | 品类字段契约（幕/地图/实体…） | `src/schema/*.js` |
| Runtime | 品类无关算法（图遍历、移动碰撞、触发） | 同上 `runtime` 导出 |
| Renderer | 品类呈现（舞台 / 网格地图） | `src/views/*` |

现状：`galgameSchema`（对话舞台）与 `pixelRPGSchema`（网格地图）两个品类已按此接入。

### D2 · 编辑器壳品类无关

流程画布（React Flow）、检查器、资产抽屉、候选-采用循环、分享、参考图面板——全部只读 Schema 契约渲染，新增品类零改动。

### D3 · 模板注册表

`模板 = { id, schemaId, build, unlocked }`（`src/data/templates.jsx`）。UI 只渲染 unlocked；新品类 = 新 schema 三件套 + 注册表登记，禁止无 schema 的占位条目。

### D4 · 纯前端优先（零后端原则）

数据持久化 = localStorage；分享 = LZ-String 压缩进 URL hash；音效 = Web Audio 程序生成；默认素材 = Canvas 程序绘制。**后端属于扩展阶段**（小游戏发布链腿触发时另行评审），不因便利提前引入。

### D5 · 生成器定位：一级工作流，不是内置功能

Ganvas 不内置、不自研、不转售生成能力。生成器以"工作流预设卡 + 导入桥"接入：

- 现状：参考图面板提供工作流预设（agent-sprite-forge / 即梦·可灵 / LiblibAI·ComfyUI）+ 提示词模板 + 本地图片导入
- 演进项：File System Access API 目录导入（用户选生成器输出目录，画布内直接浏览新素材）——仍是纯前端

**理由**：生成模型层是全行业最快变化的层（反模式：进入快变层与团队赛速）；自建生成后端 = 算力成本 + 维护负债 + 被上游能力吸收。画布/测试/组装层是慢变的集成层。

### D6 · agent-sprite-forge 的关系

上游发电机（14.9k★，MIT，agent 技能包），**一级生成工作流而非核心模块**。Ganvas 的价值位于其下游：它产出得越标准（横向 sprite sheet、Aseprite/Tiled 导出），Ganvas 的导入与测试体验越好。不 fork、不嵌入运行时、不包装成服务。

### D7 · 素材身份系统

角色卡 = 资产身份：场景引用卡片（引用非拷贝），换装/换动作表全场景同步。这是"AI 直出之后改一步"体验的根基。

### D8 · 工程纪律

自用验收（作者全流程实测）先于任何外部试用；外部试用前先过作者全流程自用验收（dogfooding）；下一层建造以验收结论为前提。

## 模块地图（真实代码结构）

```
src/
├── schema/            # D1 契约层
│   ├── galgameSchema.js     # 视觉小说：幕/选项/结局 + 图遍历
│   └── pixelRPGSchema.js    # 像素 RPG：地图/实体/触发 + 移动碰撞
├── views/             # Renderer
│   ├── StageView.jsx        # galgame 舞台（所见即所得）
│   ├── FlowView.jsx         # 流程图（React Flow，多节点类型挂载点）
│   ├── PlayMode.jsx         # galgame 试玩运行时
│   └── RPGStage.jsx         # 像素 RPG 世界（移动/触发/素材测试）
├── components/        # D2 品类无关编辑器壳
│   ├── TopBar.jsx  Toasts.jsx
│   ├── Inspector.jsx        # 情境检查器
│   ├── Cards.jsx            # 角色卡抽屉/弹窗/候选-采用
│   └── SheetUploadBox.jsx   # sprite sheet 导入（帧参数+预览）
├── art/               # 程序化美术与资产出口
│   ├── CharacterSVG.jsx     # 参数化立绘
│   ├── CardPortrait.jsx     # 立绘统一出口（真图优先）
│   ├── SpriteAnim.jsx       # sprite sheet 帧动画播放器
│   ├── PixelHero.jsx        # 8-bit 主角
│   └── BgSVG.jsx            # SVG 场景库
├── lib/               # 纯逻辑
│   ├── share.js  timing.js  sfx.js  sheet.js
├── store.jsx          # useReducer 单一数据源 + localStorage 持久化
└── data/templates.jsx # D3 注册表
```

数据流：模板注册表 / 分享 hash → store → 编辑器壳 + Renderer → persist(localStorage)。

## 扩展路径（新品类接入步骤）

1. `src/schema/<品类>Schema.js`：字段契约 + runtime
2. `src/views/<品类>Stage.jsx`：渲染器（复用壳组件）
3. `src/data/templates.jsx` 登记模板（`unlocked` 按发布节奏）
4. TopBar/Shell 按 schemaId 路由

## 已知技术债

- `vite build` 完成后进程不退出（产物完好，CI 需 timeout 包裹）
- SpriteAnim 假设方形帧、横向单行 sheet（上传框有提示）
- RPG 关卡为手工预置数据，无关卡编辑器（属扩展阶段决策）

## 界面设计方向（v0.2 皮肤 pass 范围）

- Design tokens：`--bg/--panel/--panel2/--line/--text/--sub/--accent/--ok/--warn/--danger`（暗色编辑器 + 暖色试玩双语境）
- 布局系统：三段式工作台（资产抽屉 / 主视图 / 情境检查器）+ 常驻预览
- 模板选择页（门面）重设计：大预览 + 品类分组
- 字阶与间距标尺统一（12/16/24 栅格）
- 组件状态补全：hover/active/disabled/空态/加载态
