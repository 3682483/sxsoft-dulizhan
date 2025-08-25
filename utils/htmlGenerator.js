import { generateComponentHTML } from './components.js';

/**
 * HTML生成器工具类
 * 用于将页面内容转换为完整的静态HTML
 */
class HTMLGenerator {
    constructor() {
        this.defaultTemplate = {
            doctype: '<!DOCTYPE html>',
            htmlLang: 'zh-CN',
            charset: 'UTF-8',
            viewport: 'width=device-width, initial-scale=1.0',
            defaultCSS: `
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                }
                
                .container {
                    max-width: 1200px;
                    margin: 0 auto;
                    padding: 0 20px;
                }
                
                .component {
                    margin-bottom: 20px;
                }
                
                .text-component {
                    margin-bottom: 16px;
                }
                
                .heading-component {
                    margin-bottom: 20px;
                }
                
                .image-component {
                    margin-bottom: 20px;
                }
                
                .image-component img {
                    max-width: 100%;
                    height: auto;
                    border-radius: 8px;
                }
                
                .button-component {
                    margin-bottom: 16px;
                }
                
                .button-component button {
                    padding: 12px 24px;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    font-size: 16px;
                    transition: all 0.3s ease;
                }
                
                .button-component button:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                }
                
                .container-component {
                    padding: 20px;
                    margin-bottom: 20px;
                    border-radius: 8px;
                }
                
                .list-component {
                    margin-bottom: 20px;
                }
                
                .list-component ul, .list-component ol {
                    padding-left: 20px;
                }
                
                .list-component li {
                    margin-bottom: 8px;
                }
                
                .link-component {
                    margin-bottom: 16px;
                }
                
                .link-component a {
                    color: #007bff;
                    text-decoration: none;
                    transition: color 0.3s ease;
                }
                
                .link-component a:hover {
                    color: #0056b3;
                    text-decoration: underline;
                }
                
                .divider-component {
                    margin: 30px 0;
                }
                
                .divider-component hr {
                    border: none;
                    height: 1px;
                    background: #dee2e6;
                }
                
                .spacer-component {
                    margin-bottom: 20px;
                }
                
                .video-component {
                    margin-bottom: 20px;
                }
                
                .video-component video {
                    width: 100%;
                    height: auto;
                    border-radius: 8px;
                }
                
                @media (max-width: 768px) {
                    .container {
                        padding: 0 15px;
                    }
                    
                    .component {
                        margin-bottom: 15px;
                    }
                    
                    .button-component button {
                        width: 100%;
                        padding: 14px 20px;
                    }
                }
            `
        };
    }

    /**
     * 生成完整的HTML页面
     * @param {Object} pageData - 页面数据
     * @param {Array} pageData.content - 页面组件内容
     * @param {string} pageData.title - 页面标题
     * @param {string} pageData.description - 页面描述
     * @param {string} pageData.keywords - 页面关键词
     * @param {Object} options - 生成选项
     * @returns {string} 完整的HTML字符串
     */
    generateHTML(pageData, options = {}) {
        const {
            content = [],
            title = '未命名页面',
            description = '',
            keywords = '',
            customCSS = '',
            customJS = '',
            favicon = '',
            analytics = ''
        } = pageData;

        const {
            includeContainer = true,
            minify = false,
            includeDefaultCSS = true,
            includeResponsive = true
        } = options;

        // 生成头部
        const head = this.generateHead({
            title,
            description,
            keywords,
            customCSS,
            favicon,
            analytics,
            includeDefaultCSS,
            includeResponsive
        });

        // 生成主体内容
        const body = this.generateBody(content, {
            includeContainer,
            customJS
        });

        // 组合完整HTML
        let html = `${this.defaultTemplate.doctype}
<html lang="${this.defaultTemplate.htmlLang}">
${head}
${body}
</html>`;

        // 压缩HTML（如果需要）
        if (minify) {
            html = this.minifyHTML(html);
        }

        return html;
    }

    /**
     * 生成HTML头部
     */
    generateHead({
        title,
        description,
        keywords,
        customCSS,
        favicon,
        analytics,
        includeDefaultCSS,
        includeResponsive
    }) {
        let head = `<head>
    <meta charset="${this.defaultTemplate.charset}">
    <meta name="viewport" content="${this.defaultTemplate.viewport}">`;

        // 页面标题
        head += `\n    <title>${this.escapeHTML(title)}</title>`;

        // SEO元标签
        if (description) {
            head += `\n    <meta name="description" content="${this.escapeHTML(description)}">`;
        }
        if (keywords) {
            head += `\n    <meta name="keywords" content="${this.escapeHTML(keywords)}">`;
        }

        // Favicon
        if (favicon) {
            head += `\n    <link rel="icon" href="${favicon}">`;
        }

        // 默认CSS样式
        if (includeDefaultCSS) {
            head += `\n    <style>${this.defaultTemplate.defaultCSS}</style>`;
        }

        // 自定义CSS
        if (customCSS) {
            head += `\n    <style>${customCSS}</style>`;
        }

        // 分析代码
        if (analytics) {
            head += `\n    ${analytics}`;
        }

        head += '\n</head>';
        return head;
    }

    /**
     * 生成HTML主体
     */
    generateBody(content, { includeContainer, customJS }) {
        let bodyContent = '';

        // 生成组件HTML
        if (Array.isArray(content)) {
            for (const component of content) {
                try {
                    const componentHTML = generateComponentHTML(component);
                    bodyContent += `    ${componentHTML}\n`;
                } catch (error) {
                    console.error('生成组件HTML失败:', error);
                    bodyContent += `    <!-- 组件渲染失败: ${component.type} -->\n`;
                }
            }
        }

        // 包装容器
        if (includeContainer && bodyContent) {
            bodyContent = `    <div class="container">\n${bodyContent}    </div>\n`;
        }

        let body = `<body>\n${bodyContent}`;

        // 自定义JavaScript
        if (customJS) {
            body += `    <script>${customJS}</script>\n`;
        }

        body += '</body>';
        return body;
    }

    /**
     * 生成页面预览HTML（用于编辑器预览）
     */
    generatePreviewHTML(content, options = {}) {
        const previewOptions = {
            includeContainer: false,
            includeDefaultCSS: true,
            includeResponsive: true,
            ...options
        };

        let html = '';
        if (Array.isArray(content)) {
            for (const component of content) {
                try {
                    html += generateComponentHTML(component);
                } catch (error) {
                    console.error('生成预览HTML失败:', error);
                    html += `<!-- 组件渲染失败: ${component.type} -->`;
                }
            }
        }

        return html;
    }

    /**
     * 压缩HTML
     */
    minifyHTML(html) {
        return html
            .replace(/\s+/g, ' ')  // 多个空格替换为单个空格
            .replace(/> </g, '><')  // 移除标签间的空格
            .replace(/^\s+|\s+$/gm, '')  // 移除行首行尾空格
            .trim();
    }

    /**
     * 转义HTML特殊字符
     */
    escapeHTML(text) {
        const div = { innerHTML: '' };
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 生成AMP页面（加速移动页面）
     */
    generateAMPHTML(pageData, options = {}) {
        // AMP页面的特殊处理
        const ampOptions = {
            ...options,
            includeDefaultCSS: false,  // AMP有自己的CSS限制
            customJS: ''  // AMP不允许自定义JavaScript
        };

        let html = this.generateHTML(pageData, ampOptions);
        
        // 添加AMP特定的标签和属性
        html = html.replace('<html lang="zh-CN">', '<html ⚡ lang="zh-CN">');
        html = html.replace('<head>', '<head>\n    <script async src="https://cdn.ampproject.org/v0.js"></script>');
        
        return html;
    }

    /**
     * 生成静态站点地图
     */
    generateSitemap(pages) {
        let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n';
        sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
        
        for (const page of pages) {
            sitemap += '  <url>\n';
            sitemap += `    <loc>${page.url}</loc>\n`;
            if (page.lastModified) {
                sitemap += `    <lastmod>${page.lastModified}</lastmod>\n`;
            }
            sitemap += '  </url>\n';
        }
        
        sitemap += '</urlset>';
        return sitemap;
    }

    /**
     * 生成RSS订阅
     */
    generateRSS(siteInfo, pages) {
        let rss = '<?xml version="1.0" encoding="UTF-8"?>\n';
        rss += '<rss version="2.0">\n';
        rss += '  <channel>\n';
        rss += `    <title>${this.escapeHTML(siteInfo.title)}</title>\n`;
        rss += `    <description>${this.escapeHTML(siteInfo.description)}</description>\n`;
        rss += `    <link>${siteInfo.url}</link>\n`;
        
        for (const page of pages) {
            rss += '    <item>\n';
            rss += `      <title>${this.escapeHTML(page.title)}</title>\n`;
            rss += `      <description>${this.escapeHTML(page.description || '')}</description>\n`;
            rss += `      <link>${page.url}</link>\n`;
            if (page.publishDate) {
                rss += `      <pubDate>${new Date(page.publishDate).toUTCString()}</pubDate>\n`;
            }
            rss += '    </item>\n';
        }
        
        rss += '  </channel>\n';
        rss += '</rss>';
        return rss;
    }
}

export default HTMLGenerator;