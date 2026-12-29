# Ganvas

> **Gam**e + **Can**vas —— 像拼素材一样拼游戏的浏览器内可视化创作工具
> 当前为早期 demo，方向：视觉小说 / galgame

- 🎭 **舞台 / 流程双视图**：所见即所得的立绘舞台 + 幕卡片流程图，选项拖线连分支
- **角色卡身份系统**：换一张立绘，所有出场场景同步换装
- **真图导入**：把本地图片上传作立绘，纯本地处理，不上传服务器
- **链接即玩**：游戏数据压缩进 URL，零后端，发到聊天框打开就能玩

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 产物在 dist/
```

## 技术栈

React 18 · React Flow · Vite · Web Audio（程序生成音效）· LZ-String（链接分享）

架构采用 **Schema / Runtime / Renderer** 三层分离：编辑器壳（流程图、检查器、资产抽屉、分享）与品类运行时解耦，为多品类扩展预留。
