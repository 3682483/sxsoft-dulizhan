import express from 'express'
import { prisma } from '../../utils/db.js'
import { requireAuth } from '../../middlewares/auth.js'
import { validatePageCreate, validatePageUpdate } from '../../middlewares/validation.js'

const router = express.Router()

// 获取所有页面
router.get('/', requireAuth, async (req, res) => {
  try {
    const pages = await prisma.page.findMany({
      where: {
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
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: pages
    })
  } catch (error) {
    console.error('获取页面列表失败:', error)
    res.status(500).json({
      success: false,
      error: '获取页面列表失败'
    })
  }
})

// 根据网站ID获取页面
router.get('/website/:websiteId', requireAuth, async (req, res) => {
  try {
    const { websiteId } = req.params

    // 验证网站是否属于当前用户
    const website = await prisma.website.findFirst({
      where: {
        id: websiteId,
        ownerId: req.user.id
      }
    })

    if (!website) {
      return res.status(404).json({
        success: false,
        error: '网站不存在或无权访问'
      })
    }

    const pages = await prisma.page.findMany({
      where: {
        websiteId: websiteId
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: pages
    })
  } catch (error) {
    console.error('获取网站页面失败:', error)
    res.status(500).json({
      success: false,
      error: '获取网站页面失败'
    })
  }
})

// 获取单个页面
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params

    const page = await prisma.page.findFirst({
      where: {
        id: id,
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
        }
      }
    })

    if (!page) {
      return res.status(404).json({
        success: false,
        error: '页面不存在或无权访问'
      })
    }

    res.json({
      success: true,
      data: page
    })
  } catch (error) {
    console.error('获取页面详情失败:', error)
    res.status(500).json({
      success: false,
      error: '获取页面详情失败'
    })
  }
})

// 创建页面
router.post('/', requireAuth, validatePageCreate, async (req, res) => {
  try {
    const { title, slug, content, status, websiteId } = req.body

    // 验证网站是否属于当前用户
    const website = await prisma.website.findFirst({
      where: {
        id: websiteId,
        ownerId: req.user.id
      }
    })

    if (!website) {
      return res.status(404).json({
        success: false,
        error: '网站不存在或无权访问'
      })
    }

    // 检查同一网站下是否已存在相同的slug
    const existingPage = await prisma.page.findFirst({
      where: {
        websiteId: websiteId,
        slug: slug
      }
    })

    if (existingPage) {
      return res.status(400).json({
        success: false,
        error: 'URL路径已存在，请使用其他路径'
      })
    }

    // 验证网站所有权
    const ownerWebsite = await prisma.website.findFirst({
      where: {
        id: websiteId,
        ownerId: req.user.id
      }
    })

    if (!ownerWebsite) {
      return res.status(403).json({
        success: false,
        error: '无权限访问该网站'
      })
    }

    const page = await prisma.page.create({
      data: {
        title,
        slug,
        content: content || '',
        status: status || 'draft',
        websiteId,
        authorId: req.user.id
      },
      include: {
        website: {
          select: {
            id: true,
            name: true,
            domain: true
          }
        }
      }
    })

    res.status(201).json({
      success: true,
      message: '页面创建成功',
      data: page
    })
  } catch (error) {
    console.error('创建页面失败:', error)
    res.status(500).json({
      success: false,
      error: '创建页面失败'
    })
  }
})

// 更新页面
router.put('/:id', requireAuth, validatePageUpdate, async (req, res) => {
  try {
    const { id } = req.params
    const { title, slug, content, status } = req.body

    // 验证页面是否属于当前用户
    const existingPage = await prisma.page.findFirst({
      where: {
        id: id,
        website: {
          ownerId: req.user.id
        }
      }
    })

    if (!existingPage) {
      return res.status(404).json({
        success: false,
        error: '页面不存在或无权访问'
      })
    }

    // 如果更新了slug，检查同一网站下是否已存在相同的slug
    if (slug && slug !== existingPage.slug) {
      const duplicatePage = await prisma.page.findFirst({
        where: {
          websiteId: existingPage.websiteId,
          slug: slug,
          id: {
            not: id
          }
        }
      })

      if (duplicatePage) {
        return res.status(400).json({
          success: false,
          error: 'URL路径已存在，请使用其他路径'
        })
      }
    }

    const page = await prisma.page.update({
      where: {
        id: id
      },
      data: {
        ...(title && { title }),
        ...(slug && { slug }),
        ...(content !== undefined && { content }),
        ...(status && { status })
      },
      include: {
        website: {
          select: {
            id: true,
            name: true,
            domain: true
          }
        }
      }
    })

    res.json({
      success: true,
      message: '页面更新成功',
      data: page
    })
  } catch (error) {
    console.error('更新页面失败:', error)
    res.status(500).json({
      success: false,
      error: '更新页面失败'
    })
  }
})

// 切换页面发布状态
router.patch('/:id/publish', requireAuth, async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    if (!status || !['draft', 'published'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: '无效的状态值'
      })
    }

    // 验证页面是否属于当前用户
    const existingPage = await prisma.page.findFirst({
      where: {
        id: id,
        website: {
          ownerId: req.user.id
        }
      }
    })

    if (!existingPage) {
      return res.status(404).json({
        success: false,
        error: '页面不存在或无权访问'
      })
    }

    const page = await prisma.page.update({
      where: {
        id: id
      },
      data: {
        status: status
      }
    })

    res.json({
      success: true,
      message: `页面已${status === 'published' ? '发布' : '设为草稿'}`,
      data: page
    })
  } catch (error) {
    console.error('更新页面状态失败:', error)
    res.status(500).json({
      success: false,
      error: '更新页面状态失败'
    })
  }
})

// 删除页面
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params

    // 验证页面是否属于当前用户
    const existingPage = await prisma.page.findFirst({
      where: {
        id: id,
        website: {
          ownerId: req.user.id
        }
      }
    })

    if (!existingPage) {
      return res.status(404).json({
        success: false,
        error: '页面不存在或无权访问'
      })
    }

    await prisma.page.delete({
      where: {
        id: id
      }
    })

    res.json({
      success: true,
      message: '页面删除成功'
    })
  } catch (error) {
    console.error('删除页面失败:', error)
    res.status(500).json({
      success: false,
      error: '删除页面失败'
    })
  }
})

export default router