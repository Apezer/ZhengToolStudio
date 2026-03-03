# ZhengToolStudio

一个现代化的在线工具集合平台，采用 Material Design 3 设计系统，提供纯净、无干扰的用户体验。

## 🎯 项目愿景

ZhengToolStudio 是由独立开发者用心打造的纯净工具集。我们坚持**无广告、无干扰**的产品理念，为用户提供高效、专注的在线工具体验。

## 🚀 现有功能

### 1. 无线剪切板 (Wireless Clipboard)
- 支持跨设备剪切板同步
- 房间码快速连接机制
- 实时 WebSocket 通信
- 支持文本和图片传输

### 📋 开发计划
- 更多工具持续开发中...
- 每增加一个工具将发布新版本

## 🛠 技术栈

- **后端框架**: Node.js + Express.js
- **前端样式**: HTML5 + CSS3（Material Design 3）
- **实时通信**: WebSocket (`ws` 库)
- **设计系统**: Material Design 3 (MD3) 完整 token 系统
- **主题支持**: Light/Dark Mode 完整适配

## 📁 项目结构

```
ZhengToolStudio/
├── public/
│   ├── css/
│   │   ├── global.css          # 全局样式 + MD3 设计令牌
│   │   ├── home.css            # 首页样式
│   │   └── clipboard.css       # 剪切板工具样式
│   ├── js/
│   │   ├── theme.js            # 主题切换逻辑
│   │   ├── sidebar.js          # 侧边栏状态管理
│   │   ├── donation.js         # 赞赏支持模态框
│   │   ├── ws-manager.js       # WebSocket 房间管理
│   │   ├── clipboard-app.js    # 剪切板应用逻辑
│   │   └── utils.js            # 工具函数
│   ├── images/                 # 图片资源目录
│   ├── index.html              # 首页
│   └── tools/
│       └── clipboard.html      # 无线剪切板工具页面
├── server.js                   # Express + WebSocket 服务器
├── package.json                # 项目配置文件
└── README.md                   # 本文件
```

## 🎨 设计特色

- **Gemini 风格侧边栏**: 280px 展开 → 72px 图标模式，宽度平滑过渡
- **吸顶导航栏**: 毛玻璃效果 + Material Design 3 背景透明度
- **响应式布局**: 完整的移动端/平板端/桌面端适配
- **赞赏支持模块**: MultiCard 悬停效果、四角扫描框、渐变光晕

## 🌙 主题系统

完整的浅色/深色模式支持：
- localStorage 自动保存用户偏好
- 系统主题自动检测
- 所有 MD3 色彩 token 完整切换

## 💬 赞赏支持

如果您喜欢这个项目，欢迎赞赏支持：
- 微信支付
- 支付宝

## 📦 安装与运行

### 前置要求
- Node.js >= 14.0
- npm 或 yarn

### 安装依赖
```bash
npm install
```

### 启动开发服务器
```bash
npm start
```

服务器将在 `http://localhost:3000` 运行。

## 🔄 版本控制

本项目采用以下版本管理策略：
- **第 1 版**: 无线剪切板功能完成
- **第 2 版+**: 每增加一个新工具发布一个新版本

查看所有版本：
```bash
git tag
```

## 📝 许可证

MIT License

## 👨‍💼 关于

由独立开发者维护，欢迎反馈与建议！
