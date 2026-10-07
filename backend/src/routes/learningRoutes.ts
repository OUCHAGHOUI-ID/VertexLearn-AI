import { Router, Request, Response } from 'express'
import pool from '../db'
import { authenticateToken } from '../middleware/authMiddleware'
import { requireRole } from '../middleware/roleMiddleware'
import multer from 'multer'
import path from 'path'

const router = Router()

// =====================================================
// VIDEO UPLOAD CONFIGURATION
// =====================================================

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(process.cwd(), 'uploads'))
  },
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')
    cb(null, `${Date.now()}-${safeName}`)
  },
})

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      cb(null, true)
    } else {
      cb(new Error('Only video files are allowed'))
    }
  },
})

// =====================================================
// GET COURSE LEARNING CONTENT
// =====================================================

router.get(
  '/courses/:courseId/learning',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)

      const courseResult = await pool.query(
        `
        SELECT id, title, description
        FROM courses
        WHERE id = $1
        `,
        [courseId]
      )

      if (courseResult.rows.length === 0) {
        return res.status(404).json({
          message: 'Course not found',
        })
      }

      const modulesResult = await pool.query(
        `
        SELECT id, title, description, position
        FROM modules
        WHERE course_id = $1
        ORDER BY position, id
        `,
        [courseId]
      )

      const modules = []

      for (const module of modulesResult.rows) {
        const lecturesResult = await pool.query(
          `
          SELECT
            id,
            title,
            description,
            video_url,
            video_file_url,
            duration_seconds,
            position
          FROM lectures
          WHERE module_id = $1
          ORDER BY position, id
          `,
          [module.id]
        )

        modules.push({
          ...module,
          lectures: lecturesResult.rows,
        })
      }

      return res.json({
        course: courseResult.rows[0],
        modules,
      })
    } catch (error) {
      console.error('Learning content error:', error)

      return res.status(500).json({
        message: 'Failed to load learning content',
      })
    }
  }
)

// =====================================================
// CREATE MODULE
// =====================================================

router.post(
  '/courses/:courseId/modules',
  authenticateToken,
  requireRole('instructor'),
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)
      const { title, description, position } = req.body

      if (!title) {
        return res.status(400).json({
          message: 'Module title is required',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO modules
          (course_id, title, description, position)
        VALUES
          ($1, $2, $3, $4)
        RETURNING *
        `,
        [
          courseId,
          title,
          description || null,
          position || 1,
        ]
      )

      return res.status(201).json(result.rows[0])
    } catch (error) {
      console.error('Create module error:', error)

      return res.status(500).json({
        message: 'Failed to create module',
      })
    }
  }
)

// =====================================================
// CREATE LECTURE
// =====================================================

router.post(
  '/modules/:moduleId/lectures',
  authenticateToken,
  requireRole('instructor'),
  async (req: Request, res: Response) => {
    try {
      const moduleId = Number(req.params.moduleId)

      const {
        title,
        description,
        video_url,
        duration_seconds,
        position,
      } = req.body

      if (!title) {
        return res.status(400).json({
          message: 'Lecture title is required',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO lectures
          (
            module_id,
            title,
            description,
            video_url,
            video_file_url,
            duration_seconds,
            position
          )
        VALUES
          ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
        `,
        [
          moduleId,
          title,
          description || null,
          video_url || null,
          null,
          duration_seconds || 0,
          position || 1,
        ]
      )

      return res.status(201).json(result.rows[0])
    } catch (error) {
      console.error('Create lecture error:', error)

      return res.status(500).json({
        message: 'Failed to create lecture',
      })
    }
  }
)

// =====================================================
// UPDATE LECTURE PROGRESS
// =====================================================

router.post(
  '/lectures/:lectureId/progress',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const lectureId = Number(req.params.lectureId)
      const studentId = (req as any).user.id

      const {
        watched_seconds,
        completed,
      } = req.body

      // Check whether lecture belongs to an enrolled course
      const enrollmentResult = await pool.query(
        `
        SELECT e.id
        FROM enrollments e
        JOIN modules m
          ON m.course_id = e.course_id
        JOIN lectures l
          ON l.module_id = m.id
        WHERE e.student_id = $1
          AND l.id = $2
        `,
        [studentId, lectureId]
      )

      if (enrollmentResult.rows.length === 0) {
        return res.status(403).json({
          message: 'You are not enrolled in this course',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO progress
          (
            student_id,
            lecture_id,
            watched_seconds,
            completed,
            updated_at
          )
        VALUES
          ($1, $2, $3, $4, CURRENT_TIMESTAMP)

        ON CONFLICT (student_id, lecture_id)
        DO UPDATE SET
          watched_seconds = EXCLUDED.watched_seconds,
          completed = EXCLUDED.completed,
          updated_at = CURRENT_TIMESTAMP

        RETURNING *
        `,
        [
          studentId,
          lectureId,
          watched_seconds || 0,
          completed || false,
        ]
      )

      return res.json({
        message: 'Progress updated',
        progress: result.rows[0],
      })
    } catch (error) {
      console.error('Progress update error:', error)

      return res.status(500).json({
        message: 'Failed to update progress',
      })
    }
  }
)

// =====================================================
// GET COURSE PROGRESS
// =====================================================

router.get(
  '/courses/:courseId/progress',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `
        SELECT
          l.id AS lecture_id,
          l.title,
          l.duration_seconds,
          COALESCE(p.watched_seconds, 0) AS watched_seconds,
          COALESCE(p.completed, false) AS completed,
          p.updated_at
        FROM lectures l
        JOIN modules m
          ON m.id = l.module_id
        LEFT JOIN progress p
          ON p.lecture_id = l.id
          AND p.student_id = $1
        WHERE m.course_id = $2
        ORDER BY m.position, l.position
        `,
        [studentId, courseId]
      )

      return res.json({
        progress: result.rows,
      })
    } catch (error) {
      console.error('Get progress error:', error)

      return res.status(500).json({
        message: 'Failed to load progress',
      })
    }
  }
)

// =====================================================
// CREATE NOTE
// =====================================================

router.post(
  '/lectures/:lectureId/notes',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const lectureId = Number(req.params.lectureId)
      const studentId = (req as any).user.id

      const {
        timestamp_seconds,
        content,
      } = req.body

      if (!content || !content.trim()) {
        return res.status(400).json({
          message: 'Note content is required',
        })
      }

      // Check enrollment
      const enrollmentResult = await pool.query(
        `
        SELECT e.id
        FROM enrollments e
        JOIN modules m
          ON m.course_id = e.course_id
        JOIN lectures l
          ON l.module_id = m.id
        WHERE e.student_id = $1
          AND l.id = $2
        `,
        [studentId, lectureId]
      )

      if (enrollmentResult.rows.length === 0) {
        return res.status(403).json({
          message: 'You are not enrolled in this course',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO notes
          (
            student_id,
            lecture_id,
            timestamp_seconds,
            content
          )
        VALUES
          ($1, $2, $3, $4)
        RETURNING *
        `,
        [
          studentId,
          lectureId,
          timestamp_seconds || 0,
          content.trim(),
        ]
      )

      return res.status(201).json({
        message: 'Note created',
        note: result.rows[0],
      })
    } catch (error) {
      console.error('Create note error:', error)

      return res.status(500).json({
        message: 'Failed to create note',
      })
    }
  }
)

// =====================================================
// GET LECTURE NOTES
// =====================================================

router.get(
  '/lectures/:lectureId/notes',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const lectureId = Number(req.params.lectureId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `
        SELECT
          id,
          lecture_id,
          timestamp_seconds,
          content,
          created_at
        FROM notes
        WHERE student_id = $1
          AND lecture_id = $2
        ORDER BY timestamp_seconds, created_at
        `,
        [studentId, lectureId]
      )

      return res.json({
        notes: result.rows,
      })
    } catch (error) {
      console.error('Get notes error:', error)

      return res.status(500).json({
        message: 'Failed to load notes',
      })
    }
  }
)

// =====================================================
// DELETE NOTE
// =====================================================

router.delete(
  '/notes/:noteId',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const noteId = Number(req.params.noteId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `
        DELETE FROM notes
        WHERE id = $1
          AND student_id = $2
        RETURNING *
        `,
        [noteId, studentId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Note not found',
        })
      }

      return res.json({
        message: 'Note deleted',
      })
    } catch (error) {
      console.error('Delete note error:', error)

      return res.status(500).json({
        message: 'Failed to delete note',
      })
    }
  }
)

// =====================================================
// CREATE BOOKMARK
// =====================================================

router.post(
  '/lectures/:lectureId/bookmarks',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const lectureId = Number(req.params.lectureId)
      const studentId = (req as any).user.id

      const {
        timestamp_seconds,
      } = req.body

      // Check enrollment
      const enrollmentResult = await pool.query(
        `
        SELECT e.id
        FROM enrollments e
        JOIN modules m
          ON m.course_id = e.course_id
        JOIN lectures l
          ON l.module_id = m.id
        WHERE e.student_id = $1
          AND l.id = $2
        `,
        [studentId, lectureId]
      )

      if (enrollmentResult.rows.length === 0) {
        return res.status(403).json({
          message: 'You are not enrolled in this course',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO bookmarks
          (
            student_id,
            lecture_id,
            timestamp_seconds
          )
        VALUES
          ($1, $2, $3)
        RETURNING *
        `,
        [
          studentId,
          lectureId,
          timestamp_seconds || 0,
        ]
      )

      return res.status(201).json({
        message: 'Bookmark created',
        bookmark: result.rows[0],
      })
    } catch (error) {
      console.error('Create bookmark error:', error)

      return res.status(500).json({
        message: 'Failed to create bookmark',
      })
    }
  }
)

// =====================================================
// GET LECTURE BOOKMARKS
// =====================================================

router.get(
  '/lectures/:lectureId/bookmarks',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const lectureId = Number(req.params.lectureId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `
        SELECT
          id,
          lecture_id,
          timestamp_seconds,
          created_at
        FROM bookmarks
        WHERE student_id = $1
          AND lecture_id = $2
        ORDER BY timestamp_seconds, created_at
        `,
        [studentId, lectureId]
      )

      return res.json({
        bookmarks: result.rows,
      })
    } catch (error) {
      console.error('Get bookmarks error:', error)

      return res.status(500).json({
        message: 'Failed to load bookmarks',
      })
    }
  }
)

// =====================================================
// DELETE BOOKMARK
// =====================================================

router.delete(
  '/bookmarks/:bookmarkId',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const bookmarkId = Number(req.params.bookmarkId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `
        DELETE FROM bookmarks
        WHERE id = $1
          AND student_id = $2
        RETURNING *
        `,
        [bookmarkId, studentId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Bookmark not found',
        })
      }

      return res.json({
        message: 'Bookmark deleted',
      })
    } catch (error) {
      console.error('Delete bookmark error:', error)

      return res.status(500).json({
        message: 'Failed to delete bookmark',
      })
    }
  }
)

// =====================================================
// PROGRESS ROUTE TEST
// =====================================================

router.get(
  '/progress-test',
  (req: Request, res: Response) => {
    res.json({
      message: 'Progress routes are loaded!',
    })
  }
)


// =====================================================
// UPLOAD LECTURE VIDEO
// =====================================================

router.post(
  '/lectures/:lectureId/video',
  authenticateToken,
  requireRole('instructor'),
  upload.single('video'),
  async (req: Request, res: Response) => {
    try {
      const lectureId = Number(req.params.lectureId)

      if (!req.file) {
        return res.status(400).json({
          message: 'Video file is required',
        })
      }

      const videoFileUrl = `/uploads/${req.file.filename}`

      const result = await pool.query(
        `
        UPDATE lectures
        SET video_file_url = $1
        WHERE id = $2
        RETURNING *
        `,
        [videoFileUrl, lectureId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Lecture not found',
        })
      }

      return res.status(201).json({
        message: 'Video uploaded successfully',
        lecture: result.rows[0],
        video_file_url: videoFileUrl,
      })
    } catch (error) {
      console.error('Video upload error:', error)

      return res.status(500).json({
        message: 'Failed to upload video',
      })
    }
  }
)

// =====================================================
// ASSIGNMENTS
// =====================================================

// GET ASSIGNMENTS FOR A COURSE
router.get(
  '/courses/:courseId/assignments',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)

      const result = await pool.query(
        `
        SELECT
          id,
          course_id,
          module_id,
          title,
          description,
          due_date,
          max_score,
          created_at
        FROM assignments
        WHERE course_id = $1
        ORDER BY created_at, id
        `,
        [courseId]
      )

      return res.json({
        assignments: result.rows,
      })
    } catch (error) {
      console.error('Get assignments error:', error)

      return res.status(500).json({
        message: 'Failed to load assignments',
      })
    }
  }
)

// CREATE ASSIGNMENT
router.post(
  '/courses/:courseId/assignments',
  authenticateToken,
  requireRole('instructor'),
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)

      const {
        module_id,
        title,
        description,
        due_date,
        max_score,
      } = req.body

      if (!title || !title.trim()) {
        return res.status(400).json({
          message: 'Assignment title is required',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO assignments
          (
            course_id,
            module_id,
            title,
            description,
            due_date,
            max_score
          )
        VALUES
          ($1, $2, $3, $4, $5, $6)
        RETURNING *
        `,
        [
          courseId,
          module_id || null,
          title.trim(),
          description || null,
          due_date || null,
          max_score || 100,
        ]
      )

      return res.status(201).json({
        message: 'Assignment created',
        assignment: result.rows[0],
      })
    } catch (error) {
      console.error('Create assignment error:', error)

      return res.status(500).json({
        message: 'Failed to create assignment',
      })
    }
  }
)

// SUBMIT ASSIGNMENT (STUDENT)
router.post(
  '/assignments/:assignmentId/submit',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const assignmentId = Number(req.params.assignmentId)
      const studentId = (req as any).user.id
      const { submission_url, submission_text } = req.body

      if (!submission_url && !submission_text) {
        return res.status(400).json({
          message: 'Submission URL or submission text is required',
        })
      }

      const assignmentResult = await pool.query(
        `
        SELECT id, course_id
        FROM assignments
        WHERE id = $1
        `,
        [assignmentId]
      )

      if (assignmentResult.rows.length === 0) {
        return res.status(404).json({
          message: 'Assignment not found',
        })
      }

      const courseId = assignmentResult.rows[0].course_id

      const enrollmentResult = await pool.query(
        `
        SELECT id
        FROM enrollments
        WHERE student_id = $1
          AND course_id = $2
        `,
        [studentId, courseId]
      )

      if (enrollmentResult.rows.length === 0) {
        return res.status(403).json({
          message: 'You must be enrolled in this course',
        })
      }

      const result = await pool.query(
        `
        INSERT INTO assignment_submissions
          (assignment_id, student_id, submission_url, submission_text)
        VALUES
          ($1, $2, $3, $4)
        RETURNING *
        `,
        [
          assignmentId,
          studentId,
          submission_url || null,
          submission_text || null,
        ]
      )

      return res.status(201).json({
        message: 'Assignment submitted successfully',
        submission: result.rows[0],
      })
    } catch (error) {
      console.error('Submit assignment error:', error)

      return res.status(500).json({
        message: 'Failed to submit assignment',
      })
    }
  }
)

// =====================================================
// GET MY ASSIGNMENT SUBMISSION (STUDENT)
// =====================================================

router.get(
  '/assignments/:assignmentId/my-submission',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const assignmentId = Number(req.params.assignmentId)
      const studentId = (req as any).user.id

      if (Number.isNaN(assignmentId)) {
        return res.status(400).json({ message: 'Invalid assignment ID' })
      }

      const result = await pool.query(
        `
        SELECT
          id,
          assignment_id,
          student_id,
          submission_url,
          submission_text,
          submitted_at,
          score,
          feedback,
          graded_at,
          graded_by
        FROM assignment_submissions
        WHERE assignment_id = $1
          AND student_id = $2
        ORDER BY submitted_at DESC
        LIMIT 1
        `,
        [assignmentId, studentId]
      )

      return res.status(200).json({
        submission: result.rows[0] || null,
      })
    } catch (error) {
      console.error('Get my assignment submission error:', error)
      return res.status(500).json({
        message: 'Failed to load your assignment submission',
      })
    }
  }
)

// =====================================================
// GRADE ASSIGNMENT SUBMISSION (INSTRUCTOR)
// =====================================================

router.get(
  '/assignments/:assignmentId/submissions',
  authenticateToken,
  requireRole('instructor'),
  async (req: Request, res: Response) => {
    try {
      const assignmentId = Number(req.params.assignmentId)
      const instructorId = (req as any).user.id

      const result = await pool.query(
        `
        SELECT s.*
        FROM assignment_submissions s
        JOIN assignments a
          ON a.id = s.assignment_id
        JOIN courses c
          ON c.id = a.course_id
        WHERE s.assignment_id = $1
          AND c.instructor_id = $2
        ORDER BY s.submitted_at DESC
        `,
        [assignmentId, instructorId]
      )

      return res.status(200).json({
        submissions: result.rows,
      })
    } catch (error) {
      console.error('Get assignment submissions error:', error)

      return res.status(500).json({
        message: 'Failed to load assignment submissions',
      })
    }
  }
)

router.put(
  '/submissions/:submissionId/grade',
  authenticateToken,
  requireRole('instructor'),
  async (req: Request, res: Response) => {
    try {
      const submissionId = Number(req.params.submissionId)
      const instructorId = (req as any).user.id
      const { score, feedback } = req.body

      if (score === undefined || score === null) {
        return res.status(400).json({
          message: 'Score is required',
        })
      }

      const submissionResult = await pool.query(
        `
        SELECT
          s.id,
          s.assignment_id,
          a.course_id,
          a.max_score
        FROM assignment_submissions s
        JOIN assignments a
          ON a.id = s.assignment_id
        WHERE s.id = $1
        `,
        [submissionId]
      )

      if (submissionResult.rows.length === 0) {
        return res.status(404).json({
          message: 'Submission not found',
        })
      }

      const submission = submissionResult.rows[0]
      const numericScore = Number(score)

      if (
        Number.isNaN(numericScore) ||
        numericScore < 0 ||
        numericScore > Number(submission.max_score)
      ) {
        return res.status(400).json({
          message: `Score must be between 0 and ${submission.max_score}`,
        })
      }

      const courseResult = await pool.query(
        `
        SELECT id
        FROM courses
        WHERE id = $1
          AND instructor_id = $2
        `,
        [submission.course_id, instructorId]
      )

      if (courseResult.rows.length === 0) {
        return res.status(403).json({
          message: 'You are not authorized to grade this submission',
        })
      }

      const result = await pool.query(
        `
        UPDATE assignment_submissions
        SET
          score = $1,
          feedback = $2,
          graded_at = CURRENT_TIMESTAMP,
          graded_by = $3
        WHERE id = $4
        RETURNING *
        `,
        [
          numericScore,
          feedback || null,
          instructorId,
          submissionId,
        ]
      )

      return res.status(200).json({
        message: 'Assignment graded successfully',
        submission: result.rows[0],
      })
    } catch (error) {
      console.error('Grade assignment error:', error)

      return res.status(500).json({
        message: 'Failed to grade assignment',
      })
    }
  }
)

// DELETE ASSIGNMENT
router.delete(
  '/assignments/:assignmentId',
  authenticateToken,
  requireRole('instructor'),
  async (req: Request, res: Response) => {
    try {
      const assignmentId = Number(req.params.assignmentId)

      const result = await pool.query(
        `
        DELETE FROM assignments
        WHERE id = $1
        RETURNING *
        `,
        [assignmentId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: 'Assignment not found',
        })
      }

      return res.json({
        message: 'Assignment deleted',
      })
    } catch (error) {
      console.error('Delete assignment error:', error)

      return res.status(500).json({
        message: 'Failed to delete assignment',
      })
    }
  }
)


// =====================================================
// DAY 11 - QUIZ BUILDER
// =====================================================

router.get('/courses/:courseId/quizzes', authenticateToken, async (req: Request, res: Response) => {
  try {
    const courseId = Number(req.params.courseId)
    const result = await pool.query(`
      SELECT q.id, q.course_id, q.title, q.description, q.created_by, q.created_at,
             COUNT(qq.id)::int AS question_count
      FROM quizzes q
      LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
      WHERE q.course_id = $1
      GROUP BY q.id
      ORDER BY q.created_at, q.id
    `, [courseId])
    return res.json({ quizzes: result.rows })
  } catch (error) {
    console.error('Get quizzes error:', error)
    return res.status(500).json({ message: 'Failed to load quizzes' })
  }
})

router.post('/courses/:courseId/quizzes', authenticateToken, requireRole('instructor'), async (req: Request, res: Response) => {
  try {
    const courseId = Number(req.params.courseId)
    const instructorId = (req as any).user.id
    const { title, description } = req.body

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Quiz title is required' })
    }

    const courseResult = await pool.query(
      `SELECT id FROM courses WHERE id = $1 AND instructor_id = $2`,
      [courseId, instructorId]
    )
    if (courseResult.rows.length === 0) {
      return res.status(403).json({ message: 'You are not authorized to create a quiz for this course' })
    }

    const result = await pool.query(`
      INSERT INTO quizzes (course_id, title, description, created_by)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [courseId, title.trim(), description || null, instructorId])

    return res.status(201).json({ message: 'Quiz created successfully', quiz: result.rows[0] })
  } catch (error) {
    console.error('Create quiz error:', error)
    return res.status(500).json({ message: 'Failed to create quiz' })
  }
})

router.post('/quizzes/:quizId/questions', authenticateToken, requireRole('instructor'), async (req: Request, res: Response) => {
  try {
    const quizId = Number(req.params.quizId)
    const instructorId = (req as any).user.id
    const { question, option_a, option_b, option_c, option_d, correct_option, marks } = req.body

    if (!question || !option_a || !option_b || !option_c || !option_d || !correct_option) {
      return res.status(400).json({ message: 'Question, all four options and correct option are required' })
    }

    const normalizedCorrectOption = String(correct_option).toUpperCase()
    if (!['A', 'B', 'C', 'D'].includes(normalizedCorrectOption)) {
      return res.status(400).json({ message: 'Correct option must be A, B, C or D' })
    }

    const quizResult = await pool.query(`
      SELECT q.id
      FROM quizzes q
      JOIN courses c ON c.id = q.course_id
      WHERE q.id = $1 AND c.instructor_id = $2
    `, [quizId, instructorId])
    if (quizResult.rows.length === 0) {
      return res.status(403).json({ message: 'You are not authorized to add questions to this quiz' })
    }

    const numericMarks = Number(marks || 1)
    if (!Number.isInteger(numericMarks) || numericMarks <= 0) {
      return res.status(400).json({ message: 'Marks must be a positive whole number' })
    }

    const result = await pool.query(`
      INSERT INTO quiz_questions
        (quiz_id, question, option_a, option_b, option_c, option_d, correct_option, marks)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, quiz_id, question, option_a, option_b, option_c, option_d, correct_option, marks
    `, [quizId, question.trim(), option_a.trim(), option_b.trim(), option_c.trim(), option_d.trim(), normalizedCorrectOption, numericMarks])

    return res.status(201).json({ message: 'Question added successfully', question: result.rows[0] })
  } catch (error) {
    console.error('Add quiz question error:', error)
    return res.status(500).json({ message: 'Failed to add quiz question' })
  }
})

router.get('/quizzes/:quizId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const quizId = Number(req.params.quizId)
    const quizResult = await pool.query(`
      SELECT id, course_id, title, description, created_at
      FROM quizzes WHERE id = $1
    `, [quizId])
    if (quizResult.rows.length === 0) return res.status(404).json({ message: 'Quiz not found' })

    const questionsResult = await pool.query(`
      SELECT id, quiz_id, question, option_a, option_b, option_c, option_d, marks
      FROM quiz_questions WHERE quiz_id = $1 ORDER BY id
    `, [quizId])

    return res.json({ quiz: quizResult.rows[0], questions: questionsResult.rows })
  } catch (error) {
    console.error('Get quiz error:', error)
    return res.status(500).json({ message: 'Failed to load quiz' })
  }
})

router.get('/quizzes/:quizId/instructor', authenticateToken, requireRole('instructor'), async (req: Request, res: Response) => {
  try {
    const quizId = Number(req.params.quizId)
    const instructorId = (req as any).user.id
    const quizResult = await pool.query(`
      SELECT q.id, q.course_id, q.title, q.description, q.created_at
      FROM quizzes q JOIN courses c ON c.id = q.course_id
      WHERE q.id = $1 AND c.instructor_id = $2
    `, [quizId, instructorId])
    if (quizResult.rows.length === 0) return res.status(404).json({ message: 'Quiz not found or not owned by this instructor' })

    const questionsResult = await pool.query(`
      SELECT id, quiz_id, question, option_a, option_b, option_c, option_d, correct_option, marks
      FROM quiz_questions WHERE quiz_id = $1 ORDER BY id
    `, [quizId])
    return res.json({ quiz: quizResult.rows[0], questions: questionsResult.rows })
  } catch (error) {
    console.error('Get instructor quiz error:', error)
    return res.status(500).json({ message: 'Failed to load instructor quiz' })
  }
})

router.post('/quizzes/:quizId/attempt', authenticateToken, requireRole('student'), async (req: Request, res: Response) => {
  try {
    const quizId = Number(req.params.quizId)
    const studentId = (req as any).user.id
    const answers = Array.isArray(req.body.answers) ? req.body.answers : []

    const quizResult = await pool.query(`SELECT id, course_id, title FROM quizzes WHERE id = $1`, [quizId])
    if (quizResult.rows.length === 0) return res.status(404).json({ message: 'Quiz not found' })

    const courseId = quizResult.rows[0].course_id
    const enrollmentResult = await pool.query(
      `SELECT id FROM enrollments WHERE student_id = $1 AND course_id = $2`,
      [studentId, courseId]
    )
    if (enrollmentResult.rows.length === 0) return res.status(403).json({ message: 'You must be enrolled in this course' })

    const questionsResult = await pool.query(`
      SELECT id, correct_option, marks FROM quiz_questions WHERE quiz_id = $1 ORDER BY id
    `, [quizId])
    const questions = questionsResult.rows
    if (questions.length === 0) return res.status(400).json({ message: 'This quiz has no questions yet' })

    const answerMap = new Map<number, string>()
    for (const answer of answers) {
      const questionId = Number(answer.question_id)
      const selectedOption = String(answer.selected_option || '').toUpperCase()
      if (Number.isInteger(questionId) && ['A', 'B', 'C', 'D'].includes(selectedOption)) {
        answerMap.set(questionId, selectedOption)
      }
    }

    let score = 0
    let totalMarks = 0
    for (const q of questions) {
      totalMarks += Number(q.marks)
      if (answerMap.get(Number(q.id)) === q.correct_option) score += Number(q.marks)
    }

    const attemptResult = await pool.query(`
      INSERT INTO quiz_attempts (quiz_id, student_id, score, total_marks)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [quizId, studentId, score, totalMarks])
    const attempt = attemptResult.rows[0]

    for (const q of questions) {
      const selected = answerMap.get(Number(q.id)) || null
      await pool.query(`
        INSERT INTO quiz_answers (attempt_id, question_id, selected_option, is_correct)
        VALUES ($1, $2, $3, $4)
      `, [attempt.id, q.id, selected, selected !== null && selected === q.correct_option])
    }

    return res.status(201).json({
      message: 'Quiz submitted and graded successfully',
      attempt: {
        id: attempt.id,
        quiz_id: quizId,
        student_id: studentId,
        score,
        total_marks: totalMarks,
        submitted_at: attempt.submitted_at,
      },
    })
  } catch (error) {
    console.error('Submit quiz error:', error)
    return res.status(500).json({ message: 'Failed to submit quiz' })
  }
})

router.get('/quizzes/:quizId/attempts', authenticateToken, requireRole('student'), async (req: Request, res: Response) => {
  try {
    const quizId = Number(req.params.quizId)
    const studentId = (req as any).user.id
    const result = await pool.query(`
      SELECT id, quiz_id, student_id, score, total_marks, submitted_at
      FROM quiz_attempts
      WHERE quiz_id = $1 AND student_id = $2
      ORDER BY submitted_at DESC, id DESC
    `, [quizId, studentId])
    return res.json({ attempts: result.rows })
  } catch (error) {
    console.error('Get quiz attempts error:', error)
    return res.status(500).json({ message: 'Failed to load quiz attempts' })
  }
})

router.get('/quizzes/:quizId/attempts/instructor', authenticateToken, requireRole('instructor'), async (req: Request, res: Response) => {
  try {
    const quizId = Number(req.params.quizId)
    const instructorId = (req as any).user.id
    const ownershipResult = await pool.query(`
      SELECT q.id FROM quizzes q JOIN courses c ON c.id = q.course_id
      WHERE q.id = $1 AND c.instructor_id = $2
    `, [quizId, instructorId])
    if (ownershipResult.rows.length === 0) return res.status(403).json({ message: 'You are not authorized to view these quiz attempts' })

    const result = await pool.query(`
      SELECT qa.id, qa.quiz_id, qa.student_id, u.name AS student_name,
             u.email AS student_email, qa.score, qa.total_marks, qa.submitted_at
      FROM quiz_attempts qa JOIN users u ON u.id = qa.student_id
      WHERE qa.quiz_id = $1
      ORDER BY qa.submitted_at DESC, qa.id DESC
    `, [quizId])
    return res.json({ attempts: result.rows })
  } catch (error) {
    console.error('Get instructor quiz attempts error:', error)
    return res.status(500).json({ message: 'Failed to load instructor quiz attempts' })
  }
})


// =====================================================
// DAY 12 - CERTIFICATES, BADGES & STREAKS
// =====================================================

// Generate a small, dependency-free PDF certificate.
function createCertificatePdf(studentName: string, courseTitle: string, certificateCode: string): Buffer {
  const escapePdfText = (value: string) =>
    value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')

  const lines = [
    'VertexLearn AI',
    'Certificate of Completion',
    `This certificate is proudly presented to ${studentName}`,
    `for successfully completing ${courseTitle}`,
    `Certificate ID: ${certificateCode}`,
  ]

  const content = [
    'BT',
    '/F1 24 Tf',
    '72 700 Td',
    `(${escapePdfText(lines[0])}) Tj`,
    '0 -55 Td',
    '/F1 20 Tf',
    `(${escapePdfText(lines[1])}) Tj`,
    '0 -80 Td',
    '/F1 14 Tf',
    `(${escapePdfText(lines[2])}) Tj`,
    '0 -35 Td',
    `(${escapePdfText(lines[3])}) Tj`,
    '0 -50 Td',
    '/F1 11 Tf',
    `(${escapePdfText(lines[4])}) Tj`,
    'ET',
  ].join('\n')

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]

  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'utf8'))
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })

  const xrefOffset = Buffer.byteLength(pdf, 'utf8')
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'

  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`
  pdf += `startxref\n${xrefOffset}\n%%EOF`

  return Buffer.from(pdf, 'utf8')
}

async function updateStudentStreak(studentId: number) {
  const todayResult = await pool.query(`SELECT CURRENT_DATE::date AS today`)
  const today = todayResult.rows[0].today

  const existing = await pool.query(
    `SELECT current_streak, longest_streak, last_activity_date
     FROM learning_streaks
     WHERE student_id = $1`,
    [studentId]
  )

  if (existing.rows.length === 0) {
    await pool.query(
      `INSERT INTO learning_streaks
        (student_id, current_streak, longest_streak, last_activity_date)
       VALUES ($1, 1, 1, $2)`,
      [studentId, today]
    )
    return { current_streak: 1, longest_streak: 1, last_activity_date: today }
  }

  const row = existing.rows[0]

  const activity = new Date(today)
  const lastActivity = row.last_activity_date
    ? new Date(row.last_activity_date)
    : null

  let currentStreak = Number(row.current_streak || 0)
  let longestStreak = Number(row.longest_streak || 0)

  if (lastActivity) {
    const diffDays = Math.round(
      (activity.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24)
    )

    if (diffDays === 0) {
      return {
        current_streak: currentStreak,
        longest_streak: longestStreak,
        last_activity_date: row.last_activity_date,
      }
    }

    if (diffDays === 1) {
      currentStreak += 1
    } else {
      currentStreak = 1
    }
  } else {
    currentStreak = 1
  }

  longestStreak = Math.max(longestStreak, currentStreak)

  await pool.query(
    `UPDATE learning_streaks
     SET current_streak = $1,
         longest_streak = $2,
         last_activity_date = $3
     WHERE student_id = $4`,
    [currentStreak, longestStreak, today, studentId]
  )

  // Award the 7-day streak badge.
  if (currentStreak >= 7) {
    await pool.query(
      `INSERT INTO student_badges (student_id, badge_id)
       SELECT $1, id FROM badges WHERE name = '7-Day Streak'
       ON CONFLICT (student_id, badge_id) DO NOTHING`,
      [studentId]
    )
  }

  return {
    current_streak: currentStreak,
    longest_streak: longestStreak,
    last_activity_date: today,
  }
}

async function awardPerfectQuizBadge(studentId: number, score: number, totalMarks: number) {
  if (totalMarks > 0 && score === totalMarks) {
    await pool.query(
      `INSERT INTO student_badges (student_id, badge_id)
       SELECT $1, id FROM badges WHERE name = 'Perfect Quiz Score'
       ON CONFLICT (student_id, badge_id) DO NOTHING`,
      [studentId]
    )
  }
}

// Record learning activity whenever a student updates lecture progress.
router.post(
  '/students/streak/activity',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const studentId = (req as any).user.id
      const streak = await updateStudentStreak(studentId)
      return res.json({ message: 'Learning streak updated', streak })
    } catch (error) {
      console.error('Update streak error:', error)
      return res.status(500).json({ message: 'Failed to update learning streak' })
    }
  }
)

// Get the student's current streak.
router.get(
  '/students/streak',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const studentId = (req as any).user.id

      const result = await pool.query(
        `SELECT current_streak, longest_streak, last_activity_date
         FROM learning_streaks
         WHERE student_id = $1`,
        [studentId]
      )

      if (result.rows.length === 0) {
        return res.json({
          current_streak: 0,
          longest_streak: 0,
          last_activity_date: null,
        })
      }

      return res.json(result.rows[0])
    } catch (error) {
      console.error('Get streak error:', error)
      return res.status(500).json({ message: 'Failed to load streak' })
    }
  }
)

// Get student's badges.
router.get(
  '/students/badges',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const studentId = (req as any).user.id

      const result = await pool.query(
        `SELECT
           b.id,
           b.name,
           b.description,
           sb.awarded_at
         FROM student_badges sb
         JOIN badges b ON b.id = sb.badge_id
         WHERE sb.student_id = $1
         ORDER BY sb.awarded_at DESC`,
        [studentId]
      )

      return res.json({ badges: result.rows })
    } catch (error) {
      console.error('Get badges error:', error)
      return res.status(500).json({ message: 'Failed to load badges' })
    }
  }
)

// Check whether a course is 100% completed and create a certificate.
// A course certificate is created once per student/course.
router.post(
  '/courses/:courseId/certificate',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)
      const studentId = (req as any).user.id

      const courseResult = await pool.query(
        `SELECT id, title
         FROM courses
         WHERE id = $1`,
        [courseId]
      )

      if (courseResult.rows.length === 0) {
        return res.status(404).json({ message: 'Course not found' })
      }

      const enrollmentResult = await pool.query(
        `SELECT id
         FROM enrollments
         WHERE student_id = $1 AND course_id = $2`,
        [studentId, courseId]
      )

      if (enrollmentResult.rows.length === 0) {
        return res.status(403).json({ message: 'You must be enrolled in this course' })
      }

      const totalResult = await pool.query(
        `SELECT COUNT(l.id)::int AS total_lectures
         FROM lectures l
         JOIN modules m ON m.id = l.module_id
         WHERE m.course_id = $1`,
        [courseId]
      )

      const completedResult = await pool.query(
        `SELECT COUNT(l.id)::int AS completed_lectures
         FROM lectures l
         JOIN modules m ON m.id = l.module_id
         JOIN progress p ON p.lecture_id = l.id
         WHERE m.course_id = $1
           AND p.student_id = $2
           AND p.completed = true`,
        [courseId, studentId]
      )

      const totalLectures = Number(totalResult.rows[0].total_lectures || 0)
      const completedLectures = Number(completedResult.rows[0].completed_lectures || 0)

      if (totalLectures === 0 || completedLectures < totalLectures) {
        return res.status(400).json({
          message: 'Course is not yet 100% complete',
          total_lectures: totalLectures,
          completed_lectures: completedLectures,
        })
      }

      const existing = await pool.query(
        `SELECT id, certificate_code, issued_at
         FROM certificates
         WHERE student_id = $1 AND course_id = $2`,
        [studentId, courseId]
      )

      if (existing.rows.length > 0) {
        return res.json({
          message: 'Certificate already exists',
          certificate: existing.rows[0],
        })
      }

      const userResult = await pool.query(
        `SELECT name, email
         FROM users
         WHERE id = $1`,
        [studentId]
      )

      const studentName =
        userResult.rows[0]?.name ||
        userResult.rows[0]?.email ||
        'Student'

      const certificateCode =
        `VL-${courseId}-${studentId}-${Date.now()}`

      const insertResult = await pool.query(
        `INSERT INTO certificates
          (student_id, course_id, certificate_code)
         VALUES ($1, $2, $3)
         RETURNING id, student_id, course_id, certificate_code, issued_at`,
        [studentId, courseId, certificateCode]
      )

      await pool.query(
        `INSERT INTO student_badges (student_id, badge_id)
         SELECT $1, id FROM badges
         WHERE name = 'First Course Completed'
         ON CONFLICT (student_id, badge_id) DO NOTHING`,
        [studentId]
      )

      const certificate = insertResult.rows[0]

      return res.status(201).json({
        message: 'Certificate generated successfully',
        certificate,
        download_url: `/api/learning/certificates/${certificate.id}/download`,
        student_name: studentName,
        course_title: courseResult.rows[0].title,
      })
    } catch (error) {
      console.error('Generate certificate error:', error)
      return res.status(500).json({ message: 'Failed to generate certificate' })
    }
  }
)

// Get certificates belonging to the logged-in student.
router.get(
  '/students/certificates',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const studentId = (req as any).user.id

      const result = await pool.query(
        `SELECT
           c.id,
           c.course_id,
           co.title AS course_title,
           c.certificate_code,
           c.issued_at
         FROM certificates c
         JOIN courses co ON co.id = c.course_id
         WHERE c.student_id = $1
         ORDER BY c.issued_at DESC`,
        [studentId]
      )

      return res.json({ certificates: result.rows })
    } catch (error) {
      console.error('Get certificates error:', error)
      return res.status(500).json({ message: 'Failed to load certificates' })
    }
  }
)

// Download certificate PDF.
router.get(
  '/certificates/:certificateId/download',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const certificateId = Number(req.params.certificateId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `SELECT
           c.id,
           c.certificate_code,
           c.issued_at,
           co.title AS course_title,
           u.name AS student_name,
           u.email AS student_email
         FROM certificates c
         JOIN courses co ON co.id = c.course_id
         JOIN users u ON u.id = c.student_id
         WHERE c.id = $1 AND c.student_id = $2`,
        [certificateId, studentId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Certificate not found' })
      }

      const certificate = result.rows[0]
      const pdf = createCertificatePdf(
        certificate.student_name || certificate.student_email || 'Student',
        certificate.course_title,
        certificate.certificate_code
      )

      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="vertexlearn-certificate-${certificate.certificate_code}.pdf"`
      )

      return res.send(pdf)
    } catch (error) {
      console.error('Download certificate error:', error)
      return res.status(500).json({ message: 'Failed to download certificate' })
    }
  }
)

// Get certificate status for a course.
router.get(
  '/courses/:courseId/certificate',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const courseId = Number(req.params.courseId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `SELECT
           c.id,
           c.certificate_code,
           c.issued_at
         FROM certificates c
         WHERE c.student_id = $1 AND c.course_id = $2`,
        [studentId, courseId]
      )

      return res.json({
        certificate: result.rows[0] || null,
      })
    } catch (error) {
      console.error('Get course certificate error:', error)
      return res.status(500).json({ message: 'Failed to load certificate status' })
    }
  }
)

// Reconcile streaks once per day while the backend is running.
// Students who have missed more than one day are reset on the next activity.
setInterval(async () => {
  try {
    await pool.query(`
      UPDATE learning_streaks
      SET current_streak = 0
      WHERE last_activity_date IS NOT NULL
        AND last_activity_date < CURRENT_DATE - INTERVAL '1 day'
        AND current_streak > 0
    `)
  } catch (error) {
    console.error('Daily streak job error:', error)
  }
}, 24 * 60 * 60 * 1000)

// Award the perfect-score badge from quiz attempts created after Day 12 is installed.
router.post(
  '/quizzes/:quizId/award-perfect-badge',
  authenticateToken,
  requireRole('student'),
  async (req: Request, res: Response) => {
    try {
      const quizId = Number(req.params.quizId)
      const studentId = (req as any).user.id

      const result = await pool.query(
        `SELECT score, total_marks
         FROM quiz_attempts
         WHERE quiz_id = $1 AND student_id = $2
         ORDER BY submitted_at DESC, id DESC
         LIMIT 1`,
        [quizId, studentId]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'No quiz attempt found' })
      }

      const { score, total_marks } = result.rows[0]
      await awardPerfectQuizBadge(
        studentId,
        Number(score),
        Number(total_marks)
      )

      return res.json({
        message: 'Badge check completed',
        perfect_score: Number(score) === Number(total_marks),
      })
    } catch (error) {
      console.error('Award perfect badge error:', error)
      return res.status(500).json({ message: 'Failed to award quiz badge' })
    }
  }
)

export default router
