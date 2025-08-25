# Prisma ORM 使用指南

本文档详细介绍了在 ES6 Express 项目中如何使用 Prisma ORM 进行数据库操作。

## 📋 目录

- [简介](#简介)
- [安装与配置](#安装与配置)
- [数据模型](#数据模型)
- [数据库操作](#数据库操作)
- [API 接口](#api-接口)
- [常用命令](#常用命令)
- [最佳实践](#最佳实践)

## 🚀 简介

Prisma 是一个现代化的数据库工具包，提供了类型安全的数据库客户端、直观的数据建模和强大的迁移系统。在本项目中，我们使用 SQLite 作为数据库，通过 Prisma 进行数据操作。

## ⚙️ 安装与配置

### 1. 依赖安装

```bash
npm install prisma @prisma/client
```

### 2. 初始化 Prisma

```bash
npx prisma init
```

### 3. 环境配置

在 `.env` 文件中配置数据库连接：

```env
# Database
DATABASE_URL="file:./dev.db"
```

### 4. Schema 配置

`prisma/schema.prisma` 文件配置：

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

## 📊 数据模型

### User 模型

```prisma
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  name      String?
  posts     Post[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### Post 模型

```prisma
model Post {
  id        Int      @id @default(autoincrement())
  title     String
  content   String?
  published Boolean  @default(false)
  author    User     @relation(fields: [authorId], references: [id])
  authorId  Int
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### 字段说明

- `@id`: 主键标识
- `@default(autoincrement())`: 自增主键
- `@unique`: 唯一约束
- `@default(now())`: 默认当前时间
- `@updatedAt`: 自动更新时间戳
- `@relation`: 定义关系字段

## 🔧 数据库操作

### 数据库连接模块

`utils/db.js`:

```javascript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

### 基本 CRUD 操作

#### 创建用户

```javascript
const user = await prisma.user.create({
  data: {
    email: 'alice@example.com',
    name: 'Alice'
  }
})
```

#### 查询用户

```javascript
// 查询所有用户
const users = await prisma.user.findMany()

// 根据ID查询
const user = await prisma.user.findUnique({
  where: { id: 1 }
})

// 包含关联数据
const userWithPosts = await prisma.user.findUnique({
  where: { id: 1 },
  include: { posts: true }
})
```

#### 更新用户

```javascript
const updatedUser = await prisma.user.update({
  where: { id: 1 },
  data: { name: 'Alice Updated' }
})
```

#### 删除用户

```javascript
const deletedUser = await prisma.user.delete({
  where: { id: 1 }
})
```

## 🌐 API 接口

### 用户接口

#### GET /users
获取所有用户列表

```javascript
// routes/users.js
router.get('/', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        posts: true
      }
    })
    res.json(users)
  } catch (error) {
    next(error)
  }
})
```

#### POST /users
创建新用户

```javascript
router.post('/', async (req, res, next) => {
  try {
    const { email, name } = req.body
    const user = await prisma.user.create({
      data: { email, name }
    })
    res.status(201).json(user)
  } catch (error) {
    next(error)
  }
})
```

#### GET /users/:id
根据ID获取用户

```javascript
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      include: { posts: true }
    })
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    
    res.json(user)
  } catch (error) {
    next(error)
  }
})
```

### 独立网页接口

#### GET /posts
获取所有独立网页

#### POST /posts
创建新独立网页

#### GET /posts/:id
根据ID获取独立网页

#### PUT /posts/:id
更新独立网页

#### DELETE /posts/:id
删除独立网页

## 📝 常用命令

### 数据库管理命令

```bash
# 生成 Prisma 客户端
npm run db:generate
# 或
npx prisma generate

# 推送 schema 到数据库
npm run db:push
# 或
npx prisma db push

# 创建迁移
npm run db:migrate
# 或
npx prisma migrate dev

# 打开数据库管理界面
npm run db:studio
# 或
npx prisma studio

# 运行种子数据
npm run db:seed
# 或
npx prisma db seed
```

### Package.json 脚本

```json
{
  "scripts": {
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio",
    "db:seed": "prisma db seed"
  },
  "prisma": {
    "seed": "node prisma/seed.js"
  }
}
```

## 🌱 种子数据

`prisma/seed.js`:

```javascript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // 创建用户和独立网页
  const alice = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      email: 'alice@example.com',
      name: 'Alice',
      posts: {
        create: [
          {
            title: 'Hello World',
            content: 'This is my first post!',
            published: true
          }
        ]
      }
    }
  })

  console.log('Seed data created:', { alice })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

## 💡 最佳实践

### 1. 错误处理

```javascript
try {
  const result = await prisma.user.create({ data })
  res.json(result)
} catch (error) {
  if (error.code === 'P2002') {
    // 唯一约束违反
    res.status(400).json({ error: 'Email already exists' })
  } else {
    next(error)
  }
}
```

### 2. 事务处理

```javascript
const result = await prisma.$transaction(async (prisma) => {
  const user = await prisma.user.create({ data: userData })
  const post = await prisma.post.create({ 
    data: { ...postData, authorId: user.id } 
  })
  return { user, post }
})
```

### 3. 分页查询

```javascript
const posts = await prisma.post.findMany({
  skip: (page - 1) * limit,
  take: limit,
  orderBy: { createdAt: 'desc' }
})
```

### 4. 条件查询

```javascript
const posts = await prisma.post.findMany({
  where: {
    published: true,
    title: {
      contains: 'search term',
      mode: 'insensitive'
    }
  }
})
```

### 5. 聚合查询

```javascript
const stats = await prisma.post.aggregate({
  _count: { id: true },
  _avg: { authorId: true }
})
```

## 🔍 调试技巧

### 1. 启用查询日志

```javascript
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error']
})
```

### 2. 使用 Prisma Studio

```bash
npx prisma studio
```

在浏览器中打开 `http://localhost:5555` 查看和编辑数据。

### 3. 查看生成的 SQL

```javascript
const users = await prisma.user.findMany()
console.log('Generated SQL:', users)
```

## 📚 参考资源

- [Prisma 官方文档](https://www.prisma.io/docs/)
- [Prisma Schema 参考](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
- [Prisma Client API](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
- [SQLite 文档](https://www.sqlite.org/docs.html)

---

**注意**: 本文档基于项目当前配置编写，如有更新请及时同步文档内容。