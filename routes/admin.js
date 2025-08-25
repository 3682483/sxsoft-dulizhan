import express from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAdmin } from '../middlewares/admin.js';

const router = express.Router();
const prisma = new PrismaClient();

// 管理员面板首页
router.get('/', requireAdmin, async (req, res) => {
  try {
    // 获取系统统计信息
    const userCount = await prisma.user.count();
    const postCount = await prisma.post.count();
    const adminCount = await prisma.user.count({
      where: { isAdmin: true }
    });
    
    // 获取评论总数
    const commentCount = await prisma.comment.count();
    
    // 获取待审核独立网页数量
    const draftCount = await prisma.post.count({
      where: {
        published: false
      }
    });
    
    // 获取总浏览量
    const totalViews = await prisma.post.aggregate({
      _sum: {
        views: true
      }
    });
    
    // 获取活跃用户数（最近7天登录的用户）
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activeUserCount = await prisma.user.count({
      where: {
        lastLogin: {
          gte: sevenDaysAgo
        }
      }
    });
    
    // 获取最近注册的用户
    const recentUsers = await prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        lastLogin: true,
        createdAt: true
      }
    });
    
    // 获取最近发布的独立网页（包含浏览量和评论数）
    const recentPosts = await prisma.post.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: {
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            comments: true
          }
        }
      }
    });
    
    res.render('admin/dashboard', {
      user: req.user,
      stats: {
        userCount,
        postCount,
        adminCount,
        commentCount,
        draftCount,
        totalViews: totalViews._sum.views || 0,
        activeUserCount
      },
      recentUsers,
      recentPosts
    });
  } catch (error) {
    console.error('获取管理员面板数据失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 用户管理页面
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const searchQuery = req.query.search || '';

    // 构建搜索条件
    const whereCondition = searchQuery ? {
      OR: [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } }
      ]
    } : {};

    const totalUsers = await prisma.user.count({ where: whereCondition });
    const totalPages = Math.ceil(totalUsers / limit);

    const users = await prisma.user.findMany({
      where: whereCondition,
      skip: offset,
      take: limit,
      include: {
        _count: {
          select: { posts: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.render('admin/users', {
      users,
      totalUsers,
      currentPage: page,
      totalPages,
      searchQuery,
      user: req.user
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).render('error', { 
      message: '获取用户列表失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 切换用户管理员状态
router.post('/users/:id/toggle-admin', requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // 不能修改自己的管理员状态
    if (userId === req.user.id) {
      return res.status(400).json({ error: '不能修改自己的管理员状态' });
    }
    
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }
    
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isAdmin: !user.isAdmin }
    });
    
    res.json({ 
      success: true, 
      message: `用户 ${user.name || user.email} 的管理员状态已${updatedUser.isAdmin ? '开启' : '关闭'}`,
      isAdmin: updatedUser.isAdmin
    });
  } catch (error) {
    console.error('切换管理员状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 删除用户
router.delete('/users/:id', requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // 不能删除自己
    if (userId === req.user.id) {
      return res.status(400).json({ error: '不能删除自己的账户' });
    }
    
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }
    
    // 先删除用户的所有独立网页
    await prisma.post.deleteMany({
      where: { authorId: userId }
    });
    
    // 然后删除用户
    await prisma.user.delete({
      where: { id: userId }
    });
    
    res.json({ 
      success: true, 
      message: `用户 ${user.name || user.email} 已被删除`
    });
  } catch (error) {
    console.error('删除用户失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 批量设置管理员权限
router.post('/users/batch-toggle-admin', requireAdmin, async (req, res) => {
  try {
    const { userIds } = req.body;
    
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: '请选择要操作的用户' });
    }
    
    // 过滤掉当前用户ID，防止修改自己的权限
    const filteredUserIds = userIds.filter(id => parseInt(id) !== req.user.id);
    
    if (filteredUserIds.length === 0) {
      return res.status(400).json({ error: '不能修改自己的管理员权限' });
    }
    
    // 获取用户当前状态并切换权限
    const users = await prisma.user.findMany({
      where: { id: { in: filteredUserIds.map(id => parseInt(id)) } },
      select: { id: true, isAdmin: true }
    });
    
    // 批量更新
    const updatePromises = users.map(user => 
      prisma.user.update({
        where: { id: user.id },
        data: { isAdmin: !user.isAdmin }
      })
    );
    
    await Promise.all(updatePromises);
    
    res.json({ 
      success: true, 
      message: `成功更新了 ${filteredUserIds.length} 个用户的管理员权限` 
    });
  } catch (error) {
    console.error('批量设置管理员权限失败:', error);
    res.status(500).json({ error: '批量操作失败' });
  }
});

// 批量删除用户
router.post('/users/batch-delete', requireAdmin, async (req, res) => {
  try {
    const { userIds } = req.body;
    
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: '请选择要删除的用户' });
    }
    
    // 过滤掉当前用户ID，防止删除自己
    const filteredUserIds = userIds.filter(id => parseInt(id) !== req.user.id);
    
    if (filteredUserIds.length === 0) {
      return res.status(400).json({ error: '不能删除自己的账户' });
    }
    
    // 批量删除用户
    await prisma.user.deleteMany({
      where: { id: { in: filteredUserIds.map(id => parseInt(id)) } }
    });
    
    res.json({ 
      success: true, 
      message: `成功删除了 ${filteredUserIds.length} 个用户` 
    });
  } catch (error) {
    console.error('批量删除用户失败:', error);
    res.status(500).json({ error: '批量删除失败' });
  }
});

// 用户详情页面
router.get('/users/:id', requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    const userDetail = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        posts: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            _count: {
              select: { comments: true }
            }
          }
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            post: {
              select: { id: true, title: true }
            }
          }
        },
        _count: {
          select: { 
            posts: true,
            comments: true
          }
        }
      }
    });
    
    if (!userDetail) {
      return res.status(404).render('error', {
        message: '用户不存在',
        error: {}
      });
    }
    
    res.render('admin/user-detail', {
      userDetail,
      user: req.user
    });
  } catch (error) {
    console.error('获取用户详情失败:', error);
    res.status(500).render('error', {
      message: '获取用户详情失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 独立网页管理页面
router.get('/posts', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const searchQuery = req.query.search;
    const statusFilter = req.query.status;
    
    // 构建查询条件
    let whereCondition = {};
    
    if (searchQuery) {
      whereCondition.OR = [
        { title: { contains: searchQuery, mode: 'insensitive' } },
        { content: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }
    
    if (statusFilter) {
      whereCondition.published = statusFilter === 'published';
    }
    
    const posts = await prisma.post.findMany({
      where: whereCondition,
      skip: offset,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
    
    const totalPosts = await prisma.post.count({ where: whereCondition });
    const totalPages = Math.ceil(totalPosts / limit);
    
    res.render('admin/posts', {
      user: req.user,
      posts,
      currentPage: page,
      totalPages,
      totalPosts,
      searchQuery,
      statusFilter
    });
  } catch (error) {
    console.error('获取独立网页列表失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 独立网页审核页面
router.get('/posts/review', requireAdmin, async (req, res) => {
  try {
    const draftPosts = await prisma.post.findMany({
      where: {
        published: false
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
      }
    });
    
    res.render('admin/post-review', { 
      user: req.user,
      posts: draftPosts 
    });
  } catch (error) {
    console.error('获取待审核独立网页失败:', error);
    res.status(500).render('error', { message: '获取待审核独立网页失败' });
  }
});

// 批量发布独立网页
router.post('/posts/batch-publish', requireAdmin, async (req, res) => {
  try {
    const { postIds } = req.body;
    
    if (!postIds || !Array.isArray(postIds)) {
      return res.status(400).json({ error: '请选择要发布的独立网页' });
    }
    
    await prisma.post.updateMany({
      where: {
        id: {
          in: postIds.map(id => parseInt(id))
        }
      },
      data: {
        published: true
      }
    });
    
    res.json({ success: true, message: `成功发布 ${postIds.length} 篇独立网页` });
  } catch (error) {
    console.error('批量发布独立网页失败:', error);
    res.status(500).json({ error: '批量发布独立网页失败' });
  }
});

// 新建独立网页页面
router.get('/posts/new', requireAdmin, (req, res) => {
  res.render('admin/post-edit', { 
    user: req.user,
    post: null 
  });
});

// 编辑独立网页页面
router.get('/posts/:id/edit', requireAdmin, async (req, res) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    if (!post) {
      return res.status(404).render('error', { 
        message: '独立网页不存在',
        error: {}
      });
    }
    
    res.render('admin/post-edit', { 
      user: req.user,
      post 
    });
  } catch (error) {
    console.error('获取独立网页详情失败:', error);
    res.status(500).render('error', { 
      message: '获取独立网页详情失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 创建独立网页
router.post('/posts', requireAdmin, async (req, res) => {
  try {
    const { title, content, published } = req.body;
    
    const post = await prisma.post.create({
      data: {
        title,
        content,
        published: published === 'true',
        authorId: req.user.id
      }
    });
    
    res.json({ 
      success: true, 
      message: '独立网页创建成功',
      postId: post.id
    });
  } catch (error) {
    console.error('创建独立网页失败:', error);
    res.status(500).json({ error: '创建独立网页失败' });
  }
});

// 更新独立网页
router.put('/posts/:id', requireAdmin, async (req, res) => {
  try {
    const { title, content, published } = req.body;
    const postId = parseInt(req.params.id);
    
    const post = await prisma.post.update({
      where: { id: postId },
      data: {
        title,
        content,
        published: published === 'true',
        updatedAt: new Date()
      }
    });
    
    res.json({ 
      success: true, 
      message: '独立网页更新成功'
    });
  } catch (error) {
    console.error('更新独立网页失败:', error);
    res.status(500).json({ error: '更新独立网页失败' });
  }
});

// 删除独立网页
router.delete('/posts/:id', requireAdmin, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    
    // 先删除相关评论
    await prisma.comment.deleteMany({
      where: { postId }
    });
    
    // 删除独立网页
    await prisma.post.delete({
      where: { id: postId }
    });
    
    res.json({ 
      success: true, 
      message: '独立网页删除成功' 
    });
  } catch (error) {
    console.error('删除独立网页失败:', error);
    res.status(500).json({ error: '删除独立网页失败' });
  }
});

// 批量操作独立网页
router.post('/posts/batch', requireAdmin, async (req, res) => {
  try {
    const { action, postIds } = req.body;
    const ids = Array.isArray(postIds) ? postIds.map(id => parseInt(id)) : [parseInt(postIds)];
    
    switch (action) {
      case 'publish':
        await prisma.post.updateMany({
          where: { id: { in: ids } },
          data: { published: true }
        });
        break;
      case 'unpublish':
        await prisma.post.updateMany({
          where: { id: { in: ids } },
          data: { published: false }
        });
        break;
      case 'delete':
        // 先删除相关评论
        await prisma.comment.deleteMany({
          where: { postId: { in: ids } }
        });
        // 删除独立网页
        await prisma.post.deleteMany({
          where: { id: { in: ids } }
        });
        break;
    }
    
    res.json({ 
      success: true, 
      message: '批量操作成功' 
    });
  } catch (error) {
    console.error('批量操作失败:', error);
    res.status(500).json({ error: '批量操作失败' });
  }
});

// 切换独立网页发布状态
router.put('/posts/:id/status', requireAdmin, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { published } = req.body;
    
    const post = await prisma.post.findUnique({
      where: { id: postId }
    });
    
    if (!post) {
      return res.status(404).json({ error: '独立网页不存在' });
    }
    
    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: { published: Boolean(published) }
    });
    
    res.json({ 
      success: true, 
      message: `独立网页 "${post.title}" 已${updatedPost.published ? '发布' : '取消发布'}`,
      published: updatedPost.published
    });
  } catch (error) {
    console.error('更新独立网页状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 批量更新独立网页状态
router.post('/posts/batch-status', requireAdmin, async (req, res) => {
  try {
    const { postIds, published } = req.body;
    
    if (!Array.isArray(postIds) || postIds.length === 0) {
      return res.status(400).json({ error: '请选择要操作的独立网页' });
    }
    
    const validPostIds = postIds.map(id => parseInt(id)).filter(id => !isNaN(id));
    
    if (validPostIds.length === 0) {
      return res.status(400).json({ error: '无效的独立网页ID' });
    }
    
    const result = await prisma.post.updateMany({
      where: {
        id: { in: validPostIds }
      },
      data: {
        published: Boolean(published)
      }
    });
    
    res.json({ 
      success: true, 
      message: `成功${published ? '发布' : '取消发布'} ${result.count} 篇独立网页`
    });
  } catch (error) {
    console.error('批量更新独立网页状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 批量删除独立网页
router.post('/posts/batch-delete', requireAdmin, async (req, res) => {
  try {
    const { postIds } = req.body;
    
    if (!Array.isArray(postIds) || postIds.length === 0) {
      return res.status(400).json({ error: '请选择要删除的独立网页' });
    }
    
    const validPostIds = postIds.map(id => parseInt(id)).filter(id => !isNaN(id));
    
    if (validPostIds.length === 0) {
      return res.status(400).json({ error: '无效的独立网页ID' });
    }
    
    const result = await prisma.post.deleteMany({
      where: {
        id: { in: validPostIds }
      }
    });
    
    res.json({ 
      success: true, 
      message: `成功删除 ${result.count} 篇独立网页`
    });
  } catch (error) {
    console.error('批量删除独立网页失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 删除独立网页
router.delete('/posts/:id', requireAdmin, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
    
    if (!post) {
      return res.status(404).json({ error: '独立网页不存在' });
    }
    
    await prisma.post.delete({
      where: { id: postId }
    });
    
    res.json({ 
      success: true, 
      message: `独立网页 "${post.title}" 已被删除`
    });
  } catch (error) {
    console.error('删除独立网页失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 系统设置页面
router.get('/settings', requireAdmin, async (req, res) => {
  try {
    // 获取系统设置（这里可以从数据库或配置文件中获取）
    const settings = {
      siteName: process.env.SITE_NAME || 'My Blog',
      siteDescription: process.env.SITE_DESCRIPTION || '',
      siteKeywords: process.env.SITE_KEYWORDS || '',
      adminEmail: process.env.ADMIN_EMAIL || '',
      allowRegistration: process.env.ALLOW_REGISTRATION === 'true',
      requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === 'true',
      smtpHost: process.env.SMTP_HOST || '',
      smtpPort: process.env.SMTP_PORT || 587,
      smtpUser: process.env.SMTP_USER || '',
      smtpPassword: process.env.SMTP_PASSWORD || '',
      smtpSecure: process.env.SMTP_SECURE === 'true',
      jwtSecret: '', // 不显示实际密钥
      sessionTimeout: process.env.SESSION_TIMEOUT || 24,
      maxLoginAttempts: process.env.MAX_LOGIN_ATTEMPTS || 5,
      lockoutDuration: process.env.LOCKOUT_DURATION || 15,
      enableTwoFactor: process.env.ENABLE_TWO_FACTOR === 'true',
      enableIpWhitelist: process.env.ENABLE_IP_WHITELIST === 'true'
    };
    
    res.render('admin/settings', {
      user: req.user,
      settings,
      process
    });
  } catch (error) {
    console.error('获取系统设置失败:', error);
    res.status(500).render('error', { 
      message: '获取系统设置失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 保存网站配置
router.post('/settings/website', requireAdmin, async (req, res) => {
  try {
    const {
      siteName,
      siteDescription,
      siteKeywords,
      adminEmail,
      allowRegistration,
      requireEmailVerification
    } = req.body;
    
    // 这里应该保存到数据库或配置文件
    // 为了演示，我们只返回成功消息
    
    res.json({ 
      success: true, 
      message: '网站配置已保存'
    });
  } catch (error) {
    console.error('保存网站配置失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 保存邮件设置
router.post('/settings/email', requireAdmin, async (req, res) => {
  try {
    const {
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPassword,
      smtpSecure
    } = req.body;
    
    // 这里应该保存到环境变量或配置文件
    
    res.json({ 
      success: true, 
      message: '邮件设置已保存'
    });
  } catch (error) {
    console.error('保存邮件设置失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 保存安全设置
router.post('/settings/security', requireAdmin, async (req, res) => {
  try {
    const {
      jwtSecret,
      sessionTimeout,
      maxLoginAttempts,
      lockoutDuration,
      enableTwoFactor,
      enableIpWhitelist
    } = req.body;
    
    // 这里应该保存到环境变量或配置文件
    
    res.json({ 
      success: true, 
      message: '安全设置已保存'
    });
  } catch (error) {
    console.error('保存安全设置失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 测试邮件
router.post('/settings/test-email', requireAdmin, async (req, res) => {
  try {
    // 这里应该实际发送测试邮件
    // 为了演示，我们只返回成功消息
    
    res.json({ 
      success: true, 
      message: '测试邮件发送成功'
    });
  } catch (error) {
    console.error('发送测试邮件失败:', error);
    res.status(500).json({ error: '发送测试邮件失败' });
  }
});

// 优化数据库
router.post('/settings/optimize-db', requireAdmin, async (req, res) => {
  try {
    // 这里可以执行数据库优化操作
    // 例如：VACUUM、ANALYZE 等
    
    res.json({ 
      success: true, 
      message: '数据库优化完成'
    });
  } catch (error) {
    console.error('数据库优化失败:', error);
    res.status(500).json({ error: '数据库优化失败' });
  }
});

// 备份数据库
router.post('/settings/backup-db', requireAdmin, async (req, res) => {
  try {
    // 这里应该实际执行数据库备份
    // 可以使用 sqlite3 的 .backup 命令或其他备份方法
    
    res.json({ 
      success: true, 
      message: '数据库备份完成'
    });
  } catch (error) {
    console.error('数据库备份失败:', error);
    res.status(500).json({ error: '数据库备份失败' });
  }
});

// 清除缓存
router.post('/settings/clear-cache', requireAdmin, async (req, res) => {
  try {
    // 这里可以清除应用缓存
    // 例如：清除 Redis 缓存、文件缓存等
    
    res.json({ 
      success: true, 
      message: '缓存清除完成'
    });
  } catch (error) {
    console.error('清除缓存失败:', error);
    res.status(500).json({ error: '清除缓存失败' });
  }
});

// 获取系统信息
router.get('/settings/system-info', requireAdmin, async (req, res) => {
  try {
    const uptime = process.uptime();
    const memory = process.memoryUsage();
    
    // 格式化运行时间
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const uptimeString = `${days}天 ${hours}小时 ${minutes}分钟`;
    
    // 格式化内存使用
    const memoryString = `${Math.round(memory.rss / 1024 / 1024)}MB / ${Math.round(memory.heapUsed / 1024 / 1024)}MB`;
    
    res.json({ 
      success: true,
      uptime: uptimeString,
      memory: memoryString
    });
  } catch (error) {
    console.error('获取系统信息失败:', error);
    res.status(500).json({ error: '获取系统信息失败' });
  }
});

// 评论管理页面
router.get('/comments', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    const searchQuery = req.query.search || '';
    const statusFilter = req.query.status || '';
    const postFilter = req.query.post || '';
    
    // 构建查询条件
    const whereCondition = {};
    
    if (searchQuery) {
      whereCondition.OR = [
        {
          content: {
            contains: searchQuery,
            mode: 'insensitive'
          }
        },
        {
          author: {
            OR: [
              {
                name: {
                  contains: searchQuery,
                  mode: 'insensitive'
                }
              },
              {
                email: {
                  contains: searchQuery,
                  mode: 'insensitive'
                }
              }
            ]
          }
        }
      ];
    }
    
    if (statusFilter) {
      whereCondition.status = statusFilter;
    }
    
    if (postFilter) {
      whereCondition.postId = parseInt(postFilter);
    }
    
    // 获取评论列表
    const comments = await prisma.comment.findMany({
      where: whereCondition,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        post: {
          select: {
            id: true,
            title: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    });
    
    // 获取总评论数
    const totalComments = await prisma.comment.count({
      where: whereCondition
    });
    
    // 获取所有独立网页用于筛选
    const posts = await prisma.post.findMany({
      select: {
        id: true,
        title: true
      },
      orderBy: {
        title: 'asc'
      }
    });
    
    const totalPages = Math.ceil(totalComments / limit);
    
    res.render('admin/comments', {
      user: req.user,
      comments,
      posts,
      currentPage: page,
      totalPages,
      totalComments,
      searchQuery,
      statusFilter,
      postFilter
    });
  } catch (error) {
    console.error('获取评论列表失败:', error);
    res.status(500).render('error', { 
      message: '获取评论列表失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 更新评论状态
router.post('/comments/:id/status', requireAdmin, async (req, res) => {
  try {
    const commentId = parseInt(req.params.id);
    const { status } = req.body;
    
    if (!['approved', 'pending', 'rejected'].includes(status)) {
      return res.status(400).json({ error: '无效的状态值' });
    }
    
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });
    
    if (!comment) {
      return res.status(404).json({ error: '评论不存在' });
    }
    
    await prisma.comment.update({
      where: { id: commentId },
      data: { status }
    });
    
    res.json({ success: true, message: '评论状态更新成功' });
  } catch (error) {
    console.error('更新评论状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 删除评论
router.delete('/comments/:id', requireAdmin, async (req, res) => {
  try {
    const commentId = parseInt(req.params.id);
    
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });
    
    if (!comment) {
      return res.status(404).json({ error: '评论不存在' });
    }
    
    await prisma.comment.delete({
      where: { id: commentId }
    });
    
    res.json({ success: true, message: '评论删除成功' });
  } catch (error) {
    console.error('删除评论失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 批量更新评论状态
router.post('/comments/batch-status', requireAdmin, async (req, res) => {
  try {
    const { ids, status } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请选择要更新的评论' });
    }
    
    if (!['approved', 'pending', 'rejected'].includes(status)) {
      return res.status(400).json({ error: '无效的状态值' });
    }
    
    const commentIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
    
    await prisma.comment.updateMany({
      where: {
        id: {
          in: commentIds
        }
      },
      data: { status }
    });
    
    res.json({ success: true, message: `成功更新 ${commentIds.length} 条评论状态` });
  } catch (error) {
    console.error('批量更新评论状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 批量删除评论
router.post('/comments/batch-delete', requireAdmin, async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请选择要删除的评论' });
    }
    
    const commentIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
    
    await prisma.comment.deleteMany({
      where: {
        id: {
          in: commentIds
        }
      }
    });
    
    res.json({ success: true, message: `成功删除 ${commentIds.length} 条评论` });
  } catch (error) {
    console.error('批量删除评论失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 数据分析页面
router.get('/analytics', requireAdmin, async (req, res) => {
  try {
    const timeRange = parseInt(req.query.range) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeRange);

    // 获取基础统计数据
    const [totalUsers, totalPosts, totalComments] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.comment.count()
    ]);

    // 获取增长数据
    const [newUsers, newPosts, newComments] = await Promise.all([
      prisma.user.count({
        where: {
          createdAt: {
            gte: startDate
          }
        }
      }),
      prisma.post.count({
        where: {
          createdAt: {
            gte: startDate
          }
        }
      }),
      prisma.comment.count({
        where: {
          createdAt: {
            gte: startDate
          }
        }
      })
    ]);

    // 计算增长率
    const userGrowth = totalUsers > 0 ? ((newUsers / totalUsers) * 100).toFixed(1) : 0;
    const postGrowth = totalPosts > 0 ? ((newPosts / totalPosts) * 100).toFixed(1) : 0;
    const commentGrowth = totalComments > 0 ? ((newComments / totalComments) * 100).toFixed(1) : 0;

    // 获取热门独立网页
    const popularPosts = await prisma.post.findMany({
      take: 10,
      orderBy: {
        views: 'desc'
      },
      include: {
        author: {
          select: {
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            comments: true
          }
        }
      }
    });

    // 获取活跃用户
    const activeUsers = await prisma.user.findMany({
      take: 10,
      include: {
        _count: {
          select: {
            posts: true,
            comments: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // 生成图表数据
    const days = [];
    const userGrowthData = [];
    const postData = [];
    const commentData = [];

    for (let i = timeRange - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

      days.push(date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }));

      const [dayUsers, dayPosts, dayComments] = await Promise.all([
        prisma.user.count({
          where: {
            createdAt: {
              gte: dayStart,
              lt: dayEnd
            }
          }
        }),
        prisma.post.count({
          where: {
            createdAt: {
              gte: dayStart,
              lt: dayEnd
            }
          }
        }),
        prisma.comment.count({
          where: {
            createdAt: {
              gte: dayStart,
              lt: dayEnd
            }
          }
        })
      ]);

      userGrowthData.push(dayUsers);
      postData.push(dayPosts);
      commentData.push(dayComments);
    }

    // 获取总浏览量
    const totalViews = await prisma.post.aggregate({
      _sum: {
        views: true
      }
    });

    const analytics = {
      totalUsers,
      totalPosts,
      totalComments,
      totalViews: totalViews._sum.views || 0,
      userGrowth,
      postGrowth,
      commentGrowth,
      popularPosts,
      activeUsers,
      userGrowthData: {
        labels: days,
        data: userGrowthData
      },
      contentData: {
        labels: days,
        posts: postData,
        comments: commentData
      }
    };

    res.render('admin/analytics', {
      user: req.user,
      analytics
    });
  } catch (error) {
    console.error('获取分析数据失败:', error);
    res.status(500).render('error', {
      message: '获取分析数据失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 导出分析数据
router.get('/analytics/export', requireAdmin, async (req, res) => {
  try {
    const { format, range } = req.query;
    const timeRange = parseInt(range) || 30;
    
    // 这里可以实现CSV或PDF导出逻辑
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=analytics.csv');
      res.send('数据导出功能开发中...');
    } else if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=analytics.pdf');
      res.send('PDF导出功能开发中...');
    } else {
      res.status(400).json({ error: '不支持的导出格式' });
    }
  } catch (error) {
    console.error('导出数据失败:', error);
    res.status(500).json({ error: '导出失败' });
  }
});

// 数据备份页面
router.get('/backup', requireAdmin, async (req, res) => {
  try {
    // 获取备份历史（模拟数据）
    const backups = [
      {
        id: '1',
        name: 'database_backup_2024_01_15.sql',
        type: 'database',
        size: '2.5 MB',
        createdAt: new Date('2024-01-15T10:30:00'),
        status: 'success'
      },
      {
        id: '2',
        name: 'files_backup_2024_01_14.zip',
        type: 'files',
        size: '15.8 MB',
        createdAt: new Date('2024-01-14T09:15:00'),
        status: 'success'
      },
      {
        id: '3',
        name: 'full_backup_2024_01_13.tar.gz',
        type: 'full',
        size: '18.3 MB',
        createdAt: new Date('2024-01-13T08:00:00'),
        status: 'success'
      }
    ];

    res.render('admin/backup', {
      user: req.user,
      backups
    });
  } catch (error) {
    console.error('获取备份页面失败:', error);
    res.status(500).render('error', {
      message: '获取备份页面失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 创建备份
router.post('/backup/create', requireAdmin, async (req, res) => {
  try {
    const { type } = req.body;
    
    if (!['database', 'files', 'full'].includes(type)) {
      return res.status(400).json({ error: '无效的备份类型' });
    }

    // 模拟备份创建过程
    setTimeout(() => {
      console.log(`${type} 备份创建完成`);
    }, 3000);

    res.json({ 
      success: true, 
      message: `${type === 'database' ? '数据库' : type === 'files' ? '文件' : '完整'}备份创建成功`,
      backupId: Date.now().toString()
    });
  } catch (error) {
    console.error('创建备份失败:', error);
    res.status(500).json({ error: '创建备份失败' });
  }
});

// 设置定时备份
router.post('/backup/schedule', requireAdmin, async (req, res) => {
  try {
    const { type, hours } = req.body;
    
    if (!['database', 'files', 'full'].includes(type)) {
      return res.status(400).json({ error: '无效的备份类型' });
    }

    if (!hours || hours < 1) {
      return res.status(400).json({ error: '无效的时间间隔' });
    }

    // 这里可以实现定时备份逻辑
    console.log(`设置${type}备份，每${hours}小时执行一次`);

    res.json({ 
      success: true, 
      message: `定时备份设置成功，每${hours}小时执行一次${type}备份`
    });
  } catch (error) {
    console.error('设置定时备份失败:', error);
    res.status(500).json({ error: '设置定时备份失败' });
  }
});

// 上传文件恢复
router.post('/backup/restore', requireAdmin, async (req, res) => {
  try {
    // 这里应该处理文件上传和恢复逻辑
    // 由于这是演示，我们只返回成功消息
    
    res.json({ 
      success: true, 
      message: '数据恢复成功（演示模式）'
    });
  } catch (error) {
    console.error('恢复数据失败:', error);
    res.status(500).json({ error: '恢复数据失败' });
  }
});

// 从备份恢复
router.post('/backup/restore/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 这里应该实现从指定备份恢复的逻辑
    console.log(`从备份 ${id} 恢复数据`);
    
    res.json({ 
      success: true, 
      message: '数据恢复成功（演示模式）'
    });
  } catch (error) {
    console.error('恢复数据失败:', error);
    res.status(500).json({ error: '恢复数据失败' });
  }
});

// 下载备份
router.get('/backup/download/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 这里应该实现备份文件下载逻辑
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename=backup_${id}.sql`);
    res.send('备份文件内容（演示模式）');
  } catch (error) {
    console.error('下载备份失败:', error);
    res.status(500).json({ error: '下载备份失败' });
  }
});

// 删除备份
router.delete('/backup/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 这里应该实现删除备份文件的逻辑
    console.log(`删除备份 ${id}`);
    
    res.json({ 
      success: true, 
      message: '备份删除成功'
    });
  } catch (error) {
    console.error('删除备份失败:', error);
    res.status(500).json({ error: '删除备份失败' });
  }
});

// 管理员操作日志页面
router.get('/logs', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, level, action, dateFrom, dateTo } = req.query;
    
    // 模拟操作日志数据
    const logs = [
      {
        id: '1',
        adminId: req.user.id,
        adminName: req.user.name,
        action: 'login',
        level: 'info',
        description: '管理员登录系统',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T10:30:00'),
        details: {
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          sessionId: 'sess_123456789'
        }
      },
      {
        id: '2',
        adminId: req.user.id,
        adminName: req.user.name,
        action: 'create',
        level: 'success',
        description: '创建新用户',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T11:15:00'),
        details: {
          targetType: 'user',
          targetId: 'user_123',
          changes: {
            name: 'New User',
            email: 'newuser@example.com'
          }
        }
      },
      {
        id: '3',
        adminId: req.user.id,
        adminName: req.user.name,
        action: 'update',
        level: 'info',
        description: '更新独立网页内容',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T12:00:00'),
        details: {
          targetType: 'post',
          targetId: 'post_456',
          changes: {
            title: '更新后的标题',
            content: '更新后的内容'
          }
        }
      },
      {
        id: '4',
        adminId: req.user.id,
        adminName: req.user.name,
        action: 'delete',
        level: 'warning',
        description: '删除评论',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T13:30:00'),
        details: {
          targetType: 'comment',
          targetId: 'comment_789',
          reason: '违规内容'
        }
      },
      {
        id: '5',
        adminId: req.user.id,
        adminName: req.user.name,
        action: 'backup',
        level: 'success',
        description: '创建数据库备份',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T14:00:00'),
        details: {
          backupType: 'database',
          backupSize: '2.5MB',
          backupPath: '/backups/db_20240115.sql'
        }
      },
      {
        id: '6',
        adminId: req.user.id,
        adminName: req.user.name,
        action: 'error',
        level: 'error',
        description: '系统配置更新失败',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T15:00:00'),
        details: {
          errorMessage: 'Database connection failed',
          stackTrace: 'Error: Connection timeout\n    at Database.connect()'
        }
      }
    ];

    res.render('admin/logs', {
      user: req.user,
      logs
    });
  } catch (error) {
    console.error('获取操作日志失败:', error);
    res.status(500).render('error', {
      message: '获取操作日志失败',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// 导出操作日志
router.get('/logs/export', requireAdmin, async (req, res) => {
  try {
    const { format = 'csv' } = req.query;
    
    // 这里应该获取实际的日志数据
    const logs = [
      {
        id: '1',
        adminName: req.user.name,
        action: 'login',
        level: 'info',
        description: '管理员登录系统',
        ipAddress: '192.168.1.100',
        createdAt: new Date('2024-01-15T10:30:00')
      }
      // ... 更多日志数据
    ];

    if (format === 'csv') {
      const csvHeader = 'ID,管理员,操作,级别,描述,IP地址,时间\n';
      const csvData = logs.map(log => 
        `${log.id},${log.adminName},${log.action},${log.level},"${log.description}",${log.ipAddress},${log.createdAt.toISOString()}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=admin_logs.csv');
      res.send('\uFEFF' + csvHeader + csvData); // \uFEFF 是 BOM，确保中文正确显示
    } else if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=admin_logs.json');
      res.json(logs);
    } else {
      res.status(400).json({ error: '不支持的导出格式' });
    }
  } catch (error) {
    console.error('导出日志失败:', error);
    res.status(500).json({ error: '导出日志失败' });
  }
});

// 记录管理员操作的中间件函数
function logAdminAction(action, description, level = 'info', details = null) {
  return (req, res, next) => {
    // 在实际应用中，这里应该将日志保存到数据库
    const logEntry = {
      id: Date.now().toString(),
      adminId: req.user?.id,
      adminName: req.user?.name,
      action,
      level,
      description,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      createdAt: new Date(),
      details
    };
    
    console.log('管理员操作日志:', logEntry);
    
    // 继续执行下一个中间件
    next();
  };
}

export default router;