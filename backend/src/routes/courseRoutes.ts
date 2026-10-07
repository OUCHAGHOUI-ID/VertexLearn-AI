import { Router } from 'express'
import pool from '../db'
import { authenticateToken, AuthRequest } from '../middleware/authMiddleware'
import { requireRole } from '../middleware/roleMiddleware'
import {
  getCache,
  setCache,
  deleteCache,
} from '../utils/cache'

const router = Router()

const ALL_COURSES_CACHE_KEY = 'courses:all'
const COURSE_CACHE_KEY = (id: string) => `course:${id}`
const CACHE_TTL = 60 * 1000

// Create a course — instructor only
router.post(
  '/',
  authenticateToken,
  requireRole('instructor'),
  async (req: AuthRequest, res) => {
    try {
      const { title, description } = req.body

      if (!title) {
        return res.status(400).json({
          message: 'Course title is required',
        })
      }

      const result = await pool.query(
        `INSERT INTO courses (title, description, instructor_id)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [title, description || null, req.user?.id]
      )

      // Invalidate course list cache after creating a course
      deleteCache(ALL_COURSES_CACHE_KEY)

      return res.status(201).json({
        message: 'Course created successfully',
        course: result.rows[0],
      })
    } catch (error) {
      console.error('Create course error:', error)

      return res.status(500).json({
        message: 'Internal server error',
      })
    }
  }
)

// Get all courses
router.get('/', async (_req, res) => {
  try {
    const cachedCourses = getCache<{
      courses: unknown[]
    }>(ALL_COURSES_CACHE_KEY)

    if (cachedCourses) {
      res.setHeader('X-Cache', 'HIT')
      return res.json(cachedCourses)
    }

    const result = await pool.query(
      `SELECT
        courses.id,
        courses.title,
        courses.description,
        courses.instructor_id,
        users.name AS instructor_name,
        courses.created_at,
        courses.updated_at
       FROM courses
       JOIN users ON courses.instructor_id = users.id
       ORDER BY courses.created_at DESC`
    )

    const response = {
      courses: result.rows,
    }

    setCache(
      ALL_COURSES_CACHE_KEY,
      response,
      CACHE_TTL
    )

    res.setHeader('X-Cache', 'MISS')

    return res.json(response)
  } catch (error) {
    console.error('Get courses error:', error)

    return res.status(500).json({
      message: 'Internal server error',
    })
  }
})

// Get a single course
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const cacheKey = COURSE_CACHE_KEY(id)

    const cachedCourse = getCache<{
      course: unknown
    }>(cacheKey)

    if (cachedCourse) {
      res.setHeader('X-Cache', 'HIT')
      return res.json(cachedCourse)
    }

    const result = await pool.query(
      `SELECT
        courses.id,
        courses.title,
        courses.description,
        courses.instructor_id,
        users.name AS instructor_name,
        courses.created_at,
        courses.updated_at
       FROM courses
       JOIN users ON courses.instructor_id = users.id
       WHERE courses.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Course not found',
      })
    }

    const response = {
      course: result.rows[0],
    }

    setCache(
      cacheKey,
      response,
      CACHE_TTL
    )

    res.setHeader('X-Cache', 'MISS')

    return res.json(response)
  } catch (error) {
    console.error('Get course error:', error)

    return res.status(500).json({
      message: 'Internal server error',
    })
  }
})

// Update a course — instructor only
router.put(
  '/:id',
  authenticateToken,
  requireRole('instructor'),
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params
      const { title, description } = req.body

      if (!title) {
        return res.status(400).json({
          message: 'Course title is required',
        })
      }

      const result = await pool.query(
        `UPDATE courses
         SET title = $1,
             description = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
           AND instructor_id = $4
         RETURNING *`,
        [title, description || null, id, req.user?.id]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Course not found or you are not the instructor',
        })
      }

      // Invalidate both list and individual course caches
      deleteCache(ALL_COURSES_CACHE_KEY)
      deleteCache(COURSE_CACHE_KEY(id))

      return res.json({
        message: 'Course updated successfully',
        course: result.rows[0],
      })
    } catch (error) {
      console.error('Update course error:', error)

      return res.status(500).json({
        message: 'Internal server error',
      })
    }
  }
)

// Delete a course — instructor only
router.delete(
  '/:id',
  authenticateToken,
  requireRole('instructor'),
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params

      const result = await pool.query(
        `DELETE FROM courses
         WHERE id = $1
           AND instructor_id = $2
         RETURNING id`,
        [id, req.user?.id]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Course not found or you are not the instructor',
        })
      }

      // Invalidate both list and individual course caches
      deleteCache(ALL_COURSES_CACHE_KEY)
      deleteCache(COURSE_CACHE_KEY(id))

      return res.json({
        message: 'Course deleted successfully',
      })
    } catch (error) {
      console.error('Delete course error:', error)

      return res.status(500).json({
        message: 'Internal server error',
      })
    }
  }
)

// Enroll in a course — student only
router.post(
  '/:id/enroll',
  authenticateToken,
  requireRole('student'),
  async (req: AuthRequest, res) => {
    try {
      const courseId = Number(req.params.id)
      const studentId = req.user?.id

      const course = await pool.query(
        'SELECT id FROM courses WHERE id = $1',
        [courseId]
      )

      if (course.rows.length === 0) {
        return res.status(404).json({
          message: 'Course not found',
        })
      }

      const existingEnrollment = await pool.query(
        `SELECT id
         FROM enrollments
         WHERE student_id = $1
           AND course_id = $2`,
        [studentId, courseId]
      )

      if (existingEnrollment.rows.length > 0) {
        return res.status(409).json({
          message: 'Already enrolled in this course',
        })
      }

      const result = await pool.query(
        `INSERT INTO enrollments (student_id, course_id)
         VALUES ($1, $2)
         RETURNING *`,
        [studentId, courseId]
      )

      return res.status(201).json({
        message: 'Enrollment successful',
        enrollment: result.rows[0],
      })
    } catch (error) {
      console.error('Enrollment error:', error)

      return res.status(500).json({
        message: 'Internal server error',
      })
    }
  }
)

// Get student's enrolled courses
router.get(
  '/student/my-courses',
  authenticateToken,
  requireRole('student'),
  async (req: AuthRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT
          courses.id,
          courses.title,
          courses.description,
          users.name AS instructor_name,
          enrollments.enrolled_at
         FROM enrollments
         JOIN courses ON enrollments.course_id = courses.id
         JOIN users ON courses.instructor_id = users.id
         WHERE enrollments.student_id = $1
         ORDER BY enrollments.enrolled_at DESC`,
        [req.user?.id]
      )

      return res.json({
        courses: result.rows,
      })
    } catch (error) {
      console.error('Get enrolled courses error:', error)

      return res.status(500).json({
        message: 'Internal server error',
      })
    }
  }
)

export default router