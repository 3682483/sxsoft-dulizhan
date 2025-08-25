import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middlewares/auth.js';

const router = express.Router();

const prisma = new PrismaClient();

// 获取用户的所有网站
router.get('/', authenticateToken, async (req, res) => {
  try {
    const websites = await prisma.website.findMany({
      where: {
        ownerId: req.user.id
      },
      include: {
        _count: {
          select: {
            pages: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    res.json({
      success: true,
      data: websites
    });
  } catch (error) {
    console.error('获取网站列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取网站列表失败'
    });
  }
});

// 创建新网站
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, domain, description, settings } = req.body;
    
    // 验证必填字段
    if (!name) {
      return res.status(400).json({
        success: false,
        message: '网站名称不能为空'
      });
    }
    
    // 检查域名是否已存在
    if (domain) {
      const existingWebsite = await prisma.website.findUnique({
        where: { domain }
      });
      
      if (existingWebsite) {
        return res.status(400).json({
          success: false,
          message: '该域名已被使用'
        });
      }
    }
    
    const website = await prisma.website.create({
      data: {
        name,
        domain,
        description,
        settings: settings ? JSON.stringify(settings) : null,
        ownerId: req.user.id
      }
    });
    
    res.status(201).json({
      success: true,
      data: website,
      message: '网站创建成功'
    });
  } catch (error) {
    console.error('创建网站失败:', error);
    res.status(500).json({
      success: false,
      message: '创建网站失败'
    });
  }
});

// 获取单个网站详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const website = await prisma.website.findFirst({
      where: {
        id,
        ownerId: req.user.id
      },
      include: {
        pages: {
          orderBy: {
            updatedAt: 'desc'
          }
        },
        templates: true,
        _count: {
          select: {
            pages: true,
            templates: true
          }
        }
      }
    });
    
    if (!website) {
      return res.status(404).json({
        success: false,
        message: '网站不存在或无权访问'
      });
    }
    
    res.json({
      success: true,
      data: website
    });
  } catch (error) {
    console.error('获取网站详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取网站详情失败'
    });
  }
});

// 更新网站
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, domain, description, settings } = req.body;
    
    // 验证网站所有权
    const existingWebsite = await prisma.website.findFirst({
      where: {
        id,
        ownerId: req.user.id
      }
    });
    
    if (!existingWebsite) {
      return res.status(404).json({
        success: false,
        message: '网站不存在或无权访问'
      });
    }
    
    // 检查域名冲突
    if (domain && domain !== existingWebsite.domain) {
      const domainConflict = await prisma.website.findUnique({
        where: { domain }
      });
      
      if (domainConflict) {
        return res.status(400).json({
          success: false,
          message: '该域名已被使用'
        });
      }
    }
    
    const website = await prisma.website.update({
      where: { id },
      data: {
        name: name || existingWebsite.name,
        domain: domain !== undefined ? domain : existingWebsite.domain,
        description: description !== undefined ? description : existingWebsite.description,
        settings: settings ? JSON.stringify(settings) : existingWebsite.settings
      }
    });
    
    res.json({
      success: true,
      data: website,
      message: '网站更新成功'
    });
  } catch (error) {
    console.error('更新网站失败:', error);
    res.status(500).json({
      success: false,
      message: '更新网站失败'
    });
  }
});

// 删除网站
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 验证网站所有权
    const website = await prisma.website.findFirst({
      where: {
        id,
        ownerId: req.user.id
      }
    });
    
    if (!website) {
      return res.status(404).json({
        success: false,
        message: '网站不存在或无权访问'
      });
    }
    
    // 删除网站及其关联数据
    await prisma.website.delete({
      where: { id }
    });
    
    res.json({
      success: true,
      message: '网站删除成功'
    });
  } catch (error) {
    console.error('删除网站失败:', error);
    res.status(500).json({
      success: false,
      message: '删除网站失败'
    });
  }
});

export default router;