/**
 * 表单验证中间件
 * 提供数据清理和验证功能
 */

/**
 * 清理字符串数据 - 去除前后空白
 * @param {string} str - 要清理的字符串
 * @returns {string} 清理后的字符串
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str
  return str.trim()
}

/**
 * 清理对象中的所有字符串字段
 * @param {Object} obj - 要清理的对象
 * @returns {Object} 清理后的对象
 */
function sanitizeObject(obj) {
  const sanitized = {}
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value)
    } else {
      sanitized[key] = value
    }
  }
  return sanitized
}

/**
 * 验证邮箱格式
 * @param {string} email - 邮箱地址
 * @returns {boolean} 是否为有效邮箱
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * 验证密码强度
 * @param {string} password - 密码
 * @returns {Object} 验证结果
 */
function validatePassword(password) {
  const result = {
    isValid: true,
    errors: []
  }

  if (!password || password.length < 6) {
    result.isValid = false
    result.errors.push('密码长度至少6位')
  }

  if (password && password.length > 50) {
    result.isValid = false
    result.errors.push('密码长度不能超过50位')
  }

  return result
}

/**
 * 验证用户名
 * @param {string} name - 用户名
 * @returns {Object} 验证结果
 */
function validateName(name) {
  const result = {
    isValid: true,
    errors: []
  }

  if (!name || name.length < 2) {
    result.isValid = false
    result.errors.push('用户名长度至少2位')
  }

  if (name && name.length > 20) {
    result.isValid = false
    result.errors.push('用户名长度不能超过20位')
  }

  // 检查是否包含特殊字符
  const nameRegex = /^[a-zA-Z0-9\u4e00-\u9fa5_-]+$/
  if (name && !nameRegex.test(name)) {
    result.isValid = false
    result.errors.push('用户名只能包含字母、数字、中文、下划线和连字符')
  }

  return result
}

/**
 * 数据清理中间件
 * 自动清理请求体中的字符串字段
 */
function sanitizeMiddleware(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body)
  }
  next()
}

/**
 * 注册表单验证中间件
 */
function validateRegister(req, res, next) {
  const { email, password, name } = req.body
  const errors = []

  // 验证必填字段
  if (!email) errors.push('邮箱不能为空')
  if (!password) errors.push('密码不能为空')
  if (!name) errors.push('用户名不能为空')

  // 验证邮箱格式
  if (email && !isValidEmail(email)) {
    errors.push('邮箱格式不正确')
  }

  // 验证密码
  if (password) {
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid) {
      errors.push(...passwordValidation.errors)
    }
  }

  // 验证用户名
  if (name) {
    const nameValidation = validateName(name)
    if (!nameValidation.isValid) {
      errors.push(...nameValidation.errors)
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: '表单验证失败',
      details: errors
    })
  }

  next()
}

/**
 * 登录表单验证中间件
 */
function validateLogin(req, res, next) {
  const { identifier, password } = req.body
  const errors = []

  // 验证必填字段
  if (!identifier) errors.push('用户名/邮箱不能为空')
  if (!password) errors.push('密码不能为空')

  // 如果是邮箱格式，验证邮箱格式
  if (identifier && identifier.includes('@') && !isValidEmail(identifier)) {
    errors.push('邮箱格式不正确')
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: '表单验证失败',
      details: errors
    })
  }

  next()
}

/**
 * 修改密码表单验证中间件
 */
function validateChangePassword(req, res, next) {
  const { currentPassword, newPassword } = req.body
  const errors = []

  // 验证必填字段
  if (!currentPassword) errors.push('当前密码不能为空')
  if (!newPassword) errors.push('新密码不能为空')

  // 验证新密码
  if (newPassword) {
    const passwordValidation = validatePassword(newPassword)
    if (!passwordValidation.isValid) {
      errors.push(...passwordValidation.errors)
    }
  }

  // 检查新密码是否与当前密码相同
  if (currentPassword && newPassword && currentPassword === newPassword) {
    errors.push('新密码不能与当前密码相同')
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: '表单验证失败',
      details: errors
    })
  }

  next()
}

/**
 * 更新用户资料表单验证中间件
 */
function validateUpdateProfile(req, res, next) {
  const { name, email } = req.body
  const errors = []

  // 验证用户名（如果提供）
  if (name !== undefined) {
    if (!name) {
      errors.push('用户名不能为空')
    } else {
      const nameValidation = validateName(name)
      if (!nameValidation.isValid) {
        errors.push(...nameValidation.errors)
      }
    }
  }

  // 验证邮箱（如果提供）
  if (email !== undefined) {
    if (!email) {
      errors.push('邮箱不能为空')
    } else if (!isValidEmail(email)) {
      errors.push('邮箱格式不正确')
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: '表单验证失败',
      details: errors
    })
  }

  next()
}

/**
 * 页面创建表单验证中间件
 */
function validatePageCreate(req, res, next) {
  const { title, slug, websiteId, status } = req.body
  const errors = []

  // 验证标题
  if (!title) {
    errors.push('页面标题不能为空')
  } else if (title.length > 200) {
    errors.push('页面标题不能超过200个字符')
  }

  // 验证URL路径
  if (!slug) {
    errors.push('URL路径不能为空')
  } else if (!/^[a-zA-Z0-9\-_]+$/.test(slug)) {
    errors.push('URL路径只能包含字母、数字、连字符和下划线')
  } else if (slug.length > 100) {
    errors.push('URL路径不能超过100个字符')
  }

  // 验证网站ID
  if (!websiteId) {
    errors.push('网站ID不能为空')
  }

  // 验证状态
  if (status && !['draft', 'published'].includes(status)) {
    errors.push('页面状态无效')
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: '表单验证失败',
      details: errors
    })
  }

  next()
}

/**
 * 页面更新表单验证中间件
 */
function validatePageUpdate(req, res, next) {
  const { title, slug, status } = req.body
  const errors = []

  // 验证标题（如果提供）
  if (title !== undefined) {
    if (!title) {
      errors.push('页面标题不能为空')
    } else if (title.length > 200) {
      errors.push('页面标题不能超过200个字符')
    }
  }

  // 验证URL路径（如果提供）
  if (slug !== undefined) {
    if (!slug) {
      errors.push('URL路径不能为空')
    } else if (!/^[a-zA-Z0-9\-_]+$/.test(slug)) {
      errors.push('URL路径只能包含字母、数字、连字符和下划线')
    } else if (slug.length > 100) {
      errors.push('URL路径不能超过100个字符')
    }
  }

  // 验证状态（如果提供）
  if (status && !['draft', 'published'].includes(status)) {
    errors.push('页面状态无效')
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: '表单验证失败',
      details: errors
    })
  }

  next()
}

export {
  sanitizeMiddleware,
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateUpdateProfile,
  validatePageCreate,
  validatePageUpdate,
  sanitizeString,
  sanitizeObject,
  isValidEmail,
  validatePassword,
  validateName
}