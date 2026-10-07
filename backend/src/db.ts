import { Pool } from 'pg'

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'vertexlearn',
  user: process.env.DB_USER || 'vertexlearn',
  password: process.env.DB_PASSWORD || 'vertexlearn123',
})

export default pool