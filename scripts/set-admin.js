import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function setNoogooAsAdmin() {
  try {
    // 查找noogoo用户
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: 'noogoo' },
          { name: 'noogoo' },
          { email: { contains: 'noogoo' } }
        ]
      }
    });

    if (!user) {
      console.log('未找到noogoo用户，正在创建...');
      
      // 如果没有找到，创建noogoo用户作为管理员
      const newAdmin = await prisma.user.create({
        data: {
          email: 'noogoo@admin.com',
          name: 'noogoo',
          password: '$2b$10$example.hash.for.admin.user', // 这里应该是加密后的密码
          isAdmin: true
        }
      });
      
      console.log('已创建noogoo管理员用户:', newAdmin);
    } else {
      // 如果找到了，更新为管理员
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { isAdmin: true }
      });
      
      console.log('已将用户设置为管理员:', updatedUser);
    }
    
    // 显示所有管理员用户
    const admins = await prisma.user.findMany({
      where: { isAdmin: true },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        createdAt: true
      }
    });
    
    console.log('\n当前所有管理员用户:');
    console.table(admins);
    
  } catch (error) {
    console.error('设置管理员时出错:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setNoogooAsAdmin();