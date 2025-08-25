import express from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth.js';
import HTMLGenerator from '../../utils/htmlGenerator.js';
import { promises as fs } from 'fs';
import path from 'path';

const router = express.Router();
const prisma = new PrismaClient();
const htmlGenerator = new HTMLGenerator();

// 生成单个页面的HTML
router.post('/page/:pageId', requireAuth, async (req, res) => {
    try {
        const pageId = parseInt(req.params.pageId);
        const { options = {} } = req.body;
        
        // 获取页面数据
        const page = await prisma.page.findFirst({
            where: {
                id: pageId,
                website: {
                    userId: req.user.id
                }
            },
            include: {
                website: true
            }
        });
        
        if (!page) {
            return res.status(404).json({
                success: false,
                error: '页面不存在'
            });
        }
        
        // 解析页面内容
        let content = [];
        if (page.content) {
            try {
                content = JSON.parse(page.content);
            } catch (error) {
                console.error('解析页面内容失败:', error);
            }
        }
        
        // 生成HTML
        const pageData = {
            content,
            title: page.title || '未命名页面',
            description: page.description || '',
            keywords: page.keywords || '',
            customCSS: page.customCSS || '',
            customJS: page.customJS || ''
        };
        
        const html = htmlGenerator.generateHTML(pageData, options);
        
        res.json({
            success: true,
            data: {
                html,
                page: {
                    id: page.id,
                    title: page.title,
                    slug: page.slug
                }
            }
        });
    } catch (error) {
        console.error('生成页面HTML失败:', error);
        res.status(500).json({
            success: false,
            error: '生成HTML失败'
        });
    }
});

// 生成整个网站的HTML
router.post('/website/:websiteId', requireAuth, async (req, res) => {
    try {
        const websiteId = parseInt(req.params.websiteId);
        const { options = {} } = req.body;
        
        // 获取网站和所有页面
        const website = await prisma.website.findFirst({
            where: {
                id: websiteId,
                userId: req.user.id
            },
            include: {
                pages: {
                    where: {
                        status: 'published'
                    },
                    orderBy: {
                        createdAt: 'asc'
                    }
                }
            }
        });
        
        if (!website) {
            return res.status(404).json({
                success: false,
                error: '网站不存在'
            });
        }
        
        const generatedPages = [];
        
        // 为每个页面生成HTML
        for (const page of website.pages) {
            let content = [];
            if (page.content) {
                try {
                    content = JSON.parse(page.content);
                } catch (error) {
                    console.error(`解析页面 ${page.id} 内容失败:`, error);
                }
            }
            
            const pageData = {
                content,
                title: page.title || '未命名页面',
                description: page.description || '',
                keywords: page.keywords || '',
                customCSS: page.customCSS || '',
                customJS: page.customJS || ''
            };
            
            const html = htmlGenerator.generateHTML(pageData, options);
            
            generatedPages.push({
                id: page.id,
                title: page.title,
                slug: page.slug,
                html,
                filename: `${page.slug || page.id}.html`
            });
        }
        
        res.json({
            success: true,
            data: {
                website: {
                    id: website.id,
                    name: website.name,
                    domain: website.domain
                },
                pages: generatedPages
            }
        });
    } catch (error) {
        console.error('生成网站HTML失败:', error);
        res.status(500).json({
            success: false,
            error: '生成网站HTML失败'
        });
    }
});

// 生成页面预览HTML
router.post('/preview', requireAuth, async (req, res) => {
    try {
        const { content, options = {} } = req.body;
        
        if (!content) {
            return res.status(400).json({
                success: false,
                error: '页面内容不能为空'
            });
        }
        
        const html = htmlGenerator.generatePreviewHTML(content, options);
        
        res.json({
            success: true,
            data: {
                html
            }
        });
    } catch (error) {
        console.error('生成预览HTML失败:', error);
        res.status(500).json({
            success: false,
            error: '生成预览HTML失败'
        });
    }
});

// 生成AMP页面
router.post('/amp/page/:pageId', requireAuth, async (req, res) => {
    try {
        const pageId = parseInt(req.params.pageId);
        const { options = {} } = req.body;
        
        const page = await prisma.page.findFirst({
            where: {
                id: pageId,
                website: {
                    userId: req.user.id
                }
            }
        });
        
        if (!page) {
            return res.status(404).json({
                success: false,
                error: '页面不存在'
            });
        }
        
        let content = [];
        if (page.content) {
            try {
                content = JSON.parse(page.content);
            } catch (error) {
                console.error('解析页面内容失败:', error);
            }
        }
        
        const pageData = {
            content,
            title: page.title || '未命名页面',
            description: page.description || '',
            keywords: page.keywords || ''
        };
        
        const ampHTML = htmlGenerator.generateAMPHTML(pageData, options);
        
        res.json({
            success: true,
            data: {
                html: ampHTML,
                page: {
                    id: page.id,
                    title: page.title,
                    slug: page.slug
                }
            }
        });
    } catch (error) {
        console.error('生成AMP页面失败:', error);
        res.status(500).json({
            success: false,
            error: '生成AMP页面失败'
        });
    }
});

// 生成网站地图
router.get('/sitemap/:websiteId', requireAuth, async (req, res) => {
    try {
        const websiteId = parseInt(req.params.websiteId);
        
        const website = await prisma.website.findFirst({
            where: {
                id: websiteId,
                userId: req.user.id
            },
            include: {
                pages: {
                    where: {
                        status: 'published'
                    },
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        updatedAt: true
                    }
                }
            }
        });
        
        if (!website) {
            return res.status(404).json({
                success: false,
                error: '网站不存在'
            });
        }
        
        const baseUrl = website.domain || `http://localhost:3000/sites/${website.id}`;
        const pages = website.pages.map(page => ({
            url: `${baseUrl}/${page.slug || page.id}`,
            lastModified: page.updatedAt.toISOString().split('T')[0]
        }));
        
        const sitemap = htmlGenerator.generateSitemap(pages);
        
        res.set('Content-Type', 'application/xml');
        res.send(sitemap);
    } catch (error) {
        console.error('生成网站地图失败:', error);
        res.status(500).json({
            success: false,
            error: '生成网站地图失败'
        });
    }
});

// 生成RSS订阅
router.get('/rss/:websiteId', requireAuth, async (req, res) => {
    try {
        const websiteId = parseInt(req.params.websiteId);
        
        const website = await prisma.website.findFirst({
            where: {
                id: websiteId,
                userId: req.user.id
            },
            include: {
                pages: {
                    where: {
                        status: 'published'
                    },
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        slug: true,
                        createdAt: true
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                }
            }
        });
        
        if (!website) {
            return res.status(404).json({
                success: false,
                error: '网站不存在'
            });
        }
        
        const baseUrl = website.domain || `http://localhost:3000/sites/${website.id}`;
        const siteInfo = {
            title: website.name,
            description: website.description || '',
            url: baseUrl
        };
        
        const pages = website.pages.map(page => ({
            title: page.title,
            description: page.description || '',
            url: `${baseUrl}/${page.slug || page.id}`,
            publishDate: page.createdAt
        }));
        
        const rss = htmlGenerator.generateRSS(siteInfo, pages);
        
        res.set('Content-Type', 'application/rss+xml');
        res.send(rss);
    } catch (error) {
        console.error('生成RSS订阅失败:', error);
        res.status(500).json({
            success: false,
            error: '生成RSS订阅失败'
        });
    }
});

// 导出静态文件到本地
router.post('/export/:websiteId', requireAuth, async (req, res) => {
    try {
        const websiteId = parseInt(req.params.websiteId);
        const { outputPath, options = {} } = req.body;
        
        if (!outputPath) {
            return res.status(400).json({
                success: false,
                error: '输出路径不能为空'
            });
        }
        
        const website = await prisma.website.findFirst({
            where: {
                id: websiteId,
                userId: req.user.id
            },
            include: {
                pages: {
                    where: {
                        status: 'published'
                    }
                }
            }
        });
        
        if (!website) {
            return res.status(404).json({
                success: false,
                error: '网站不存在'
            });
        }
        
        // 创建输出目录
        const exportPath = path.resolve(outputPath);
        await fs.mkdir(exportPath, { recursive: true });
        
        const exportedFiles = [];
        
        // 导出每个页面
        for (const page of website.pages) {
            let content = [];
            if (page.content) {
                try {
                    content = JSON.parse(page.content);
                } catch (error) {
                    console.error(`解析页面 ${page.id} 内容失败:`, error);
                }
            }
            
            const pageData = {
                content,
                title: page.title || '未命名页面',
                description: page.description || '',
                keywords: page.keywords || '',
                customCSS: page.customCSS || '',
                customJS: page.customJS || ''
            };
            
            const html = htmlGenerator.generateHTML(pageData, options);
            const filename = `${page.slug || page.id}.html`;
            const filePath = path.join(exportPath, filename);
            
            await fs.writeFile(filePath, html, 'utf8');
            exportedFiles.push({
                page: page.title,
                filename,
                path: filePath
            });
        }
        
        // 生成网站地图
        const baseUrl = website.domain || `http://localhost:3000/sites/${website.id}`;
        const pages = website.pages.map(page => ({
            url: `${baseUrl}/${page.slug || page.id}`,
            lastModified: page.updatedAt.toISOString().split('T')[0]
        }));
        
        const sitemap = htmlGenerator.generateSitemap(pages);
        const sitemapPath = path.join(exportPath, 'sitemap.xml');
        await fs.writeFile(sitemapPath, sitemap, 'utf8');
        
        res.json({
            success: true,
            data: {
                exportPath,
                files: exportedFiles,
                sitemap: sitemapPath
            }
        });
    } catch (error) {
        console.error('导出静态文件失败:', error);
        res.status(500).json({
            success: false,
            error: '导出失败'
        });
    }
});

export default router;