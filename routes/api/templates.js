import express from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth.js';
import { generateComponentHTML } from '../../utils/components.js';

const router = express.Router();
const prisma = new PrismaClient();

// 获取所有模板
router.get('/', requireAuth, async (req, res) => {
    try {
        const templates = await prisma.template.findMany({
            where: {
                OR: [
                    { isPublic: true },
                    { website: { ownerId: req.user.id } }
                ]
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        
        res.json({
            success: true,
            data: templates
        });
    } catch (error) {
        console.error('获取模板列表失败:', error);
        res.status(500).json({
            success: false,
            error: '获取模板列表失败'
        });
    }
});

// 获取单个模板
router.get('/:id', requireAuth, async (req, res) => {
    try {
        const template = await prisma.template.findFirst({
            where: {
                id: req.params.id
            }
        });
        
        if (!template) {
            return res.status(404).json({
                success: false,
                error: '模板不存在'
            });
        }
        
        res.json({
            success: true,
            data: template
        });
    } catch (error) {
        console.error('获取模板失败:', error);
        res.status(500).json({
            success: false,
            error: '获取模板失败'
        });
    }
});

// 创建模板
router.post('/', requireAuth, async (req, res) => {
    try {
        const { name, description, content, thumbnail, category } = req.body;
        
        if (!name || !content) {
            return res.status(400).json({
                success: false,
                error: '模板名称和内容不能为空'
            });
        }
        
        const template = await prisma.template.create({
            data: {
                name,
                description: description || '',
                structure: JSON.stringify(content),
                isPublic: false
            }
        });
        
        res.json({
            success: true,
            data: template
        });
    } catch (error) {
        console.error('创建模板失败:', error);
        res.status(500).json({
            success: false,
            error: '创建模板失败'
        });
    }
});

// 更新模板
router.put('/:id', requireAuth, async (req, res) => {
    try {
        const { name, description, content } = req.body;
        
        const existingTemplate = await prisma.template.findFirst({
            where: {
                id: req.params.id
            }
        });
        
        if (!existingTemplate) {
            return res.status(404).json({
                success: false,
                error: '模板不存在'
            });
        }
        
        const template = await prisma.template.update({
            where: {
                id: req.params.id
            },
            data: {
                name: name || existingTemplate.name,
                description: description !== undefined ? description : existingTemplate.description,
                structure: content ? JSON.stringify(content) : existingTemplate.structure
            }
        });
        
        res.json({
            success: true,
            data: template
        });
    } catch (error) {
        console.error('更新模板失败:', error);
        res.status(500).json({
            success: false,
            error: '更新模板失败'
        });
    }
});

// 删除模板
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const existingTemplate = await prisma.template.findFirst({
            where: {
                id: req.params.id
            }
        });
        
        if (!existingTemplate) {
            return res.status(404).json({
                success: false,
                error: '模板不存在'
            });
        }
        
        await prisma.template.delete({
            where: {
                id: req.params.id
            }
        });
        
        res.json({
            success: true,
            message: '模板删除成功'
        });
    } catch (error) {
        console.error('删除模板失败:', error);
        res.status(500).json({
            success: false,
            error: '删除模板失败'
        });
    }
});

// 根据分类获取模板
router.get('/category/:category', requireAuth, async (req, res) => {
    try {
        const templates = await prisma.template.findMany({
            where: {
                OR: [
                    { isPublic: true },
                    { website: { ownerId: req.user.id } }
                ]
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        
        res.json({
            success: true,
            data: templates
        });
    } catch (error) {
        console.error('获取分类模板失败:', error);
        res.status(500).json({
            success: false,
            error: '获取分类模板失败'
        });
    }
});

// 预览模板
router.post('/:id/preview', requireAuth, async (req, res) => {
    try {
        const template = await prisma.template.findFirst({
            where: {
                id: req.params.id
            }
        });
        
        if (!template) {
            return res.status(404).json({
                success: false,
                error: '模板不存在'
            });
        }
        
        const content = JSON.parse(template.structure || '{}');
        let html = '';
        
        if (Array.isArray(content)) {
            // 如果内容是组件数组
            for (const component of content) {
                html += generateComponentHTML(component);
            }
        } else {
            // 如果内容是HTML字符串
            html = content.html || content;
        }
        
        res.json({
            success: true,
            data: {
                html,
                template
            }
        });
    } catch (error) {
        console.error('预览模板失败:', error);
        res.status(500).json({
            success: false,
            error: '预览模板失败'
        });
    }
});

// 应用模板到页面
router.post('/:id/apply', requireAuth, async (req, res) => {
    try {
        const { pageId } = req.body;
        
        if (!pageId) {
            return res.status(400).json({
                success: false,
                error: '页面ID不能为空'
            });
        }
        
        const template = await prisma.template.findFirst({
            where: {
                id: req.params.id
            }
        });
        
        if (!template) {
            return res.status(404).json({
                success: false,
                error: '模板不存在'
            });
        }
        
        const page = await prisma.page.findFirst({
            where: {
                id: pageId,
                website: {
                    ownerId: req.user.id
                }
            }
        });
        
        if (!page) {
            return res.status(404).json({
                success: false,
                error: '页面不存在'
            });
        }
        
        // 应用模板内容到页面
        const updatedPage = await prisma.page.update({
            where: {
                id: pageId
            },
            data: {
                content: template.structure,
                templateId: template.id
            }
        });
        
        res.json({
            success: true,
            data: updatedPage
        });
    } catch (error) {
        console.error('应用模板失败:', error);
        res.status(500).json({
            success: false,
            error: '应用模板失败'
        });
    }
});

export default router;