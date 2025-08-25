import express from 'express'
import { prisma } from '../utils/db.js'
import { optionalAuth, requireAuth } from '../middlewares/auth.js'
import { checkAdmin } from '../middlewares/admin.js'

const router = express.Router()

/* GET home page. */
router.get('/', optionalAuth, checkAdmin, async (req, res, next) => {
  try {
    // 获取最新的独立网页列表
    const posts = await prisma.post.findMany({
      where: {
        published: true // 只显示已发布的独立网页
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10 // 限制显示最新的10篇独立网页
    })

    res.render('index', { 
      title: '独立站群管理系统',
      posts: posts,
      user: req.user || null,
      isAdmin: req.isAdmin || false
    })
  } catch (error) {
    console.error('获取独立网页列表失败:', error)
    res.render('index', { 
      title: '独立站群管理系统',
      posts: [],
      user: req.user || null,
      isAdmin: req.isAdmin || false
    })
  }
})

/* GET websites page */
router.get('/websites', requireAuth, async (req, res) => {
  res.render('websites', {
    title: '网站管理',
    user: req.user
  })
})

/* GET website pages management */
router.get('/websites/:websiteId/pages', requireAuth, async (req, res) => {
  res.render('website-pages', {
    title: '页面管理',
    user: req.user,
    websiteId: req.params.websiteId
  })
})

/* GET new page editor */
router.get('/websites/:websiteId/pages/new', requireAuth, async (req, res) => {
  try {
    // 验证网站所有权
    const website = await prisma.website.findFirst({
      where: {
        id: req.params.websiteId,
        ownerId: req.user.id
      }
    })
    
    if (!website) {
      return res.status(404).render('error', {
        message: '网站不存在或无权限访问',
        error: { status: 404 }
      })
    }
    
    res.render('page-editor', {
      title: '新建页面',
      user: req.user,
      websiteId: req.params.websiteId,
      page: null
    })
  } catch (error) {
    console.error('加载页面编辑器失败:', error)
    res.status(500).render('error', {
      message: '加载页面编辑器失败',
      error: { status: 500 }
    })
  }
})

/* GET edit page editor */
router.get('/websites/:websiteId/pages/:pageId/edit', requireAuth, async (req, res) => {
  try {
    // 验证网站和页面所有权
    const page = await prisma.page.findFirst({
      where: {
        id: req.params.pageId,
        websiteId: req.params.websiteId,
        website: {
          ownerId: req.user.id
        }
      },
      include: {
        website: true
      }
    })
    
    if (!page) {
      return res.status(404).render('error', {
        message: '页面不存在或无权限访问',
        error: { status: 404 }
      })
    }
    
    res.render('page-editor', {
      title: `编辑页面 - ${page.title}`,
      user: req.user,
      websiteId: req.params.websiteId,
      page: page
    })
  } catch (error) {
    console.error('加载页面编辑器失败:', error)
    res.status(500).render('error', {
      message: '加载页面编辑器失败',
      error: { status: 500 }
    })
  }
})

/* GET page preview */
router.get('/preview/:pageId', async (req, res) => {
  try {
    const page = await prisma.page.findUnique({
      where: {
        id: req.params.pageId
      },
      include: {
        website: true
      }
    })
    
    if (!page) {
      return res.status(404).render('error', {
        message: '页面不存在',
        error: { status: 404 }
      })
    }
    
    // 渲染页面预览
    let content = page.content
    
    // 如果内容是JSON格式，转换为HTML
    try {
      const pageData = JSON.parse(content)
      content = renderPageContent(pageData)
    } catch (e) {
      // 如果不是JSON，直接使用原内容
    }
    
    res.render('page-preview', {
      title: page.title,
      page: page,
      content: content
    })
  } catch (error) {
    console.error('预览页面失败:', error)
    res.status(500).render('error', {
      message: '预览页面失败',
      error: { status: 500 }
    })
  }
})

// 辅助函数：将页面数据转换为HTML
function renderPageContent(pageData) {
  if (!Array.isArray(pageData)) {
    return '<p>无效的页面内容</p>'
  }
  
  return pageData.map(component => {
    const styles = component.styles || {}
    const styleStr = Object.entries(styles).map(([key, value]) => `${key}: ${value}`).join('; ')
    
    switch (component.type) {
      case 'text':
        return `<p style="${styleStr}">${component.content}</p>`
      case 'heading':
        return `<${component.level} style="${styleStr}">${component.content}</${component.level}>`
      case 'image':
        return `<img src="${component.src}" alt="${component.alt}" style="${styleStr}">`
      case 'button':
        return `<a href="${component.href}" style="${styleStr}; text-decoration: none; display: inline-block; border-radius: 4px;">${component.content}</a>`
      case 'container':
        const childrenHtml = component.children ? component.children.map(child => renderPageContent([child])).join('') : ''
        return `<div style="${styleStr}">${childrenHtml}</div>`
      case 'list':
        const listItems = component.items.map(item => `<li>${item}</li>`).join('')
        return `<${component.listType} style="${styleStr}">${listItems}</${component.listType}>`
      default:
        return `<div style="${styleStr}">${component.content || ''}</div>`
    }
  }).join('')
}

export default router
