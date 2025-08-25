import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // 创建示例用户
  const hashedPassword1 = await bcrypt.hash('password123', 10)
  const user1 = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      email: 'alice@example.com',
      name: 'Alice',
      password: hashedPassword1,
      posts: {
        create: [
          {
            title: 'Hello World',
            content: 'This is my first post!',
            published: true
          },
          {
            title: 'My Second Post',
            content: 'This is my second post.',
            published: false
          }
        ]
      }
    }
  })

  const hashedPassword2 = await bcrypt.hash('password456', 10)
  const user2 = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      name: 'Bob',
      password: hashedPassword2,
      posts: {
        create: [
          {
            title: 'Getting Started with Prisma',
            content: 'Prisma is an amazing ORM for Node.js!',
            published: true
          }
        ]
      }
    }
  })

  console.log('Seed data created:')
  console.log({ user1, user2 })
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })