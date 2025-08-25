import jwt from 'jsonwebtoken'

// JWT密钥，从环境变量获取
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

/**
 * 生成JWT token
 * @param {Object} payload - 要编码的数据
 * @returns {string} JWT token
 */
export const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  })
}

/**
 * 验证JWT token
 * @param {string} token - 要验证的token
 * @returns {Object} 解码后的数据
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    throw new Error('Invalid token')
  }
}

/**
 * 从请求头或cookie中提取token
 * @param {Object} req - Express请求对象
 * @returns {string|null} token或null
 */
export const extractTokenFromHeader = (req) => {
  // 首先尝试从Authorization头中获取token
  const authHeader = req.headers.authorization
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7) // 移除 'Bearer ' 前缀
  }
  
  // 如果Authorization头中没有token，尝试从cookie中获取
  if (req.cookies && req.cookies.authToken) {
    return req.cookies.authToken
  }
  
  return null
}

/**
 * 生成用户token（包含用户ID和email）
 * @param {Object} user - 用户对象
 * @returns {string} JWT token
 */
export const generateUserToken = (user) => {
  return generateToken({
    id: user.id,
    email: user.email,
    name: user.name
  })
}

export default {
  generateToken,
  verifyToken,
  extractTokenFromHeader,
  generateUserToken
}