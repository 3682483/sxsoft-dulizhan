import express from 'express'
import { prisma } from '../utils/db.js'
import { authenticateToken, optionalAuth, requireAuthForPage } from '../middlewares/auth.js'

const router = express.Router()

/* GET posts page - 需要登录 */
router.get('/', requireAuthForPage, async (req, res, next) => {
  // 渲染独立网页页面
  res.render('posts', { title: 'Express', user: req.user })
})

/* GET posts listing API. */
router.get('/api', authenticateToken, async (req, res, next) => {
  try {
    // 普通用户只能看到自己的独立网页，管理员可以看到所有独立网页
    const whereCondition = req.user.isAdmin ? {} : { authorId: req.user.id }
    
    const posts = await prisma.post.findMany({
      where: whereCondition,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            isAdmin: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    res.json({
      success: true,
      data: posts
    })
  } catch (error) {
    next(error)
  }
})

/* POST create post API */
router.post('/api', authenticateToken, async (req, res, next) => {
  try {
    const { title, content } = req.body
    
    if (!title || !content) {
      return res.status(400).json({ error: '标题和内容不能为空' })
    }
    
    // 普通用户只能创建草稿，管理员可以直接发布
    const published = req.user.isAdmin ? (req.body.published || false) : false
    
    const post = await prisma.post.create({
      data: {
        title,
        content,
        published,
        authorId: req.user.id
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            isAdmin: true
          }
        }
      }
    })
    res.status(201).json({
      success: true,
      data: post
    })
  } catch (error) {
    next(error)
  }
})

/* GET post by id API */
router.get('/api/:id', optionalAuth, async (req, res, next) => {
  try {
    const { id } = req.params
    const post = await prisma.post.findUnique({
      where: {
        id: parseInt(id)
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      })
    }
    
    res.json({
      success: true,
      data: post
    })
  } catch (error) {
    next(error)
  }
})

/* PUT update post API */
router.put('/api/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params
    const { title, content, published } = req.body
    
    if (!title || !content) {
      return res.status(400).json({ error: '标题和内容不能为空' })
    }
    
    // 检查独立网页是否存在且用户有权限编辑
    const existingPost = await prisma.post.findUnique({
      where: { id: parseInt(id) },
      include: { author: true }
    })
    
    if (!existingPost) {
      return res.status(404).json({ error: '独立网页不存在' })
    }
    
    // 只有独立网页作者或管理员可以编辑
    if (existingPost.authorId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: '没有权限编辑此独立网页' })
    }
    
    // 普通用户不能直接发布独立网页，只有管理员可以
    let updateData = { title, content }
    if (published !== undefined) {
      if (req.user.isAdmin) {
        updateData.published = published
      } else if (published === true) {
        return res.status(403).json({ error: '普通用户不能发布独立网页，请联系管理员审核' })
      } else {
        updateData.published = false
      }
    }
    
    const post = await prisma.post.update({
      where: {
        id: parseInt(id)
      },
      data: updateData,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            isAdmin: true
          }
        }
      }
    })
    
    res.json({
      success: true,
      data: post
    })
  } catch (error) {
    next(error)
  }
})

/* DELETE post */
/* DELETE post API */
router.delete('/api/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params
    
    // 检查独立网页是否存在且用户有权限删除
    const existingPost = await prisma.post.findUnique({
      where: { id: parseInt(id) },
      include: { author: true }
    })
    
    if (!existingPost) {
      return res.status(404).json({ error: '独立网页不存在' })
    }
    
    // 只有独立网页作者或管理员可以删除
    if (existingPost.authorId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: '没有权限删除此独立网页' })
    }
    
    await prisma.post.delete({
      where: {
        id: parseInt(id)
      }
    })
    
    res.json({
      success: true,
      message: '独立网页删除成功'
    })
  } catch (error) {
    next(error)
  }
})

export default router