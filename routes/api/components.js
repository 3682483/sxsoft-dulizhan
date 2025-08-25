import express from 'express'
import { requireAuth } from '../../middlewares/auth.js'
import {
  DEFAULT_COMPONENTS,
  COMPONENT_CATEGORIES,
  COMPONENT_TYPES,
  createComponent,
  validateComponent,
  generateComponentHTML
} from '../../utils/components.js'

const router = express.Router()

/**
 * GET /api/components
 * 获取所有可用组件
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        components: DEFAULT_COMPONENTS,
        categories: COMPONENT_CATEGORIES,
        types: COMPONENT_TYPES
      }
    })
  } catch (error) {
    console.error('获取组件库失败:', error)
    res.status(500).json({
      success: false,
      error: '获取组件库失败'
    })
  }
})

/**
 * GET /api/components/categories
 * 获取组件分类
 */
router.get('/categories', requireAuth, async (req, res) => {
  try {
    res.json({
      success: true,
      data: COMPONENT_CATEGORIES
    })
  } catch (error) {
    console.error('获取组件分类失败:', error)
    res.status(500).json({
      success: false,
      error: '获取组件分类失败'
    })
  }
})

/**
 * GET /api/components/category/:category
 * 根据分类获取组件
 */
router.get('/category/:category', requireAuth, async (req, res) => {
  try {
    const { category } = req.params
    
    if (!COMPONENT_CATEGORIES[category]) {
      return res.status(404).json({
        success: false,
        error: '组件分类不存在'
      })
    }

    const categoryComponents = Object.entries(DEFAULT_COMPONENTS)
      .filter(([type, config]) => config.category === category)
      .reduce((acc, [type, config]) => {
        acc[type] = config
        return acc
      }, {})

    res.json({
      success: true,
      data: {
        category: COMPONENT_CATEGORIES[category],
        components: categoryComponents
      }
    })
  } catch (error) {
    console.error('获取分类组件失败:', error)
    res.status(500).json({
      success: false,
      error: '获取分类组件失败'
    })
  }
})

/**
 * GET /api/components/:type
 * 获取特定类型的组件配置
 */
router.get('/:type', requireAuth, async (req, res) => {
  try {
    const { type } = req.params
    
    if (!DEFAULT_COMPONENTS[type]) {
      return res.status(404).json({
        success: false,
        error: '组件类型不存在'
      })
    }

    res.json({
      success: true,
      data: DEFAULT_COMPONENTS[type]
    })
  } catch (error) {
    console.error('获取组件配置失败:', error)
    res.status(500).json({
      success: false,
      error: '获取组件配置失败'
    })
  }
})

/**
 * POST /api/components/create
 * 创建组件实例
 */
router.post('/create', requireAuth, async (req, res) => {
  try {
    const { type, props = {} } = req.body

    if (!type) {
      return res.status(400).json({
        success: false,
        error: '组件类型不能为空'
      })
    }

    if (!DEFAULT_COMPONENTS[type]) {
      return res.status(400).json({
        success: false,
        error: '无效的组件类型'
      })
    }

    const component = createComponent(type, props)

    res.json({
      success: true,
      message: '组件创建成功',
      data: component
    })
  } catch (error) {
    console.error('创建组件失败:', error)
    res.status(500).json({
      success: false,
      error: error.message || '创建组件失败'
    })
  }
})

/**
 * POST /api/components/validate
 * 验证组件配置
 */
router.post('/validate', requireAuth, async (req, res) => {
  try {
    const { component } = req.body

    if (!component) {
      return res.status(400).json({
        success: false,
        error: '组件配置不能为空'
      })
    }

    const isValid = validateComponent(component)

    res.json({
      success: true,
      data: {
        isValid,
        component: isValid ? component : null
      }
    })
  } catch (error) {
    console.error('验证组件失败:', error)
    res.status(500).json({
      success: false,
      error: '验证组件失败'
    })
  }
})

/**
 * POST /api/components/render
 * 渲染组件为HTML
 */
router.post('/render', requireAuth, async (req, res) => {
  try {
    const { component } = req.body

    if (!component) {
      return res.status(400).json({
        success: false,
        error: '组件配置不能为空'
      })
    }

    if (!validateComponent(component)) {
      return res.status(400).json({
        success: false,
        error: '无效的组件配置'
      })
    }

    const html = generateComponentHTML(component)

    res.json({
      success: true,
      data: {
        html,
        component
      }
    })
  } catch (error) {
    console.error('渲染组件失败:', error)
    res.status(500).json({
      success: false,
      error: '渲染组件失败'
    })
  }
})

/**
 * POST /api/components/render-multiple
 * 批量渲染多个组件为HTML
 */
router.post('/render-multiple', requireAuth, async (req, res) => {
  try {
    const { components } = req.body

    if (!Array.isArray(components)) {
      return res.status(400).json({
        success: false,
        error: '组件列表必须是数组'
      })
    }

    const results = components.map((component, index) => {
      try {
        if (!validateComponent(component)) {
          return {
            index,
            success: false,
            error: '无效的组件配置',
            html: null
          }
        }

        const html = generateComponentHTML(component)
        return {
          index,
          success: true,
          html,
          component
        }
      } catch (error) {
        return {
          index,
          success: false,
          error: error.message,
          html: null
        }
      }
    })

    const successCount = results.filter(r => r.success).length
    const failureCount = results.length - successCount

    res.json({
      success: true,
      data: {
        results,
        summary: {
          total: results.length,
          success: successCount,
          failure: failureCount
        }
      }
    })
  } catch (error) {
    console.error('批量渲染组件失败:', error)
    res.status(500).json({
      success: false,
      error: '批量渲染组件失败'
    })
  }
})

export default router