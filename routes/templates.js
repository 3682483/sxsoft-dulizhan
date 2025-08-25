import express from 'express';
import { requireAuthForPage } from '../middlewares/auth.js';

const router = express.Router();

// 模板管理页面
router.get('/', requireAuthForPage, (req, res) => {
    res.render('templates', {
        title: '模板管理',
        user: req.user
    });
});

export default router;