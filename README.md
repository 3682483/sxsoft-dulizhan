# ES6 Express Demo

一个基于 Express.js 的现代化 Web 应用演示项目，使用 ES6 模块语法和现代 JavaScript 特性构建。

## 🚀 项目特性

- **ES6 模块支持**: 使用原生 ES6 import/export 语法
- **现代化架构**: 模块化的路由配置和中间件管理
- **开发友好**: 集成 nodemon 热重载和 Prettier 代码格式化
- **错误处理**: 统一的错误处理中间件
- **CORS 支持**: 跨域资源共享配置
- **环境配置**: 使用 dotenv 管理环境变量
- **模板引擎**: 集成 EJS 模板引擎

## 📁 项目结构

```
es6-demo/
├── app.js                 # 应用主文件
├── bin/
│   └── www               # 服务器启动文件
├── config/
│   └── routes.js         # 路由配置
├── middlewares/
│   └── error-handler.js  # 错误处理中间件
├── routes/
│   ├── index.js          # 首页路由
│   └── users.js          # 用户路由
├── views/
│   ├── index.ejs         # 首页模板
│   └── error.ejs         # 错误页面模板
├── public/               # 静态资源目录
├── .env                  # 环境变量配置
├── .prettierrc.json      # Prettier 配置
└── package.json          # 项目依赖配置
```

## 🛠️ 技术栈

- **Node.js**: JavaScript 运行时环境
- **Express.js**: Web 应用框架
- **EJS**: 模板引擎
- **Morgan**: HTTP 请求日志中间件
- **CORS**: 跨域资源共享
- **Cookie Parser**: Cookie 解析中间件
- **Dotenv**: 环境变量管理
- **Nodemon**: 开发时自动重启
- **Prettier**: 代码格式化工具

## 📦 安装依赖

```bash
npm install
```

## 🚀 启动应用

### 开发模式

```bash
npm start
```

应用将在 `http://localhost:3000` 启动，支持热重载。

## 🔧 可用脚本

- `npm start`: 启动开发服务器（使用 nodemon）
- `npm run format`: 使用 Prettier 格式化代码

## 🌐 API 端点

- `GET /`: 首页，渲染 EJS 模板
- `GET /users`: 用户列表接口

## ⚙️ 环境配置

项目使用 `.env` 文件管理环境变量：

```env
NODE_ENV=development
PORT=3000
```

## 🎨 代码风格

项目使用 Prettier 进行代码格式化，配置如下：

- 不使用分号
- 使用单引号
- 行宽限制为 100 字符

运行 `npm run format` 可自动格式化所有代码文件。

## 📝 开发说明

### 添加新路由

1. 在 `routes/` 目录下创建新的路由文件
2. 在 `config/routes.js` 中注册新路由

### 错误处理

项目使用统一的错误处理中间件，支持开发和生产环境的不同错误显示方式。

### 静态资源

静态文件放置在 `public/` 目录下，可直接通过 URL 访问。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request 来改进这个项目。

## 📄 许可证

本项目为演示项目，仅供学习和参考使用。
