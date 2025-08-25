import express from 'express'
import { prisma } from '../utils/db.js'
import { optionalAuth } from '../middlewares/auth.js'
import { checkAdmin } from '../middlewares/admin.js'

const router = express.Router()

/* GET home page. */
router.get('/', optionalAuth, checkAdmin, async (req, res, next) => {
  try {
    // 获取最新的文章列表
    const posts = await prisma.post.findMany({
      where: {
        published: true // 只显示已发布的文章
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10 // 限制显示最新的10篇文章
    })

    res.render('index', { 
      title: 'Express博客系统',
      posts: posts,
      user: req.user || null,
      isAdmin: req.isAdmin || false
    })
  } catch (error) {
    console.error('获取文章列表失败:', error)
    res.render('index', { 
      title: 'Express博客系统',
      posts: [],
      user: req.user || null,
      isAdmin: req.isAdmin || false
    })
  }
})

export default router
