import express from 'express'
import indexRouter from '../routes/index.js'
import usersRouter from '../routes/users.js'
import postsRouter from '../routes/posts.js'
import authRouter from '../routes/auth.js'
import adminRouter from '../routes/admin.js'
import websitesRouter from '../routes/websites.js'
import pagesRouter from '../routes/pages.js'
import templatesRouter from '../routes/templates.js'
import apiWebsitesRouter from '../routes/api/websites.js'
import apiPagesRouter from '../routes/api/pages.js'
import componentsRouter from '../routes/api/components.js'
import apiTemplatesRouter from '../routes/api/templates.js'
import apiGeneratorRouter from '../routes/api/generator.js'

const router = express.Router()

router.use('/', indexRouter)
router.use('/auth', authRouter)
router.use('/users', usersRouter)
router.use('/posts', postsRouter)
router.use('/admin', adminRouter)
router.use('/websites', websitesRouter)
router.use('/pages', pagesRouter)
router.use('/templates', templatesRouter)
router.use('/api/websites', apiWebsitesRouter)
router.use('/api/pages', apiPagesRouter)
router.use('/api/components', componentsRouter)
router.use('/api/templates', apiTemplatesRouter)
router.use('/api/generator', apiGeneratorRouter)

export default router
