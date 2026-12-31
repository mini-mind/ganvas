# Ganvas 架构决策记录（ADR）与模块地图

> Ganvas = Game + Canvas。左侧 Agent 对话、右侧无限画布的像素游戏素材工作台：Agent 建卡、用户选版本、选定版本直接进试玩。
> 本文档只含技术架构。

## 定位一句话

生成归外部工具，Ganvas 负责**把每一次生成结果变成有身份、有版本、能当场进游戏看效果的素材卡**，并用 Agent 把流程串起来。

## 架构决策（ADR）

### D1 · Agent 驱动画布

对话在左、画布在右。Agent 不直接操作 UI，只产出两类东西：`messages`（给用户看）和 `actions`（改项目数据）。动作白名单：`stage / style / select / group / asset / version / preview / wire`。UI 只负责渲染数据和把用户输入转成一次 `turn`。

### D2 · 素材身份与版本

素材节点 = 身份：`{ kind, name, agent, prompt, versions[], sel }`。每次生成追加一个 `version`，`sel` 指向"交给试玩的版本"。试玩节点按槽位（hero / npc / scene / vfx）引用素材 id，读取其 `versions[sel]`——换版本即时同步，不复制数据。

### D3 · 双脑：脚本脑与接入模型脑

- **脚本脑**（演示模式，默认）：按阶段推进的预设对话 + 中文关键词 → 参数解析。零依赖、可离线、行为可预期。
- **接入模型脑**：用户自己的 API Key（OpenAI / Anthropic 兼容），浏览器直连服务商，不经任何服务器；模型按系统提示词里的 JSON 协议输出 `reply / choices / actions`，经白名单校验后落地。
- 两脑接口一致：`turn(project, input) → { messages, actions, ui? }`，切换只看有没有 Key。

### D4 · 程序化生成器 = 演示模式的"生成"

角色（参数化 16×16 四方向行走表）、场景（主题 × 时段 × 密度的 256×144 背景 + 20×12 逻辑网格）、特效（6 类 8 帧 sheet）均由 Canvas 程序绘制；画风（农场 / GB / 暗黑）是像素级后处理。程序化版本只存参数，图片可随时重建——这也是分享链接能压到几 KB 的原因。

### D5 · 零后端

持久化 = localStorage；分享 = LZ-String 压缩进 URL hash（程序化图片剥离、打开时重建）；上传图降采样到 384px 内联。Key 只存本机。

### D6 · 生成器定位

Ganvas 不内置生图。素材卡的「提示词」页负责生成英文提示词、复制、下载当前版本、上传替换；外部生成器的输出拖回卡片即成为新版本。

## 模块地图

```
src/
├── App.jsx  main.jsx  store.jsx     # 入口 + 单一数据源（useReducer）、持久化、分享、turn 调度
├── agent/
│   ├── agents.js                    # Agent 注册表（专属色 / 职责 / 对应素材类型 / 分组）
│   ├── apply.js                     # 动作 → 项目数据（建分组 / 建卡 / 加版本 / 组装试玩 / 接线）
│   ├── script.js                    # 脚本脑：阶段流程 + 中文修改解析
│   └── llm.js                       # 接入模型脑：协议提示词 / 请求 / JSON 解析与校验
├── pixel/
│   ├── sprite.js  scene.js  vfx.js  # 程序化生成器
│   ├── style.js                     # 画风后处理
│   └── version.js                   # 版本构造 / 重建 / 提示词
├── canvas/
│   ├── CanvasPage.jsx               # 图标栏 + 对话面板（可拖宽）+ 画布
│   ├── CanvasView.jsx               # React Flow：点阵背景 / 阶段导航 / 工具条 / 添加菜单 / 镜头
│   ├── AssetNode.jsx  GroupNode.jsx PreviewNode.jsx  SpritePreview.jsx
│   ├── ChatPanel.jsx  Dock.jsx  PlayMode.jsx
│   └── layout.js                    # 卡片尺寸 / 分组网格
├── home/  Home.jsx  Settings.jsx    # 首页 / 接入模型
└── lib/   MiniGame.js  img.js       # 试玩引擎 / 图片工具
```

数据流：首页或分享链接 → store → Agent turn → actions → 项目数据 → React Flow 画布 + 对话面板 → persist。

## 扩展路径

- **新 Agent**：`agents.js` 登记（专属色 + 职责），在脚本脑加阶段、在 `apply.js` 复用现有动作；接入模型脑只需在系统提示词里加一行职责。
- **新素材类型**：`pixel/` 加生成器 + `version.js` 的 buildVersion/rebuildVersion 分支 + `layout.js` 卡片尺寸 + 试玩引擎新槽位。
- **真图生成**：在 `version` 的来源上多加一个 `gen` 类型即可，画布 / 版本 / 试玩链路不变。

## 已知技术债

- `vite build` 完成后进程不退出（产物完好，CI 需 timeout 包裹）
- 脚本脑只认固定词汇表（颜色 / 发型 / 帽子 / 道具 / 主题 / 时段 / 特效类型）
- 试玩地图固定 20×12、与背景图近似对齐；特效 sheet 假定单行
- 接入模型脑只在本地 mock 上验证过 OpenAI 兼容与 Anthropic 两条请求，未对真实服务商做过端到端测试
- 上传图进入分享链接时内联在 URL 里，大图会很长
