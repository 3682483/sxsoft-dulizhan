import { verifyToken, extractTokenFromHeader } from '../utils/jwt.js'
import { prisma } from '../utils/db.js'

/**
 * JWT认证中间件
 * 验证请求头中的JWT token，并将用户信息添加到req.user
 */
export const authenticateToken = async (req, res, next) => {
  try {
    // 从请求头中提取token
    const token = extractTokenFromHeader(req)
    
    if (!token) {
      return res.status(401).json({
        error: 'Access denied. No token provided.'
      })
    }

    // 验证token
    const decoded = verifyToken(token)
    
    // 从数据库中获取用户信息（可选，确保用户仍然存在）
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
        // 不返回password字段
      }
    })

    if (!user) {
      return res.status(401).json({
        error: 'Invalid token. User not found.'
      })
    }

    // 将用户信息添加到请求对象
    req.user = user
    next()
  } catch (error) {
    return res.status(401).json({
      error: 'Invalid token.'
    })
  }
}

/**
 * 可选的JWT认证中间件
 * 如果提供了token则验证，否则继续执行
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractTokenFromHeader(req)
    
    if (token) {
      const decoded = verifyToken(token)
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true
        }
      })
      
      if (user) {
        req.user = user
      }
    }
    
    next()
  } catch (error) {
    // 忽略token验证错误，继续执行
    next()
  }
}

/**
 * 页面访问认证中间件
 * 如果用户未登录，重定向到登录页面
 */
// 清理URL中的IDE预览参数
function cleanUrl(url) {
  if (!url.includes('?')) {
    return url
  }
  
  const urlParts = url.split('?')
  const basePath = urlParts[0]
  const queryString = urlParts[1]
  
  // 过滤掉IDE相关的参数
  const params = new URLSearchParams(queryString)
  params.delete('ide_webview_request_time')
  params.delete('_t')
  
  // 如果还有其他参数，保留它们
  const cleanQueryString = params.toString()
  return cleanQueryString ? `${basePath}?${cleanQueryString}` : basePath
}

export const requireAuthForPage = async (req, res, next) => {
  try {
    // 从请求头中提取token（支持Authorization header）
    let token = extractTokenFromHeader(req)
    
    // 如果没有从header中获取到token，尝试从cookie中获取
    if (!token && req.cookies && req.cookies.authToken) {
      token = req.cookies.authToken
    }
    
    // 如果没有token，重定向到登录页面
    if (!token) {
      // 防止从认证页面重定向回认证页面，避免无限循环
      if (req.originalUrl.startsWith('/auth')) {
        return res.redirect('/auth')
      }
      const cleanedUrl = cleanUrl(req.originalUrl)
      const originalUrl = encodeURIComponent(cleanedUrl)
      return res.redirect(`/auth?redirect=${originalUrl}`)
    }

    // 验证token
    const decoded = verifyToken(token)
    
    // 从数据库中获取用户信息
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (!user) {
      // 如果用户不存在，清除无效token并重定向
      res.clearCookie('authToken')
      // 防止从认证页面重定向回认证页面，避免无限循环
      if (req.originalUrl.startsWith('/auth')) {
        return res.redirect('/auth')
      }
      const cleanedUrl = cleanUrl(req.originalUrl)
      const originalUrl = encodeURIComponent(cleanedUrl)
      return res.redirect(`/auth?redirect=${originalUrl}`)
    }

    // 将用户信息添加到请求对象
    req.user = user
    next()
  } catch (error) {
    // token无效，清除cookie并重定向
    res.clearCookie('authToken')
    // 防止从认证页面重定向回认证页面，避免无限循环
    if (req.originalUrl.startsWith('/auth')) {
      return res.redirect('/auth')
    }
    const cleanedUrl = cleanUrl(req.originalUrl)
    const originalUrl = encodeURIComponent(cleanedUrl)
    return res.redirect(`/auth?redirect=${originalUrl}`)
  }
}

// requireAuth 是 authenticateToken 的别名，用于API路由
export const requireAuth = authenticateToken

export default {
  authenticateToken,
  optionalAuth,
  requireAuthForPage,
  requireAuth
}