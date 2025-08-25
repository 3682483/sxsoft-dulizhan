/**
 * 页面组件系统
 * 定义可重用的页面组件库
 */

// 组件类型定义
export const COMPONENT_TYPES = {
  TEXT: 'text',
  HEADING: 'heading',
  IMAGE: 'image',
  BUTTON: 'button',
  CONTAINER: 'container',
  LIST: 'list',
  LINK: 'link',
  DIVIDER: 'divider',
  SPACER: 'spacer',
  VIDEO: 'video'
}

// 默认组件配置
export const DEFAULT_COMPONENTS = {
  [COMPONENT_TYPES.TEXT]: {
    type: COMPONENT_TYPES.TEXT,
    name: '文本',
    icon: 'fas fa-font',
    category: 'basic',
    defaultProps: {
      content: '这是一段文本内容',
      fontSize: '16px',
      color: '#333333',
      textAlign: 'left',
      fontWeight: 'normal',
      lineHeight: '1.5'
    },
    editableProps: [
      { key: 'content', label: '文本内容', type: 'textarea' },
      { key: 'fontSize', label: '字体大小', type: 'select', options: ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'] },
      { key: 'color', label: '文字颜色', type: 'color' },
      { key: 'textAlign', label: '对齐方式', type: 'select', options: ['left', 'center', 'right', 'justify'] },
      { key: 'fontWeight', label: '字体粗细', type: 'select', options: ['normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'] },
      { key: 'lineHeight', label: '行高', type: 'select', options: ['1', '1.2', '1.5', '1.8', '2'] }
    ]
  },

  [COMPONENT_TYPES.HEADING]: {
    type: COMPONENT_TYPES.HEADING,
    name: '标题',
    icon: 'fas fa-heading',
    category: 'basic',
    defaultProps: {
      content: '这是一个标题',
      level: 'h2',
      fontSize: '24px',
      color: '#333333',
      textAlign: 'left',
      fontWeight: 'bold',
      marginTop: '20px',
      marginBottom: '10px'
    },
    editableProps: [
      { key: 'content', label: '标题内容', type: 'text' },
      { key: 'level', label: '标题级别', type: 'select', options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] },
      { key: 'fontSize', label: '字体大小', type: 'select', options: ['16px', '18px', '20px', '24px', '28px', '32px', '36px', '40px', '48px'] },
      { key: 'color', label: '文字颜色', type: 'color' },
      { key: 'textAlign', label: '对齐方式', type: 'select', options: ['left', 'center', 'right'] },
      { key: 'fontWeight', label: '字体粗细', type: 'select', options: ['normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'] },
      { key: 'marginTop', label: '上边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'marginBottom', label: '下边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] }
    ]
  },

  [COMPONENT_TYPES.IMAGE]: {
    type: COMPONENT_TYPES.IMAGE,
    name: '图片',
    icon: 'fas fa-image',
    category: 'media',
    defaultProps: {
      src: 'https://via.placeholder.com/400x300',
      alt: '图片描述',
      width: '100%',
      height: 'auto',
      objectFit: 'cover',
      borderRadius: '0px',
      marginTop: '10px',
      marginBottom: '10px'
    },
    editableProps: [
      { key: 'src', label: '图片链接', type: 'text' },
      { key: 'alt', label: '图片描述', type: 'text' },
      { key: 'width', label: '宽度', type: 'select', options: ['auto', '100%', '50%', '300px', '400px', '500px', '600px', '800px'] },
      { key: 'height', label: '高度', type: 'select', options: ['auto', '200px', '300px', '400px', '500px', '600px'] },
      { key: 'objectFit', label: '填充方式', type: 'select', options: ['cover', 'contain', 'fill', 'scale-down', 'none'] },
      { key: 'borderRadius', label: '圆角', type: 'select', options: ['0px', '4px', '8px', '12px', '16px', '50%'] },
      { key: 'marginTop', label: '上边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'marginBottom', label: '下边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] }
    ]
  },

  [COMPONENT_TYPES.BUTTON]: {
    type: COMPONENT_TYPES.BUTTON,
    name: '按钮',
    icon: 'fas fa-square',
    category: 'interactive',
    defaultProps: {
      text: '点击按钮',
      href: '#',
      target: '_self',
      backgroundColor: '#007bff',
      color: '#ffffff',
      padding: '12px 24px',
      borderRadius: '4px',
      fontSize: '16px',
      fontWeight: 'normal',
      textAlign: 'center',
      display: 'inline-block',
      textDecoration: 'none',
      border: 'none',
      cursor: 'pointer',
      marginTop: '10px',
      marginBottom: '10px'
    },
    editableProps: [
      { key: 'text', label: '按钮文字', type: 'text' },
      { key: 'href', label: '链接地址', type: 'text' },
      { key: 'target', label: '打开方式', type: 'select', options: ['_self', '_blank'] },
      { key: 'backgroundColor', label: '背景颜色', type: 'color' },
      { key: 'color', label: '文字颜色', type: 'color' },
      { key: 'padding', label: '内边距', type: 'select', options: ['8px 16px', '12px 24px', '16px 32px', '20px 40px'] },
      { key: 'borderRadius', label: '圆角', type: 'select', options: ['0px', '4px', '8px', '12px', '16px', '24px'] },
      { key: 'fontSize', label: '字体大小', type: 'select', options: ['12px', '14px', '16px', '18px', '20px', '24px'] },
      { key: 'fontWeight', label: '字体粗细', type: 'select', options: ['normal', 'bold'] },
      { key: 'marginTop', label: '上边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'marginBottom', label: '下边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] }
    ]
  },

  [COMPONENT_TYPES.CONTAINER]: {
    type: COMPONENT_TYPES.CONTAINER,
    name: '容器',
    icon: 'fas fa-square-full',
    category: 'layout',
    defaultProps: {
      backgroundColor: 'transparent',
      padding: '20px',
      margin: '0px',
      borderRadius: '0px',
      border: 'none',
      minHeight: '100px',
      display: 'block'
    },
    editableProps: [
      { key: 'backgroundColor', label: '背景颜色', type: 'color' },
      { key: 'padding', label: '内边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'margin', label: '外边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'borderRadius', label: '圆角', type: 'select', options: ['0px', '4px', '8px', '12px', '16px'] },
      { key: 'border', label: '边框', type: 'select', options: ['none', '1px solid #ddd', '2px solid #ddd', '1px solid #333', '2px solid #333'] },
      { key: 'minHeight', label: '最小高度', type: 'select', options: ['auto', '50px', '100px', '150px', '200px', '300px'] }
    ],
    children: []
  },

  [COMPONENT_TYPES.LIST]: {
    type: COMPONENT_TYPES.LIST,
    name: '列表',
    icon: 'fas fa-list',
    category: 'basic',
    defaultProps: {
      listType: 'ul',
      items: ['列表项 1', '列表项 2', '列表项 3'],
      fontSize: '16px',
      color: '#333333',
      lineHeight: '1.5',
      marginTop: '10px',
      marginBottom: '10px'
    },
    editableProps: [
      { key: 'listType', label: '列表类型', type: 'select', options: ['ul', 'ol'] },
      { key: 'items', label: '列表项', type: 'array' },
      { key: 'fontSize', label: '字体大小', type: 'select', options: ['12px', '14px', '16px', '18px', '20px', '24px'] },
      { key: 'color', label: '文字颜色', type: 'color' },
      { key: 'lineHeight', label: '行高', type: 'select', options: ['1', '1.2', '1.5', '1.8', '2'] },
      { key: 'marginTop', label: '上边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'marginBottom', label: '下边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] }
    ]
  },

  [COMPONENT_TYPES.LINK]: {
    type: COMPONENT_TYPES.LINK,
    name: '链接',
    icon: 'fas fa-link',
    category: 'interactive',
    defaultProps: {
      text: '这是一个链接',
      href: '#',
      target: '_self',
      color: '#007bff',
      textDecoration: 'underline',
      fontSize: '16px',
      fontWeight: 'normal'
    },
    editableProps: [
      { key: 'text', label: '链接文字', type: 'text' },
      { key: 'href', label: '链接地址', type: 'text' },
      { key: 'target', label: '打开方式', type: 'select', options: ['_self', '_blank'] },
      { key: 'color', label: '文字颜色', type: 'color' },
      { key: 'textDecoration', label: '文字装饰', type: 'select', options: ['none', 'underline', 'overline', 'line-through'] },
      { key: 'fontSize', label: '字体大小', type: 'select', options: ['12px', '14px', '16px', '18px', '20px', '24px'] },
      { key: 'fontWeight', label: '字体粗细', type: 'select', options: ['normal', 'bold'] }
    ]
  },

  [COMPONENT_TYPES.DIVIDER]: {
    type: COMPONENT_TYPES.DIVIDER,
    name: '分割线',
    icon: 'fas fa-minus',
    category: 'layout',
    defaultProps: {
      height: '1px',
      backgroundColor: '#ddd',
      marginTop: '20px',
      marginBottom: '20px',
      width: '100%'
    },
    editableProps: [
      { key: 'height', label: '线条粗细', type: 'select', options: ['1px', '2px', '3px', '4px', '5px'] },
      { key: 'backgroundColor', label: '线条颜色', type: 'color' },
      { key: 'marginTop', label: '上边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'marginBottom', label: '下边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'width', label: '宽度', type: 'select', options: ['100%', '80%', '60%', '50%', '40%', '20%'] }
    ]
  },

  [COMPONENT_TYPES.SPACER]: {
    type: COMPONENT_TYPES.SPACER,
    name: '间距',
    icon: 'fas fa-arrows-alt-v',
    category: 'layout',
    defaultProps: {
      height: '20px'
    },
    editableProps: [
      { key: 'height', label: '间距高度', type: 'select', options: ['10px', '20px', '30px', '40px', '50px', '60px', '80px', '100px'] }
    ]
  },

  [COMPONENT_TYPES.VIDEO]: {
    type: COMPONENT_TYPES.VIDEO,
    name: '视频',
    icon: 'fas fa-video',
    category: 'media',
    defaultProps: {
      src: '',
      poster: '',
      width: '100%',
      height: '300px',
      controls: true,
      autoplay: false,
      loop: false,
      muted: false,
      marginTop: '10px',
      marginBottom: '10px'
    },
    editableProps: [
      { key: 'src', label: '视频链接', type: 'text' },
      { key: 'poster', label: '封面图片', type: 'text' },
      { key: 'width', label: '宽度', type: 'select', options: ['100%', '80%', '60%', '400px', '600px', '800px'] },
      { key: 'height', label: '高度', type: 'select', options: ['200px', '300px', '400px', '500px', '600px'] },
      { key: 'controls', label: '显示控制条', type: 'boolean' },
      { key: 'autoplay', label: '自动播放', type: 'boolean' },
      { key: 'loop', label: '循环播放', type: 'boolean' },
      { key: 'muted', label: '静音', type: 'boolean' },
      { key: 'marginTop', label: '上边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] },
      { key: 'marginBottom', label: '下边距', type: 'select', options: ['0px', '10px', '20px', '30px', '40px', '50px'] }
    ]
  }
}

// 组件分类
export const COMPONENT_CATEGORIES = {
  basic: { name: '基础组件', icon: 'fas fa-cube' },
  layout: { name: '布局组件', icon: 'fas fa-th-large' },
  media: { name: '媒体组件', icon: 'fas fa-photo-video' },
  interactive: { name: '交互组件', icon: 'fas fa-mouse-pointer' }
}

/**
 * 生成组件的HTML
 * @param {Object} component - 组件配置
 * @returns {string} - 生成的HTML字符串
 */
export function generateComponentHTML(component) {
  const { type, props = {} } = component
  const componentConfig = DEFAULT_COMPONENTS[type]
  
  if (!componentConfig) {
    return `<!-- 未知组件类型: ${type} -->`
  }

  // 合并默认属性和自定义属性
  const finalProps = { ...componentConfig.defaultProps, ...props }

  switch (type) {
    case COMPONENT_TYPES.TEXT:
      return `<p style="font-size: ${finalProps.fontSize}; color: ${finalProps.color}; text-align: ${finalProps.textAlign}; font-weight: ${finalProps.fontWeight}; line-height: ${finalProps.lineHeight}; margin: 0;">${finalProps.content}</p>`

    case COMPONENT_TYPES.HEADING:
      return `<${finalProps.level} style="font-size: ${finalProps.fontSize}; color: ${finalProps.color}; text-align: ${finalProps.textAlign}; font-weight: ${finalProps.fontWeight}; margin-top: ${finalProps.marginTop}; margin-bottom: ${finalProps.marginBottom};">${finalProps.content}</${finalProps.level}>`

    case COMPONENT_TYPES.IMAGE:
      return `<img src="${finalProps.src}" alt="${finalProps.alt}" style="width: ${finalProps.width}; height: ${finalProps.height}; object-fit: ${finalProps.objectFit}; border-radius: ${finalProps.borderRadius}; margin-top: ${finalProps.marginTop}; margin-bottom: ${finalProps.marginBottom}; display: block;" />`

    case COMPONENT_TYPES.BUTTON:
      return `<a href="${finalProps.href}" target="${finalProps.target}" style="background-color: ${finalProps.backgroundColor}; color: ${finalProps.color}; padding: ${finalProps.padding}; border-radius: ${finalProps.borderRadius}; font-size: ${finalProps.fontSize}; font-weight: ${finalProps.fontWeight}; text-align: ${finalProps.textAlign}; display: ${finalProps.display}; text-decoration: ${finalProps.textDecoration}; border: ${finalProps.border}; cursor: ${finalProps.cursor}; margin-top: ${finalProps.marginTop}; margin-bottom: ${finalProps.marginBottom};">${finalProps.text}</a>`

    case COMPONENT_TYPES.CONTAINER:
      const childrenHTML = component.children ? component.children.map(child => generateComponentHTML(child)).join('') : ''
      return `<div style="background-color: ${finalProps.backgroundColor}; padding: ${finalProps.padding}; margin: ${finalProps.margin}; border-radius: ${finalProps.borderRadius}; border: ${finalProps.border}; min-height: ${finalProps.minHeight}; display: ${finalProps.display};">${childrenHTML}</div>`

    case COMPONENT_TYPES.LIST:
      const listItems = finalProps.items.map(item => `<li>${item}</li>`).join('')
      return `<${finalProps.listType} style="font-size: ${finalProps.fontSize}; color: ${finalProps.color}; line-height: ${finalProps.lineHeight}; margin-top: ${finalProps.marginTop}; margin-bottom: ${finalProps.marginBottom};">${listItems}</${finalProps.listType}>`

    case COMPONENT_TYPES.LINK:
      return `<a href="${finalProps.href}" target="${finalProps.target}" style="color: ${finalProps.color}; text-decoration: ${finalProps.textDecoration}; font-size: ${finalProps.fontSize}; font-weight: ${finalProps.fontWeight};">${finalProps.text}</a>`

    case COMPONENT_TYPES.DIVIDER:
      return `<hr style="height: ${finalProps.height}; background-color: ${finalProps.backgroundColor}; border: none; margin-top: ${finalProps.marginTop}; margin-bottom: ${finalProps.marginBottom}; width: ${finalProps.width};" />`

    case COMPONENT_TYPES.SPACER:
      return `<div style="height: ${finalProps.height};"></div>`

    case COMPONENT_TYPES.VIDEO:
      const videoAttrs = []
      if (finalProps.controls) videoAttrs.push('controls')
      if (finalProps.autoplay) videoAttrs.push('autoplay')
      if (finalProps.loop) videoAttrs.push('loop')
      if (finalProps.muted) videoAttrs.push('muted')
      if (finalProps.poster) videoAttrs.push(`poster="${finalProps.poster}"`)
      
      return `<video src="${finalProps.src}" style="width: ${finalProps.width}; height: ${finalProps.height}; margin-top: ${finalProps.marginTop}; margin-bottom: ${finalProps.marginBottom}; display: block;" ${videoAttrs.join(' ')}></video>`

    default:
      return `<!-- 未实现的组件类型: ${type} -->`
  }
}

/**
 * 创建新组件实例
 * @param {string} type - 组件类型
 * @param {Object} customProps - 自定义属性
 * @returns {Object} - 组件实例
 */
export function createComponent(type, customProps = {}) {
  const componentConfig = DEFAULT_COMPONENTS[type]
  
  if (!componentConfig) {
    throw new Error(`未知组件类型: ${type}`)
  }

  return {
    id: generateComponentId(),
    type,
    props: { ...componentConfig.defaultProps, ...customProps },
    children: componentConfig.defaultProps.children || []
  }
}

/**
 * 生成组件ID
 * @returns {string} - 唯一组件ID
 */
function generateComponentId() {
  return 'comp_' + Math.random().toString(36).substr(2, 9)
}

/**
 * 验证组件配置
 * @param {Object} component - 组件配置
 * @returns {boolean} - 是否有效
 */
export function validateComponent(component) {
  if (!component || typeof component !== 'object') {
    return false
  }

  if (!component.type || !DEFAULT_COMPONENTS[component.type]) {
    return false
  }

  return true
}

export default {
  COMPONENT_TYPES,
  DEFAULT_COMPONENTS,
  COMPONENT_CATEGORIES,
  generateComponentHTML,
  createComponent,
  validateComponent
}