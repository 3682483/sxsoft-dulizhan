import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { extractTokenFromHeader, verifyToken } from '../utils/jwt.js';

const prisma = new PrismaClient();

// 验证用户是否为管理员的中间件
export const requireAdmin = async (req, res, next) => {
  try {
    // 首先检查用户是否已登录
    const token = extractTokenFromHeader(req);
    if (!token) {
      return res.status(401).json({ error: '未登录，请先登录' });
    }

    // 验证JWT token
    const decoded = verifyToken(token);
    const userId = decoded.id;

    // 从数据库获取用户信息
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: '用户不存在' });
    }

    // 检查用户是否为管理员
    if (!user.isAdmin) {
      return res.status(403).json({ error: '权限不足，需要管理员权限' });
    }

    // 将用户信息添加到请求对象中
    req.user = user;
    req.isAdmin = true;
    
    next();
  } catch (error) {
    console.error('管理员权限验证失败:', error);
    return res.status(401).json({ error: '身份验证失败' });
  }
};

// 检查当前用户是否为管理员（不强制要求，用于条件显示）
export const checkAdmin = async (req, res, next) => {
  try {
    const token = extractTokenFromHeader(req);
    if (!token) {
      req.isAdmin = false;
      return next();
    }

    const decoded = verifyToken(token);
    const userId = decoded.id;

    // 总是重新查询用户信息，确保获取最新的isAdmin状态
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (user) {
      req.user = user;
      req.isAdmin = user.isAdmin;
    } else {
      req.isAdmin = false;
    }
    
    next();
  } catch (error) {
    console.error('checkAdmin middleware error:', error);
    req.isAdmin = false;
    next();
  }
};