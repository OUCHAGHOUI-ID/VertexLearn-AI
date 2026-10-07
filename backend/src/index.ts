import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import nodemailer from 'nodemailer'

import pool from './db'
import {
  authenticateToken,
  AuthRequest,
} from './middleware/authMiddleware'
import { requireRole } from './middleware/roleMiddleware'

import courseRoutes from './routes/courseRoutes'
import learningRoutes from './routes/learningRoutes'

dotenv.config()

// =========================================================
// EMAIL NOTIFICATIONS (OPTIONAL SMTP)
// =========================================================
// Email sending is enabled only when SMTP settings are present
// in backend/.env. Without them, the app continues working.
const emailTransporter =
  process.env.SMTP_HOST &&
  process.env.SMTP_PORT &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })
    : null

const sendEmailNotification = async (
  to: string,
  subject: string,
  text: string
) => {
  if (!emailTransporter) {
    console.log(
      'Email notification skipped: SMTP is not configured.'
    )
    return false
  }

  const from =
    process.env.SMTP_FROM ||
    process.env.SMTP_USER

  await emailTransporter.sendMail({
    from,
    to,
    subject,
    text,
  })

  return true
}


const app = express()
app.disable('x-powered-by')

// =========================================================
// DAY 25 - RATE LIMITING
// =========================================================
// Lightweight in-memory rate limiting for local/demo deployment.
// The limiter is intentionally dependency-free and can be replaced
// with Redis-backed rate limiting for a multi-instance production setup.
type RateLimitEntry = {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

const createRateLimiter = (
  windowMs: number,
  maxRequests: number,
  message: string
) => {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now()
    const key = req.ip || req.socket.remoteAddress || 'unknown'

    const current = rateLimitStore.get(key)

    if (!current || now >= current.resetAt) {
      rateLimitStore.set(key, {
        count: 1,
        resetAt: now + windowMs,
      })

      res.setHeader('X-RateLimit-Limit', maxRequests)
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - 1))
      return next()
    }

    current.count += 1

    res.setHeader('X-RateLimit-Limit', maxRequests)
    res.setHeader(
      'X-RateLimit-Remaining',
      Math.max(0, maxRequests - current.count)
    )
    res.setHeader(
      'X-RateLimit-Reset',
      Math.ceil(current.resetAt / 1000)
    )

    if (current.count > maxRequests) {
      return res.status(429).json({
        message,
        retryAfterSeconds: Math.ceil(
          (current.resetAt - now) / 1000
        ),
      })
    }

    return next()
  }
}

const apiRateLimit = createRateLimiter(
  60 * 1000,
  100,
  'Too many API requests. Please try again shortly.'
)

const authRateLimit = createRateLimiter(
  15 * 60 * 1000,
  10,
  'Too many authentication attempts. Please try again later.'
)

// Prevent expired entries from accumulating indefinitely.
setInterval(() => {
  const now = Date.now()

  for (const [key, entry] of rateLimitStore.entries()) {
    if (now >= entry.resetAt) {
      rateLimitStore.delete(key)
    }
  }
}, 5 * 60 * 1000)


app.use(cors())
app.use(express.json())
app.use('/uploads', express.static('uploads'))

// Protect API endpoints from excessive request volume.
app.use('/api', apiRateLimit)

// Routes
app.use('/api/courses', courseRoutes)
app.use('/api/learning', learningRoutes)

// Test route
app.get('/test', (req, res) => {
  res.json({
    message: 'Backend is working!',
  })
})

// Register
app.post('/api/auth/register', authRateLimit, async (req, res) => {
  try {
    const {
      name,
      email,
      password,
    } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({
        message:
          'Name, email and password are required',
      })
    }

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    )

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        message: 'User already exists',
      })
    }

    const passwordHash = await bcrypt.hash(
      password,
      10
    )

    const result = await pool.query(
      `INSERT INTO users
        (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [
        name,
        email,
        passwordHash,
        'student',
      ]
    )

    return res.status(201).json({
      message: 'Registration successful',
      user: result.rows[0],
    })
  } catch (error) {
    console.error(
      'Register error:',
      error
    )

    return res.status(500).json({
      message: 'Registration failed',
    })
  }
})

// Login
app.post('/api/auth/login', authRateLimit, async (req, res) => {
  try {
    const {
      email,
      password,
    } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message:
          'Email and password are required',
      })
    }

    const result = await pool.query(
      `SELECT
         id,
         name,
         email,
         password_hash,
         role
       FROM users
       WHERE email = $1`,
      [email]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({
        message:
          'Invalid email or password',
      })
    }

    const user = result.rows[0]

    const passwordMatch =
      await bcrypt.compare(
        password,
        user.password_hash
      )

    if (!passwordMatch) {
      return res.status(401).json({
        message:
          'Invalid email or password',
      })
    }

    const secret =
      process.env.JWT_SECRET

    if (!secret) {
      return res.status(500).json({
        message:
          'JWT secret is not configured',
      })
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      secret,
      {
        expiresIn: '1d',
      }
    )

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error(
      'Login error:',
      error
    )

    return res.status(500).json({
      message: 'Login failed',
    })
  }
})

// Profile
app.get(
  '/api/profile',
  authenticateToken,
  async (
    req: AuthRequest,
    res
  ) => {
    try {
      const result = await pool.query(
        `SELECT
           id,
           name,
           email,
           role,
           created_at
         FROM users
         WHERE id = $1`,
        [req.user!.id]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'User not found',
        })
      }

      return res.json({
        user: result.rows[0],
      })
    } catch (error) {
      console.error(
        'Profile error:',
        error
      )

      return res.status(500).json({
        message:
          'Failed to fetch profile',
      })
    }
  }
)

// Student protected route
app.get(
  '/api/student',
  authenticateToken,
  requireRole('student'),
  (
    req: AuthRequest,
    res
  ) => {
    res.json({
      message:
        'Student access granted',
      user: req.user,
    })
  }
)

// Instructor protected route
app.get(
  '/api/instructor',
  authenticateToken,
  requireRole('instructor'),
  (
    req: AuthRequest,
    res
  ) => {
    res.json({
      message:
        'Instructor access granted',
      user: req.user,
    })
  }
)

// Admin protected route
app.get(
  '/api/admin',
  authenticateToken,
  requireRole('admin'),
  (
    req: AuthRequest,
    res
  ) => {
    res.json({
      message:
        'Admin access granted',
      user: req.user,
    })
  }
)

// =========================================================
// DAY 22 - ADMIN PANEL
// =========================================================

// Admin: list users
app.get(
  '/api/admin/users',
  authenticateToken,
  requireRole('admin'),
  async (
    req: AuthRequest,
    res
  ) => {
    try {
      const result = await pool.query(
        `SELECT
           id,
           name,
           email,
           role,
           created_at
         FROM users
         ORDER BY created_at DESC`
      )

      return res.json({
        users: result.rows,
      })
    } catch (error) {
      console.error(
        'Admin users error:',
        error
      )

      return res.status(500).json({
        message:
          'Failed to fetch users',
      })
    }
  }
)

// Admin: change user role
app.patch(
  '/api/admin/users/:id/role',
  authenticateToken,
  requireRole('admin'),
  async (
    req: AuthRequest,
    res
  ) => {
    try {
      const userId = Number(req.params.id)
      const { role } = req.body

      const allowedRoles = [
        'student',
        'instructor',
        'admin',
      ]

      if (
        !Number.isInteger(userId) ||
        !allowedRoles.includes(role)
      ) {
        return res.status(400).json({
          message:
            'Valid user id and role are required',
        })
      }

      const result = await pool.query(
        `UPDATE users
         SET role = $1
         WHERE id = $2
         RETURNING id, name, email, role, created_at`,
        [role, userId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'User not found',
        })
      }

      return res.json({
        message: 'User role updated',
        user: result.rows[0],
      })
    } catch (error) {
      console.error(
        'Admin role update error:',
        error
      )

      return res.status(500).json({
        message:
          'Failed to update user role',
      })
    }
  }
)

// Admin: course approval queue
app.get(
  '/api/admin/courses/pending',
  authenticateToken,
  requireRole('admin'),
  async (
    req: AuthRequest,
    res
  ) => {
    try {
      const result = await pool.query(
        `SELECT
           c.id,
           c.title,
           c.description,
           c.instructor_id,
           u.name AS instructor_name,
           c.approval_status,
           c.created_at,
           c.updated_at
         FROM courses c
         LEFT JOIN users u
           ON u.id = c.instructor_id
         WHERE c.approval_status = 'pending'
         ORDER BY c.created_at DESC`
      )

      return res.json({
        courses: result.rows,
      })
    } catch (error) {
      console.error(
        'Admin pending courses error:',
        error
      )

      return res.status(500).json({
        message:
          'Failed to fetch pending courses',
      })
    }
  }
)

// Admin: approve or reject course
app.patch(
  '/api/admin/courses/:id/status',
  authenticateToken,
  requireRole('admin'),
  async (
    req: AuthRequest,
    res
  ) => {
    try {
      const courseId = Number(req.params.id)
      const { status } = req.body

      const allowedStatuses = [
        'approved',
        'rejected',
        'pending',
      ]

      if (
        !Number.isInteger(courseId) ||
        !allowedStatuses.includes(status)
      ) {
        return res.status(400).json({
          message:
            'Valid course id and status are required',
        })
      }

      const result = await pool.query(
        `UPDATE courses
         SET
           approval_status = $1,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING
           id,
           title,
           description,
           instructor_id,
           approval_status,
           created_at,
           updated_at`,
        [status, courseId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Course not found',
        })
      }

      return res.json({
        message: `Course ${status}`,
        course: result.rows[0],
      })
    } catch (error) {
      console.error(
        'Admin course status error:',
        error
      )

      return res.status(500).json({
        message:
          'Failed to update course status',
      })
    }
  }
)

// =========================================================
// DAY 23 - ADMIN ANALYTICS
// =========================================================

// Admin: platform analytics
app.get(
  '/api/admin/analytics',
  authenticateToken,
  requireRole('admin'),
  async (
    req: AuthRequest,
    res
  ) => {
    try {
      const usersResult = await pool.query(
        `SELECT
           COUNT(*)::int AS total_users,
           COUNT(*) FILTER (
             WHERE role = 'student'
           )::int AS students,
           COUNT(*) FILTER (
             WHERE role = 'instructor'
           )::int AS instructors,
           COUNT(*) FILTER (
             WHERE role = 'admin'
           )::int AS admins
         FROM users`
      )

      const coursesResult = await pool.query(
        `SELECT
           COUNT(*)::int AS total_courses,
           COUNT(*) FILTER (
             WHERE approval_status = 'approved'
           )::int AS approved_courses,
           COUNT(*) FILTER (
             WHERE approval_status = 'pending'
           )::int AS pending_courses,
           COUNT(*) FILTER (
             WHERE approval_status = 'rejected'
           )::int AS rejected_courses
         FROM courses`
      )

      return res.json({
        users: usersResult.rows[0],
        courses: coursesResult.rows[0],
      })
    } catch (error) {
      console.error(
        'Admin analytics error:',
        error
      )

      return res.status(500).json({
        message:
          'Failed to fetch admin analytics',
      })
    }
  }
)

// =========================================================
// DAY 24 - DISCUSSION FORUM
// =========================================================

// Get discussion threads for a course
app.get(
  '/api/discussions/:courseId',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const courseId = Number(req.params.courseId)

      if (!Number.isInteger(courseId)) {
        return res.status(400).json({
          message: 'Invalid course ID',
        })
      }

      const result = await pool.query(
        `SELECT
          t.id,
          t.course_id,
          t.title,
          t.created_at,
          u.name AS created_by_name,
          COUNT(p.id)::int AS post_count
        FROM discussion_threads t
        JOIN users u
          ON u.id = t.created_by
        LEFT JOIN discussion_posts p
          ON p.thread_id = t.id
        WHERE t.course_id = $1
        GROUP BY t.id, u.name
        ORDER BY t.created_at DESC`,
        [courseId]
      )

      return res.json({
        threads: result.rows,
      })
    } catch (error) {
      console.error('Discussion threads error:', error)

      return res.status(500).json({
        message: 'Failed to fetch discussion threads',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Create a discussion thread
app.post(
  '/api/discussions/:courseId',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const courseId = Number(req.params.courseId)
      const { title } = req.body

      if (!Number.isInteger(courseId)) {
        return res.status(400).json({
          message: 'Invalid course ID',
        })
      }

      if (!title || typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({
          message: 'Thread title is required',
        })
      }

      const result = await pool.query(
        `INSERT INTO discussion_threads
          (course_id, created_by, title)
        VALUES
          ($1, $2, $3)
        RETURNING
          id,
          course_id,
          created_by,
          title,
          created_at`,
        [courseId, req.user!.id, title.trim()]
      )

      return res.status(201).json({
        thread: result.rows[0],
      })
    } catch (error) {
      console.error('Create discussion thread error:', error)

      return res.status(500).json({
        message: 'Failed to create discussion thread',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Get posts for a discussion thread
app.get(
  '/api/discussions/thread/:threadId/posts',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const threadId = Number(req.params.threadId)

      if (!Number.isInteger(threadId)) {
        return res.status(400).json({
          message: 'Invalid thread ID',
        })
      }

      const result = await pool.query(
        `SELECT
          p.id,
          p.thread_id,
          p.content,
          p.is_flagged,
          p.created_at,
          u.id AS user_id,
          u.name AS user_name
        FROM discussion_posts p
        LEFT JOIN users u
          ON u.id = p.user_id
        WHERE p.thread_id = $1
        ORDER BY p.created_at ASC`,
        [threadId]
      )

      return res.json({
        posts: result.rows,
      })
    } catch (error) {
      console.error('Discussion posts error:', error)

      return res.status(500).json({
        message: 'Failed to fetch discussion posts',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Create a post/reply
app.post(
  '/api/discussions/thread/:threadId/posts',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const threadId = Number(req.params.threadId)
      const { content } = req.body

      if (!Number.isInteger(threadId)) {
        return res.status(400).json({
          message: 'Invalid thread ID',
        })
      }

      if (!content || typeof content !== 'string' || content.trim() === '') {
        return res.status(400).json({
          message: 'Post content is required',
        })
      }

      const result = await pool.query(
        `INSERT INTO discussion_posts
          (thread_id, user_id, content)
        VALUES
          ($1, $2, $3)
        RETURNING
          id,
          thread_id,
          user_id,
          content,
          is_flagged,
          created_at`,
        [threadId, req.user!.id, content.trim()]
      )

      return res.status(201).json({
        post: result.rows[0],
      })
    } catch (error) {
      console.error('Create discussion post error:', error)

      return res.status(500).json({
        message: 'Failed to create discussion post',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Flag a discussion post
app.post(
  '/api/discussions/posts/:postId/flag',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.postId)

      if (!Number.isInteger(postId)) {
        return res.status(400).json({
          message: 'Invalid post ID',
        })
      }

      const result = await pool.query(
        `UPDATE discussion_posts
         SET is_flagged = TRUE
         WHERE id = $1
         RETURNING id, thread_id, user_id, content, is_flagged, created_at`,
        [postId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Discussion post not found',
        })
      }

      return res.json({
        message: 'Post flagged successfully',
        post: result.rows[0],
      })
    } catch (error) {
      console.error('Flag discussion post error:', error)

      return res.status(500).json({
        message: 'Failed to flag discussion post',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Admin: list flagged discussion posts
app.get(
  '/api/admin/discussions/flagged',
  authenticateToken,
  requireRole('admin'),
  async (req: AuthRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT
          p.id,
          p.thread_id,
          p.user_id,
          p.content,
          p.is_flagged,
          p.created_at,
          u.name AS user_name,
          t.title AS thread_title
         FROM discussion_posts p
         LEFT JOIN users u ON u.id = p.user_id
         LEFT JOIN discussion_threads t ON t.id = p.thread_id
         WHERE p.is_flagged = TRUE
         ORDER BY p.created_at DESC`
      )

      return res.json({
        posts: result.rows,
      })
    } catch (error) {
      console.error('Flagged discussion posts error:', error)

      return res.status(500).json({
        message: 'Failed to fetch flagged discussion posts',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Admin: clear a discussion post flag
app.patch(
  '/api/admin/discussions/posts/:postId/flag',
  authenticateToken,
  requireRole('admin'),
  async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.postId)

      if (!Number.isInteger(postId)) {
        return res.status(400).json({
          message: 'Invalid post ID',
        })
      }

      const result = await pool.query(
        `UPDATE discussion_posts
         SET is_flagged = FALSE
         WHERE id = $1
         RETURNING id, thread_id, user_id, content, is_flagged, created_at`,
        [postId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Discussion post not found',
        })
      }

      return res.json({
        message: 'Post flag cleared',
        post: result.rows[0],
      })
    } catch (error) {
      console.error('Clear discussion post flag error:', error)

      return res.status(500).json({
        message: 'Failed to clear discussion post flag',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// =========================================================
// DAY 24 - ANNOUNCEMENTS
// =========================================================

// Get announcements for a course
// =========================================================
// DAY 24 - ANNOUNCEMENTS
// =========================================================

// =========================================================
// DAY 24 - ANNOUNCEMENTS
// =========================================================

app.get(
  '/api/announcements/:courseId',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const courseId = Number(req.params.courseId)

      if (!Number.isInteger(courseId)) {
        return res.status(400).json({
          message: 'Invalid course ID',
        })
      }

      const result = await pool.query(
        `SELECT
          a.id,
          a.course_id,
          a.content,
          a.created_at,
          u.name AS posted_by_name
        FROM announcements a
        LEFT JOIN users u
          ON u.id = a.posted_by
        WHERE a.course_id = $1
        ORDER BY a.created_at DESC`,
        [courseId]
      )

      return res.json({
        announcements: result.rows,
      })
    } catch (error) {
      console.error('Announcements error:', error)

      return res.status(500).json({
        message: 'Failed to fetch announcements',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

app.post(
  '/api/announcements/:courseId',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const courseId = Number(req.params.courseId)
      const { content } = req.body

      if (!Number.isInteger(courseId)) {
        return res.status(400).json({
          message: 'Invalid course ID',
        })
      }

      if (
        !content ||
        typeof content !== 'string' ||
        content.trim() === ''
      ) {
        return res.status(400).json({
          message: 'Announcement content is required',
        })
      }

      const result = await pool.query(
        `INSERT INTO announcements
          (course_id, posted_by, content)
        VALUES
          ($1, $2, $3)
        RETURNING
          id,
          course_id,
          posted_by,
          content,
          created_at`,
        [courseId, req.user!.id, content.trim()]
      )

      return res.status(201).json({
        announcement: result.rows[0],
      })
    } catch (error) {
      console.error('Create announcement error:', error)

      return res.status(500).json({
        message: 'Failed to create announcement',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)


// =========================================================
// DAY 24 - NOTIFICATIONS
// =========================================================

// Get current user's notifications
app.get(
  '/api/notifications',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT
          id,
          title,
          body,
          is_read,
          created_at
        FROM notifications
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 50`,
        [req.user!.id]
      )

      return res.json({
        notifications: result.rows,
      })
    } catch (error) {
      console.error('Notifications error:', error)

      return res.status(500).json({
        message: 'Failed to fetch notifications',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Get unread notification count
app.get(
  '/api/notifications/unread-count',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT COUNT(*)::int AS count
         FROM notifications
         WHERE user_id = $1
           AND is_read = FALSE`,
        [req.user!.id]
      )

      return res.json({
        count: result.rows[0].count,
      })
    } catch (error) {
      console.error('Unread notifications error:', error)

      return res.status(500).json({
        message: 'Failed to fetch unread notification count',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Mark one notification as read
app.patch(
  '/api/notifications/:id/read',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const notificationId = Number(req.params.id)

      if (!Number.isInteger(notificationId)) {
        return res.status(400).json({
          message: 'Invalid notification ID',
        })
      }

      const result = await pool.query(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE id = $1
           AND user_id = $2
         RETURNING id, title, body, is_read, created_at`,
        [notificationId, req.user!.id]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Notification not found',
        })
      }

      return res.json({
        notification: result.rows[0],
      })
    } catch (error) {
      console.error('Mark notification read error:', error)

      return res.status(500).json({
        message: 'Failed to mark notification as read',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Mark all current user's notifications as read
app.patch(
  '/api/notifications/read-all',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      await pool.query(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE user_id = $1
           AND is_read = FALSE`,
        [req.user!.id]
      )

      return res.json({
        message: 'All notifications marked as read',
      })
    } catch (error) {
      console.error('Mark all notifications read error:', error)

      return res.status(500).json({
        message: 'Failed to mark all notifications as read',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)


// Test email notification for the currently logged-in user
app.post(
  '/api/notifications/test-email',
  authenticateToken,
  async (req: AuthRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT email, name
         FROM users
         WHERE id = $1`,
        [req.user!.id]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'User not found',
        })
      }

      const user = result.rows[0]

      const sent = await sendEmailNotification(
        user.email,
        'VertexLearn AI - Test Email Notification',
        `Hi ${user.name},\n\nThis is a test email notification from VertexLearn AI.\n\nYour Day 24 email notification setup is connected successfully.`
      )

      if (!sent) {
        return res.status(503).json({
          message:
            'Email service is not configured yet. Add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and optionally SMTP_FROM to backend/.env.',
        })
      }

      return res.json({
        message: 'Test email sent successfully',
        email: user.email,
      })
    } catch (error) {
      console.error('Test email error:', error)

      return res.status(500).json({
        message: 'Failed to send test email',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
)

// Root route + database test
app.get('/', async (req, res) => {
  try {
    const result =
      await pool.query('SELECT NOW()')

    res.json({
      message:
        'VertexLearn AI backend is running',
      database: 'connected',
      time: result.rows[0].now,
    })
  } catch (error) {
    console.error(
      'Database error:',
      error
    )

    res.status(500).json({
      message:
        'Database connection failed',
    })
  }
})

// Start server
const PORT = 5000

app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT}`
  )
})