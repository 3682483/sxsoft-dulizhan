import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middlewares/auth.js';

const router = express.Router();

const prisma = new PrismaClient();

// 获取网站的所有页面
router.get('/website/:websiteId', authenticateToken, async (req, res) => {
  try {
    const { websiteId } = req.params;
    
    // 验证网站所有权
    const website = await prisma.website.findFirst({
      where: {
        id: websiteId,
        ownerId: req.user.id
      }
    });
    
    if (!website) {
      return res.status(404).json({
        success: false,
        message: '网站不存在或无权访问'
      });
    }
    
    const pages = await prisma.page.findMany({
      where: {
        websiteId
      },
      include: {
        template: {
          select: {
            id: true,
            name: true
          }
        },
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });
    
    res.json({
      success: true,
      data: pages
    });
  } catch (error) {
    console.error('获取页面列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取页面列表失败'
    });
  }
});

// 创建新页面
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { title, slug, content, metaData, status, websiteId, templateId } = req.body;
    
    // 验证必填字段
    if (!title || !slug || !websiteId) {
      return res.status(400).json({
        success: false,
        message: '页面标题、URL路径和网站ID不能为空'
      });
    }
    
    // 验证网站所有权
    const website = await prisma.website.findFirst({
      where: {
        id: websiteId,
        ownerId: req.user.id
      }
    });
    
    if (!website) {
      return res.status(404).json({
        success: false,
        message: '网站不存在或无权访问'
      });
    }
    
    // 检查同一网站下slug是否重复
    const existingPage = await prisma.page.findFirst({
      where: {
        websiteId,
        slug
      }
    });
    
    if (existingPage) {
      return res.status(400).json({
        success: false,
        message: '该URL路径已存在'
      });
    }
    
    // 验证模板所有权（如果指定了模板）
    if (templateId) {
      const template = await prisma.template.findFirst({
        where: {
          id: templateId,
          OR: [
            { websiteId },
            { isPublic: true }
          ]
        }
      });
      
      if (!template) {
        return res.status(400).json({
          success: false,
          message: '模板不存在或无权使用'
        });
      }
    }
    
    const page = await prisma.page.create({
      data: {
        title,
        slug,
        content: content ? JSON.stringify(content) : null,
        metaData: metaData ? JSON.stringify(metaData) : null,
        status: status || 'draft',
        websiteId,
        templateId,
        authorId: req.user.id
      },
      include: {
        template: {
          select: {
            id: true,
            name: true
          }
        },
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    res.status(201).json({
      success: true,
      data: page,
      message: '页面创建成功'
    });
  } catch (error) {
    console.error('创建页面失败:', error);
    res.status(500).json({
      success: false,
      message: '创建页面失败'
    });
  }
});

// 获取单个页面详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const page = await prisma.page.findFirst({
      where: {
        id,
        website: {
          ownerId: req.user.id
        }
      },
      include: {
        website: {
          select: {
            id: true,
            name: true,
            domain: true
          }
        },
        template: true,
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    if (!page) {
      return res.status(404).json({
        success: false,
        message: '页面不存在或无权访问'
      });
    }
    
    // 解析JSON字段
    const pageData = {
      ...page,
      content: page.content ? JSON.parse(page.content) : null,
      metaData: page.metaData ? JSON.parse(page.metaData) : null
    };
    
    res.json({
      success: true,
      data: pageData
    });
  } catch (error) {
    console.error('获取页面详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取页面详情失败'
    });
  }
});

// 更新页面
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, slug, content, metaData, status, templateId } = req.body;
    
    // 验证页面所有权
    const existingPage = await prisma.page.findFirst({
      where: {
        id,
        website: {
          ownerId: req.user.id
        }
      },
      include: {
        website: true
      }
    });
    
    if (!existingPage) {
      return res.status(404).json({
        success: false,
        message: '页面不存在或无权访问'
      });
    }
    
    // 检查slug冲突
    if (slug && slug !== existingPage.slug) {
      const slugConflict = await prisma.page.findFirst({
        where: {
          websiteId: existingPage.websiteId,
          slug,
          id: {
            not: id
          }
        }
      });
      
      if (slugConflict) {
        return res.status(400).json({
          success: false,
          message: '该URL路径已存在'
        });
      }
    }
    
    // 验证模板所有权（如果指定了模板）
    if (templateId && templateId !== existingPage.templateId) {
      const template = await prisma.template.findFirst({
        where: {
          id: templateId,
          OR: [
            { websiteId: existingPage.websiteId },
            { isPublic: true }
          ]
        }
      });
      
      if (!template) {
        return res.status(400).json({
          success: false,
          message: '模板不存在或无权使用'
        });
      }
    }
    
    const page = await prisma.page.update({
      where: { id },
      data: {
        title: title || existingPage.title,
        slug: slug || existingPage.slug,
        content: content ? JSON.stringify(content) : existingPage.content,
        metaData: metaData ? JSON.stringify(metaData) : existingPage.metaData,
        status: status || existingPage.status,
        templateId: templateId !== undefined ? templateId : existingPage.templateId
      },
      include: {
        template: {
          select: {
            id: true,
            name: true
          }
        },
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    res.json({
      success: true,
      data: page,
      message: '页面更新成功'
    });
  } catch (error) {
    console.error('更新页面失败:', error);
    res.status(500).json({
      success: false,
      message: '更新页面失败'
    });
  }
});

// 删除页面
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 验证页面所有权
    const page = await prisma.page.findFirst({
      where: {
        id,
        website: {
          ownerId: req.user.id
        }
      }
    });
    
    if (!page) {
      return res.status(404).json({
        success: false,
        message: '页面不存在或无权访问'
      });
    }
    
    await prisma.page.delete({
      where: { id }
    });
    
    res.json({
      success: true,
      message: '页面删除成功'
    });
  } catch (error) {
    console.error('删除页面失败:', error);
    res.status(500).json({
      success: false,
      message: '删除页面失败'
    });
  }
});

// 发布/取消发布页面
router.patch('/:id/publish', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'published' 或 'draft'
    
    if (!['published', 'draft', 'archived'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值'
      });
    }
    
    // 验证页面所有权
    const page = await prisma.page.findFirst({
      where: {
        id,
        website: {
          ownerId: req.user.id
        }
      }
    });
    
    if (!page) {
      return res.status(404).json({
        success: false,
        message: '页面不存在或无权访问'
      });
    }
    
    const updatedPage = await prisma.page.update({
      where: { id },
      data: { status }
    });
    
    res.json({
      success: true,
      data: updatedPage,
      message: `页面${status === 'published' ? '发布' : status === 'archived' ? '归档' : '保存为草稿'}成功`
    });
  } catch (error) {
    console.error('更新页面状态失败:', error);
    res.status(500).json({
      success: false,
      message: '更新页面状态失败'
    });
  }
});

export default router;