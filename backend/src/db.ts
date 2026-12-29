import dotenv from 'dotenv'
import { Pool } from 'pg'

dotenv.config()

if (!process.env.DB_PASSWORD) {
  throw new Error('DB_PASSWORD is not configured')
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'vertexlearn',
  user: process.env.DB_USER || 'vertexlearn_user',
  password: process.env.DB_PASSWORD,
})

export default pool