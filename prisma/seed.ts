import 'dotenv/config'
import {
  ensureSchema,
  upsertUser,
  findDocumentByTitleAndOwner,
  createDocument,
  getAllUsers,
  pool
} from '../src/lib/db'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Configure it in .env.')
  process.exit(1)
}

async function main() {
  // Idempotent: works on a fresh DB AND on one that already has the schema.
  await ensureSchema()

  const seedSet = [
    { name: 'Alice Chen', email: 'alice@ajaia.test' },
    { name: 'Bob Patel', email: 'bob@ajaia.test' },
    { name: 'Charlie Rodriguez', email: 'charlie@ajaia.test' }
  ]
  for (const u of seedSet) {
    await upsertUser(u)
  }

  const all = await getAllUsers()
  const alice = all.find((u) => u.email === 'alice@ajaia.test')
  if (alice) {
    const existing = await findDocumentByTitleAndOwner(alice.id, 'Welcome to Ajaia Docs')
    if (!existing) {
      await createDocument({
        ownerId: alice.id,
        title: 'Welcome to Ajaia Docs',
        content:
          '<h1>Welcome to Ajaia Docs</h1><p>This is a lightweight collaborative document editor built for the Ajaia AI Implementation Manager assessment.</p><p>Try the <strong>toolbar</strong> for <em>bold</em>, <u>underline</u>, headings, and lists. Click <strong>Share</strong> to grant another seeded user access.</p><ul><li>Create a new document</li><li>Upload a .txt or .md file</li><li>Switch users in the top-right header</li></ul>'
      })
    }
  }

  console.log('Seeded users:', all.map((u) => `${u.name} <${u.email}>`).join(', '))
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => pool.end())
