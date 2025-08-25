import express from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../utils/db.js'
import { generateUserToken } from '../utils/jwt.js'
import { authenticateToken } from '../middlewares/auth.js'
import {
  sanitizeMiddleware,
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateUpdateProfile
} from '../middlewares/validation.js'

const router = express.Router()

/**
 * POST /auth/register
 * 用户注册
 */
router.post('/register', sanitizeMiddleware, validateRegister, async (req, res, next) => {
  try {
    const { email, name, password } = req.body

    // 检查邮箱是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return res.status(400).json({
        error: 'Email already registered'
      })
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
        // 不返回password字段
      }
    })

    // 生成JWT token
    const token = generateUserToken(user)

    // 设置cookie（用于页面访问认证）
    res.cookie('authToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7天
    })

    res.status(201).json({
      message: 'User registered successfully',
      user,
      token
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /auth/login
 * 用户登录 - 支持邮箱或用户名登录
 */
router.post('/login', sanitizeMiddleware, validateLogin, async (req, res, next) => {
  try {
    const { identifier, password } = req.body

    // 判断输入的是邮箱还是用户名
    const isEmail = identifier.includes('@')
    
    // 根据输入类型查找用户
    const user = await prisma.user.findFirst({
      where: isEmail 
        ? { email: identifier }
        : { name: identifier }
    })

    if (!user) {
      return res.status(401).json({
        error: 'Invalid username/email or password'
      })
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid username/email or password'
      })
    }

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    })

    // 生成JWT token
    const token = generateUserToken(user)

    // 设置cookie（用于页面访问认证）
    res.cookie('authToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7天
    })

    // 返回用户信息（不包含密码）
    const { password: _, ...userWithoutPassword } = user

    res.json({
      message: 'Login successful',
      user: userWithoutPassword,
      token
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /auth
 * 渲染认证页面
 */
router.get('/', (req, res) => {
  res.render('auth', { title: 'Express认证系统' })
})

/**
 * GET /auth/me
 * 获取当前用户信息
 */
router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    // req.user 已经在 authenticateToken 中间件中设置
    res.json({
      user: req.user
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PUT /auth/profile
 * 更新用户资料
 */
router.put('/profile', authenticateToken, sanitizeMiddleware, validateUpdateProfile, async (req, res, next) => {
  try {
    const { name } = req.body
    const userId = req.user.id

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { name },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    })

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    })
  } catch (error) {
    next(error)
  }
})

/**
 * PUT /auth/change-password
 * 修改密码
 */
router.put('/change-password', authenticateToken, sanitizeMiddleware, validateChangePassword, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body
    const userId = req.user.id

    // 获取用户当前密码
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    // 验证当前密码
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password)

    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        error: 'Current password is incorrect'
      })
    }

    // 加密新密码
    const hashedNewPassword = await bcrypt.hash(newPassword, 10)

    // 更新密码
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword }
    })

    res.json({
      message: 'Password changed successfully'
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /auth/logout
 * 用户退出登录
 */
router.post('/logout', (req, res) => {
  // 清除cookie（需要使用与设置时相同的选项）
  res.clearCookie('authToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  })
  
  res.json({
    message: 'Logout successful'
  })
})

/**
 * GET /auth/profile
 * 渲染用户个人中心页面
 */
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    res.render('profile', { 
      title: '个人中心',
      user: req.user
    })
  } catch (error) {
    next(error)
  }
})

export default router