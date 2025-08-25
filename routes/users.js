import express from 'express'
import { prisma } from '../utils/db.js'
import { authenticateToken, optionalAuth } from '../middlewares/auth.js'

const router = express.Router()

/* GET users listing. */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        posts: {
          select: {
            id: true,
            title: true,
            content: true,
            published: true,
            createdAt: true,
            updatedAt: true
          }
        }
        // 不返回password字段
      }
    })
    res.json({
      success: true,
      data: users
    })
  } catch (error) {
    next(error)
  }
})

/* POST create user - 需要认证 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { email, name } = req.body
    const user = await prisma.user.create({
      data: {
        email,
        name
      }
    })
    res.status(201).json({
      success: true,
      data: user
    })
  } catch (error) {
    next(error)
  }
})

/* GET user by id */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const { id } = req.params
    const user = await prisma.user.findUnique({
      where: {
        id: parseInt(id)
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        posts: {
          select: {
            id: true,
            title: true,
            content: true,
            published: true,
            createdAt: true,
            updatedAt: true
          }
        }
        // 不返回password字段
      }
    })
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }
    
    res.json({
      success: true,
      data: user
    })
  } catch (error) {
    next(error)
  }
})

export default router
