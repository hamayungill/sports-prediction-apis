/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const TEAMS = [
  { name: 'Northbridge FC', shortName: 'NBF' },
  { name: 'Riverside United', shortName: 'RIV' },
  { name: 'Eastgate Rovers', shortName: 'EGR' },
  { name: 'Harbor City', shortName: 'HBC' },
]

const DAY = 24 * 60 * 60 * 1000

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD
  if (!adminPassword) throw new Error('Set SEED_ADMIN_PASSWORD to seed the admin user')

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      username: 'admin',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  })

  const teams = await Promise.all(
    TEAMS.map((team) => prisma.team.upsert({ where: { name: team.name }, update: {}, create: team })),
  )

  // A round-robin of fixtures starting tomorrow.
  const fixtures = teams.flatMap((home, i) =>
    teams.slice(i + 1).map((away, j) => ({
      competition: 'Demo League',
      kickoffAt: new Date(Date.now() + (i + j + 1) * DAY),
      homeTeamId: home.id,
      awayTeamId: away.id,
    })),
  )
  if ((await prisma.match.count()) === 0) await prisma.match.createMany({ data: fixtures })

  console.log(`Seeded ${teams.length} teams and ${fixtures.length} fixtures`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
