import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Create default Organization
  const org = await prisma.organization.upsert({
    where: { slug: 'pnspm' },
    update: {},
    create: {
      name: 'Paróquia Nossa Senhora da Piedade Massaranduba',
      slug: 'pnspm',
      domain: 'dizimopnspm.com'
    }
  })

  console.log('Organization ensured:', org)

  // Update existing users to belong to this org if they don't have one
  const updatedUsers = await prisma.user.updateMany({
    where: { organizationId: null },
    data: { organizationId: org.id }
  })

  console.log(`Updated ${updatedUsers.count} users to organization ${org.name}`)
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
