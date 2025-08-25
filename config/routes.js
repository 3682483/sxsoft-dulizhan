import express from 'express'
import indexRouter from '../routes/index.js'
import usersRouter from '../routes/users.js'
import postsRouter from '../routes/posts.js'
import authRouter from '../routes/auth.js'
import adminRouter from '../routes/admin.js'

const router = express.Router()

router.use('/', indexRouter)
router.use('/auth', authRouter)
router.use('/users', usersRouter)
router.use('/posts', postsRouter)
router.use('/admin', adminRouter)

export default router
