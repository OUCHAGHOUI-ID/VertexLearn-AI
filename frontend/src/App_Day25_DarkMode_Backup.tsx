import { useEffect, useState } from 'react'
import './App.css'

type Course = {
  id: number
  title: string
  description: string
  instructor_name: string
}

type Lecture = {
  id: number
  title: string
  description: string
  video_url: string | null
  video_file_url: string | null
  duration_seconds: number
  position: number
}

type Module = {
  id: number
  title: string
  description: string
  position: number
  lectures: Lecture[]
}

type LearningData = {
  course: {
    id: number
    title: string
    description: string
  }
  modules: Module[]
}

type LectureProgress = {
  lecture_id: number
  title: string
  duration_seconds: number
  watched_seconds: number
  completed: boolean
}

type Note = {
  id: number
  lecture_id: number
  timestamp_seconds: number
  content: string
  created_at: string
}

type Bookmark = {
  id: number
  lecture_id: number
  timestamp_seconds: number
  created_at: string
}

type Assignment = {
  id: number
  course_id: number
  module_id: number | null
  title: string
  description: string | null
  due_date: string | null
  max_score: number
  created_at: string
}

type AssignmentSubmission = {
  id: number
  assignment_id: number
  student_id: number
  student_name?: string
  student_email?: string
  submission_url: string | null
  submission_text: string | null
  submitted_at: string
  score: number | null
  feedback: string | null
  graded_at: string | null
  graded_by: number | null
}

type Quiz = {
  id: number
  course_id: number
  title: string
  description: string | null
  created_by?: number
  created_at?: string
  question_count?: number
}

type QuizQuestion = {
  id: number
  quiz_id: number
  question: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_option?: string
  marks: number
}

type QuizAttempt = {
  id: number
  quiz_id: number
  student_id: number
  student_name?: string
  student_email?: string
  score: number
  total_marks: number
  submitted_at: string
}

type Certificate = {
  id: number
  course_id: number
  course_title: string
  certificate_code: string
  issued_at: string
}

type Badge = {
  id: number
  name: string
  description: string
  awarded_at: string
}

type Announcement = {
  id: number
  course_id: number
  content: string
  created_at: string
  posted_by_name?: string
  posted_by?: number
}

type Notification = {
  id: number
  user_id: number
  title: string
  body: string
  is_read: boolean
  created_at: string
}

type LearningStreak = {
  current_streak: number
  longest_streak: number
  last_activity_date: string | null
}

type StudentAnalytics = {
  overview: {
    enrolled_courses: number
    completed_lectures: number
    total_notes: number
    total_bookmarks: number
    assignments_submitted: number
    quiz_attempts: number
    certificates_earned: number
    badges_earned: number
  }
  courses: Array<{
    id: number
    title: string
    total_lectures: number
    completed_lectures: number
    completion_percentage: number
  }>
  quizzes: {
    attempts: number
    total_score: number
    total_possible: number
    average_percentage: number
  }
  assignments: {
    submitted: number
    graded: number
    average_score: number
  }
  streak: LearningStreak
}

type InstructorAnalytics = {
  overview: {
    total_courses: number
    total_enrollments: number
    total_assignments: number
    total_quizzes: number
    quiz_attempts: number
  }
  courses: Array<{
    id: number
    title: string
    enrolled_students: number
    total_lectures: number
    completed_lecture_records: number
  }>
  grading: {
    total_submissions: number
    graded_submissions: number
    average_score: number
  }
}

function App() {
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('vertexlearn-theme') === 'dark'
  )

  const [courses, setCourses] = useState<Course[]>([])
  const [myCourses, setMyCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)

  const [token, setToken] = useState(
    localStorage.getItem('token') || ''
  )

  const [message, setMessage] = useState('')
  const [showLogin, setShowLogin] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode)
    localStorage.setItem(
      'vertexlearn-theme',
      darkMode ? 'dark' : 'light'
    )
  }, [darkMode])

  const [selectedCourse, setSelectedCourse] = useState<number | null>(null)
  const [learningData, setLearningData] =
    useState<LearningData | null>(null)

  const [learningLoading, setLearningLoading] = useState(false)

  const [selectedLecture, setSelectedLecture] =
    useState<Lecture | null>(null)

  const [lectureProgress, setLectureProgress] =
    useState<LectureProgress[]>([])

  const [progressLoading, setProgressLoading] = useState(false)

  const [notes, setNotes] = useState<Note[]>([])
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [noteText, setNoteText] = useState('')
  const [noteTimestamp, setNoteTimestamp] = useState(0)
  const [notesLoading, setNotesLoading] = useState(false)
  const [bookmarkLoading, setBookmarkLoading] = useState(false)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [assignmentsLoading, setAssignmentsLoading] = useState(false)

  const [userRole, setUserRole] = useState(
    localStorage.getItem('userRole') || ''
  )

  const [adminUsers, setAdminUsers] = useState<
    Array<{
      id: number
      name: string
      email: string
      role: string
      created_at: string
    }>
  >([])
  const [adminPendingCourses, setAdminPendingCourses] = useState<
    Array<{
      id: number
      title: string
      description: string
      instructor_id: number
      instructor_name: string
      approval_status: string
      created_at: string
      updated_at: string
    }>
  >([])
  const [adminAnalytics, setAdminAnalytics] = useState<{
    total_users: number
    students: number
    instructors: number
    admins: number
    total_courses: number
    approved_courses: number
    pending_courses: number
    rejected_courses: number
  } | null>(null)
  const [adminLoading, setAdminLoading] = useState(false)
  const [instructorSubmissions, setInstructorSubmissions] = useState<
    Record<number, AssignmentSubmission[]>
  >({})
  const [studentSubmissions, setStudentSubmissions] = useState<
    Record<number, AssignmentSubmission | null>
  >({})
  const [gradingScores, setGradingScores] = useState<Record<number, string>>({})
  const [gradingFeedback, setGradingFeedback] = useState<Record<number, string>>({})
  const [gradingSubmissionId, setGradingSubmissionId] = useState<number | null>(null)

  const [submissionUrl, setSubmissionUrl] = useState('')
  const [submissionText, setSubmissionText] = useState('')
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState<number | null>(null)

  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [quizzesLoading, setQuizzesLoading] = useState(false)
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null)
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([])
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({})
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([])
  const [quizResult, setQuizResult] = useState<QuizAttempt | null>(null)
  const [quizSubmitting, setQuizSubmitting] = useState(false)
  const [quizLoading, setQuizLoading] = useState(false)

  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [badges, setBadges] = useState<Badge[]>([])
  const [streak, setStreak] = useState<LearningStreak>({
    current_streak: 0,
    longest_streak: 0,
    last_activity_date: null,
  })
  const [certificateLoading, setCertificateLoading] = useState(false)
  const [certificateGenerating, setCertificateGenerating] = useState(false)

  const [studentAnalytics, setStudentAnalytics] =
    useState<StudentAnalytics | null>(null)
  const [instructorAnalytics, setInstructorAnalytics] =
    useState<InstructorAnalytics | null>(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)

  const [quizTitle, setQuizTitle] = useState('')
  const [quizDescription, setQuizDescription] = useState('')
  const [creatingQuiz, setCreatingQuiz] = useState(false)

  const [questionText, setQuestionText] = useState('')
  const [optionA, setOptionA] = useState('')
  const [optionB, setOptionB] = useState('')
  const [optionC, setOptionC] = useState('')
  const [optionD, setOptionD] = useState('')
  const [correctOption, setCorrectOption] = useState('A')
  const [questionMarks, setQuestionMarks] = useState('1')
  const [addingQuestion, setAddingQuestion] = useState(false)

  const [aiQuestion, setAiQuestion] = useState('')
  const [aiAnswer, setAiAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  const [aiStudySummary, setAiStudySummary] = useState('')
  const [aiStudyLoading, setAiStudyLoading] = useState(false)
  const [discussionThreads, setDiscussionThreads] = useState<Array<{ id: number; course_id: number; title: string; created_at: string; created_by_name: string; post_count: number }>>([])
  const [selectedDiscussionThread, setSelectedDiscussionThread] = useState<number | null>(null)
  const [discussionPosts, setDiscussionPosts] = useState<Array<{ id: number; thread_id: number; content: string; is_flagged: boolean; created_at: string; user_id: number; user_name: string }>>([])
  const [discussionTitle, setDiscussionTitle] = useState('')
  const [discussionPostText, setDiscussionPostText] = useState('')
  const [discussionLoading, setDiscussionLoading] = useState(false)

  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [announcementText, setAnnouncementText] = useState('')
  const [announcementLoading, setAnnouncementLoading] = useState(false)

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notificationLoading, setNotificationLoading] = useState(false)



  useEffect(() => {
    fetch('http://localhost:5000/api/courses')
      .then((response) => response.json())
      .then((data) => {
        setCourses(data.courses || [])
        setLoading(false)
      })
      .catch((error) => {
        console.error('Course error:', error)
        setMessage('Unable to load courses')
        setLoading(false)
      })
  }, [])

  const loadMyCourses = async (authToken: string) => {
    if (!authToken) return

    try {
      const response = await fetch(
        'http://localhost:5000/api/courses/student/my-courses',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        console.error('My courses API error:', data)
        setMyCourses([])
        return
      }

      const enrolledCourses = Array.isArray(data.courses)
        ? data.courses
        : []

      setMyCourses(enrolledCourses)
    } catch (error) {
      console.error('My courses error:', error)
      setMyCourses([])
    }
  }

  useEffect(() => {
    if (token && userRole) {
      loadAnalytics(token, userRole)
    }
  }, [token, userRole])

  const loadAnalytics = async (
    authToken: string,
    role: string
  ) => {
    if (!authToken || !role) return

    setAnalyticsLoading(true)

    try {
      const endpoint =
        role === 'instructor'
          ? 'http://localhost:5000/api/learning/instructor/analytics'
          : 'http://localhost:5000/api/learning/students/analytics'

      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        console.error('Analytics error:', data.message)
        return
      }

      if (role === 'instructor') {
        setInstructorAnalytics(data)
      } else {
        setStudentAnalytics(data)
      }
    } catch (error) {
      console.error('Analytics fetch error:', error)
    } finally {
      setAnalyticsLoading(false)
    }
  }

  const handleLogin = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    setLoginLoading(true)
    setMessage('')

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Login failed')
        setLoginLoading(false)
        return
      }

      localStorage.setItem('token', data.token)
      localStorage.setItem('userRole', data.user?.role || '')

      setToken(data.token)
      setUserRole(data.user?.role || '')
      setShowLogin(false)

      setEmail('')
      setPassword('')

      setMessage(`Welcome, ${data.user.name}! 🎉`)

      await loadMyCourses(data.token)
    } catch (error) {
      console.error('Login error:', error)
      setMessage('Unable to connect to backend')
    }

    setLoginLoading(false)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('userRole')
    setToken('')
    setUserRole('')
    setMyCourses([])
    setLearningData(null)
    setSelectedCourse(null)
    setSelectedLecture(null)
    setLectureProgress([])
    setNotes([])
    setBookmarks([])
    setAssignments([])
    setNoteText('')
    setNoteTimestamp(0)
    setInstructorSubmissions({})
    setStudentSubmissions({})
    setGradingScores({})
    setGradingFeedback({})
    setQuizzes([])
    setSelectedQuiz(null)
    setQuizQuestions([])
    setQuizAnswers({})
    setQuizAttempts([])
    setQuizResult(null)
    setCertificates([])
    setBadges([])
    setStreak({
      current_streak: 0,
      longest_streak: 0,
      last_activity_date: null,
    })
    setStudentAnalytics(null)
    setInstructorAnalytics(null)
    setSubmissionUrl('')
    setSubmissionText('')
    setNotifications([])
    setUnreadNotificationCount(0)
    setNotificationOpen(false)
    setMessage('Logged out successfully')
  }

  const handleEnroll = async (courseId: number) => {
    if (!token) {
      setShowLogin(true)
      setMessage('Please login first.')
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/courses/${courseId}/enroll`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Enrollment failed')
        return
      }

      setMessage('Enrollment successful! 🎉')

      await loadMyCourses(token)
    } catch (error) {
      console.error('Enrollment error:', error)
      setMessage('Unable to connect to backend')
    }
  }

  const isEnrolled = (courseId: number) => {
    return myCourses.some(
      (course) => Number(course.id) === Number(courseId)
    )
  }

  const loadLectureProgress = async (courseId: number) => {
    if (!token) return

    setProgressLoading(true)

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/courses/${courseId}/progress`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setLectureProgress(data.progress || [])
      } else {
        console.error('Progress error:', data.message)
      }
    } catch (error) {
      console.error('Progress fetch error:', error)
    }

    setProgressLoading(false)
  }

  const getLectureProgress = (lectureId: number) => {
    return lectureProgress.find(
      (item) => item.lecture_id === lectureId
    )
  }

  const handleMarkLectureComplete = async () => {
    if (!token || !selectedLecture || !selectedCourse) {
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/lectures/${selectedLecture.id}/progress`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            watched_seconds:
              selectedLecture.duration_seconds,
            completed: true,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(
          data.message || 'Unable to save progress'
        )
        return
      }

      setMessage('Lecture completed! 🎉')

      await loadLectureProgress(selectedCourse)
      await recordLearningActivity()
    } catch (error) {
      console.error('Progress update error:', error)
      setMessage('Unable to save lecture progress')
    }
  }


  const loadLectureNotes = async (lectureId: number) => {
    if (!token) return

    setNotesLoading(true)

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/lectures/${lectureId}/notes`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setNotes(data.notes || [])
      } else {
        console.error('Notes error:', data.message)
      }
    } catch (error) {
      console.error('Notes fetch error:', error)
    }

    setNotesLoading(false)
  }

  const loadLectureBookmarks = async (lectureId: number) => {
    if (!token) return

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/lectures/${lectureId}/bookmarks`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setBookmarks(data.bookmarks || [])
      } else {
        console.error('Bookmarks error:', data.message)
      }
    } catch (error) {
      console.error('Bookmarks fetch error:', error)
    }
  }

  const handleAddNote = async () => {
    if (!token || !selectedLecture || !noteText.trim()) {
      setMessage('Please enter a note first.')
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/lectures/${selectedLecture.id}/notes`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            timestamp_seconds: Number(noteTimestamp) || 0,
            content: noteText.trim(),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to save note')
        return
      }

      setNoteText('')
      setMessage('Note saved! 📝')
      await loadLectureNotes(selectedLecture.id)
    } catch (error) {
      console.error('Add note error:', error)
      setMessage('Unable to save note')
    }
  }

  const handleDeleteNote = async (noteId: number) => {
    if (!token) return

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/notes/${noteId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to delete note')
        return
      }

      setMessage('Note deleted.')
      if (selectedLecture) {
        await loadLectureNotes(selectedLecture.id)
      }
    } catch (error) {
      console.error('Delete note error:', error)
      setMessage('Unable to delete note')
    }
  }

  const handleAddBookmark = async () => {
    if (!token || !selectedLecture) return

    setBookmarkLoading(true)

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/lectures/${selectedLecture.id}/bookmarks`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            timestamp_seconds: Number(noteTimestamp) || 0,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to save bookmark')
        return
      }

      setMessage('Bookmark saved! 🔖')
      await loadLectureBookmarks(selectedLecture.id)
    } catch (error) {
      console.error('Add bookmark error:', error)
      setMessage('Unable to save bookmark')
    } finally {
      setBookmarkLoading(false)
    }
  }

  const handleDeleteBookmark = async (bookmarkId: number) => {
    if (!token) return

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/bookmarks/${bookmarkId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to delete bookmark')
        return
      }

      setMessage('Bookmark deleted.')
      if (selectedLecture) {
        await loadLectureBookmarks(selectedLecture.id)
      }
    } catch (error) {
      console.error('Delete bookmark error:', error)
      setMessage('Unable to delete bookmark')
    }
  }

  const loadStudentSubmission = async (assignmentId: number) => {
    if (!token || userRole !== 'student') return

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/assignments/${assignmentId}/my-submission`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setStudentSubmissions((current) => ({
          ...current,
          [assignmentId]: data.submission || null,
        }))
      } else {
        console.error('Student submission error:', data.message)
      }
    } catch (error) {
      console.error('Student submission fetch error:', error)
    }
  }

  const loadAssignments = async (courseId: number) => {
    if (!token) return

    setAssignmentsLoading(true)

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/courses/${courseId}/assignments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        const loadedAssignments = data.assignments || []
        setAssignments(loadedAssignments)

        if (userRole === 'student') {
          for (const assignment of loadedAssignments) {
            await loadStudentSubmission(assignment.id)
          }
        }
      } else {
        console.error('Assignments error:', data.message)
        setAssignments([])
      }
    } catch (error) {
      console.error('Assignments fetch error:', error)
      setAssignments([])
    } finally {
      setAssignmentsLoading(false)
    }
  }

  const loadInstructorSubmissions = async (assignmentId: number) => {
    if (!token || userRole !== 'instructor') return

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/assignments/${assignmentId}/submissions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setInstructorSubmissions((current) => ({
          ...current,
          [assignmentId]: data.submissions || [],
        }))
      } else {
        console.error('Instructor submissions error:', data.message)
      }
    } catch (error) {
      console.error('Instructor submissions fetch error:', error)
    }
  }

  const handleGradeSubmission = async (submissionId: number, maxScore: number) => {
    if (!token) return

    const scoreText = gradingScores[submissionId]?.trim()
    const score = Number(scoreText)

    if (!scoreText || Number.isNaN(score) || score < 0 || score > maxScore) {
      setMessage(`Score must be between 0 and ${maxScore}.`)
      return
    }

    setGradingSubmissionId(submissionId)
    setMessage('')

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/submissions/${submissionId}/grade`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            score,
            feedback: gradingFeedback[submissionId]?.trim() || null,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to grade submission')
        return
      }

      setMessage('Assignment graded successfully! ✅')

      if (selectedCourse) {
        for (const assignment of assignments) {
          await loadInstructorSubmissions(assignment.id)
        }
      }
    } catch (error) {
      console.error('Grade submission error:', error)
      setMessage('Unable to grade submission')
    } finally {
      setGradingSubmissionId(null)
    }
  }


  const handleSubmitAssignment = async (assignmentId: number) => {
    if (!token) return

    if (!submissionUrl.trim() && !submissionText.trim()) {
      setMessage('Please enter a submission URL or text.')
      return
    }

    setSubmittingAssignmentId(assignmentId)
    setMessage('')

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/assignments/${assignmentId}/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            submission_url: submissionUrl.trim() || null,
            submission_text: submissionText.trim() || null,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to submit assignment')
        return
      }

      setSubmissionUrl('')
      setSubmissionText('')
      await loadStudentSubmission(assignmentId)
      setMessage('Assignment submitted successfully! 📤')
    } catch (error) {
      console.error('Submit assignment error:', error)
      setMessage('Unable to submit assignment')
    } finally {
      setSubmittingAssignmentId(null)
    }
  }

  const loadQuizzes = async (courseId: number) => {
    if (!token) return

    setQuizzesLoading(true)

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/courses/${courseId}/quizzes`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setQuizzes(data.quizzes || [])
      } else {
        setQuizzes([])
        console.error('Quizzes error:', data.message)
      }
    } catch (error) {
      console.error('Quizzes fetch error:', error)
      setQuizzes([])
    } finally {
      setQuizzesLoading(false)
    }
  }

  const loadQuiz = async (quizId: number, instructor = false) => {
    if (!token) return

    setQuizLoading(true)
    setQuizResult(null)

    try {
      const endpoint = instructor
        ? `http://localhost:5000/api/learning/quizzes/${quizId}/instructor`
        : `http://localhost:5000/api/learning/quizzes/${quizId}`

      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to load quiz')
        return
      }

      setSelectedQuiz(data.quiz || null)
      setQuizQuestions(data.questions || [])
      setQuizAnswers({})

      if (userRole === 'student') {
        const attemptsResponse = await fetch(
          `http://localhost:5000/api/learning/quizzes/${quizId}/attempts`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const attemptsData = await attemptsResponse.json()
        if (attemptsResponse.ok) {
          setQuizAttempts(attemptsData.attempts || [])
        }
      } else {
        const attemptsResponse = await fetch(
          `http://localhost:5000/api/learning/quizzes/${quizId}/attempts/instructor`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const attemptsData = await attemptsResponse.json()
        if (attemptsResponse.ok) {
          setQuizAttempts(attemptsData.attempts || [])
        }
      }
    } catch (error) {
      console.error('Quiz load error:', error)
      setMessage('Unable to load quiz')
    } finally {
      setQuizLoading(false)
    }
  }

  const handleCreateQuiz = async () => {
    if (!token || !selectedCourse || !quizTitle.trim()) {
      setMessage('Quiz title is required.')
      return
    }

    setCreatingQuiz(true)
    setMessage('')

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/courses/${selectedCourse}/quizzes`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: quizTitle.trim(),
            description: quizDescription.trim() || null,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to create quiz')
        return
      }

      setQuizTitle('')
      setQuizDescription('')
      setMessage('Quiz created successfully! 📝')

      await loadQuizzes(selectedCourse)

      if (data.quiz?.id) {
        await loadQuiz(data.quiz.id, true)
      }
    } catch (error) {
      console.error('Create quiz error:', error)
      setMessage('Unable to create quiz')
    } finally {
      setCreatingQuiz(false)
    }
  }

  const handleAddQuizQuestion = async () => {
    if (!token || !selectedQuiz) return

    if (
      !questionText.trim() ||
      !optionA.trim() ||
      !optionB.trim() ||
      !optionC.trim() ||
      !optionD.trim()
    ) {
      setMessage('Question and all four options are required.')
      return
    }

    const marks = Number(questionMarks)
    if (!Number.isInteger(marks) || marks <= 0) {
      setMessage('Marks must be a positive whole number.')
      return
    }

    setAddingQuestion(true)
    setMessage('')

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/quizzes/${selectedQuiz.id}/questions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            question: questionText.trim(),
            option_a: optionA.trim(),
            option_b: optionB.trim(),
            option_c: optionC.trim(),
            option_d: optionD.trim(),
            correct_option: correctOption,
            marks,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to add question')
        return
      }

      setQuestionText('')
      setOptionA('')
      setOptionB('')
      setOptionC('')
      setOptionD('')
      setCorrectOption('A')
      setQuestionMarks('1')
      setMessage('Question added successfully! ✅')

      await loadQuiz(selectedQuiz.id, true)
      if (selectedCourse) await loadQuizzes(selectedCourse)
    } catch (error) {
      console.error('Add question error:', error)
      setMessage('Unable to add question')
    } finally {
      setAddingQuestion(false)
    }
  }

  const handleSubmitQuiz = async () => {
    if (!token || !selectedQuiz) return

    if (quizQuestions.some((question) => !quizAnswers[question.id])) {
      setMessage('Please answer all questions before submitting.')
      return
    }

    setQuizSubmitting(true)
    setMessage('')

    try {
      const answers = quizQuestions.map((question) => ({
        question_id: question.id,
        selected_option: quizAnswers[question.id],
      }))

      const response = await fetch(
        `http://localhost:5000/api/learning/quizzes/${selectedQuiz.id}/attempt`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ answers }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to submit quiz')
        return
      }

      setQuizResult(data.attempt)
      setMessage('Quiz submitted and graded successfully! 🎉')

      await loadQuiz(selectedQuiz.id, false)

      if (userRole === 'student') {
        await recordLearningActivity()

        await fetch(
          `http://localhost:5000/api/learning/quizzes/${selectedQuiz.id}/award-perfect-badge`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        await loadDay12Data()
      }
    } catch (error) {
      console.error('Submit quiz error:', error)
      setMessage('Unable to submit quiz')
    } finally {
      setQuizSubmitting(false)
    }
  }


  const loadDay12Data = async () => {
    if (!token || userRole !== 'student') return

    setCertificateLoading(true)

    try {
      const [certificateResponse, badgeResponse, streakResponse] =
        await Promise.all([
          fetch('http://localhost:5000/api/learning/students/certificates', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('http://localhost:5000/api/learning/students/badges', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('http://localhost:5000/api/learning/students/streak', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ])

      const certificateData = await certificateResponse.json()
      const badgeData = await badgeResponse.json()
      const streakData = await streakResponse.json()

      if (certificateResponse.ok) {
        setCertificates(certificateData.certificates || [])
      }

      if (badgeResponse.ok) {
        setBadges(badgeData.badges || [])
      }

      if (streakResponse.ok) {
        setStreak({
          current_streak: Number(streakData.current_streak) || 0,
          longest_streak: Number(streakData.longest_streak) || 0,
          last_activity_date: streakData.last_activity_date || null,
        })
      }
    } catch (error) {
      console.error('Day 12 data error:', error)
    } finally {
      setCertificateLoading(false)
    }
  }

  const handleGenerateCertificate = async () => {
    if (!token || !selectedCourse) return

    setCertificateGenerating(true)
    setMessage('')

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/courses/${selectedCourse}/certificate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(
          data.message ||
            'Complete all lectures before generating your certificate.'
        )
        return
      }

      setMessage('Certificate generated successfully! 🎓')
      await loadDay12Data()
    } catch (error) {
      console.error('Certificate error:', error)
      setMessage('Unable to generate certificate')
    } finally {
      setCertificateGenerating(false)
    }
  }

  const handleOpenCertificate = async (certificateId: number) => {
    if (!token) return

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/certificates/${certificateId}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setMessage(data.message || 'Unable to download certificate')
        return
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `VertexLearn-Certificate-${certificateId}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Certificate download error:', error)
      setMessage('Unable to download certificate')
    }
  }

  const recordLearningActivity = async () => {
    if (!token || userRole !== 'student') return

    try {
      const response = await fetch(
        'http://localhost:5000/api/learning/students/streak/activity',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (response.ok && data.streak) {
        setStreak({
          current_streak: Number(data.streak.current_streak) || 0,
          longest_streak: Number(data.streak.longest_streak) || 0,
          last_activity_date: data.streak.last_activity_date || null,
        })
      }

      if (response.ok) {
        const badgeResponse = await fetch(
          'http://localhost:5000/api/learning/students/badges',
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )
        const badgeData = await badgeResponse.json()
        if (badgeResponse.ok) setBadges(badgeData.badges || [])
      }
    } catch (error) {
      console.error('Learning streak error:', error)
    }
  }

  const handleOpenCourse = async (courseId: number) => {
    if (!token) {
      setShowLogin(true)
      setMessage('Please login first.')
      return
    }

    if (userRole !== 'instructor' && !isEnrolled(courseId)) {
      setMessage('Please enroll in this course first.')
      return
    }

    setLearningLoading(true)
    setMessage('')
    setSelectedCourse(courseId)
    setDiscussionThreads([])
    setSelectedDiscussionThread(null)
    setDiscussionPosts([])
    setDiscussionTitle('')
    setDiscussionPostText('')
    setAnnouncements([])
    setAnnouncementText('')
    setSelectedLecture(null)
    setLectureProgress([])
    setNotes([])
    setBookmarks([])
    setAssignments([])
    setNoteText('')
    setNoteTimestamp(0)
    setInstructorSubmissions({})
    setGradingScores({})
    setGradingFeedback({})
    setQuizzes([])
    setSelectedQuiz(null)
    setQuizQuestions([])
    setQuizAnswers({})
    setQuizAttempts([])
    setQuizResult(null)
    setSubmissionUrl('')
    setSubmissionText('')

    try {
      const response = await fetch(
        `http://localhost:5000/api/learning/courses/${courseId}/learning`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to load course')
        setLearningLoading(false)
        return
      }

      setLearningData(data)

      const firstLecture =
        data.modules?.[0]?.lectures?.[0]

      if (firstLecture) {
        setSelectedLecture(firstLecture)
        if (userRole !== 'instructor') {
          await loadLectureNotes(firstLecture.id)
          await loadLectureBookmarks(firstLecture.id)
        }
      }

      if (userRole !== 'instructor') {
        await loadLectureProgress(courseId)
      }
      await loadAssignments(courseId)
      await loadQuizzes(courseId)

      if (userRole === 'student') {
        await loadDay12Data()
      }

      if (userRole === 'instructor') {
        const assignmentResponse = await fetch(
          `http://localhost:5000/api/learning/courses/${courseId}/assignments`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
        const assignmentData = await assignmentResponse.json()

        if (assignmentResponse.ok) {
          for (const assignment of assignmentData.assignments || []) {
            await loadInstructorSubmissions(assignment.id)
          }
        }
      }
    } catch (error) {
      console.error('Learning error:', error)
      setMessage('Unable to load learning content')
    }

    setLearningLoading(false)
  }

  const handleSelectLecture = async (lecture: Lecture) => {
    setSelectedLecture(lecture)
    setNotes([])
    setBookmarks([])
    setNoteText('')
    setNoteTimestamp(0)
    setMessage('')

    await loadLectureNotes(lecture.id)
    await loadLectureBookmarks(lecture.id)
  }

  const handleBackToCourses = () => {
    setSelectedCourse(null)
    setLearningData(null)
    setSelectedLecture(null)
    setLectureProgress([])
    setNotes([])
    setBookmarks([])
    setAssignments([])
    setNoteText('')
    setNoteTimestamp(0)
    setInstructorSubmissions({})
    setGradingScores({})
    setGradingFeedback({})
    setQuizzes([])
    setSelectedQuiz(null)
    setQuizQuestions([])
    setQuizAnswers({})
    setQuizAttempts([])
    setQuizResult(null)
    setSubmissionUrl('')
    setSubmissionText('')

    document
      .getElementById('courses')
      ?.scrollIntoView({
        behavior: 'smooth',
      })
  }

  const formatDuration = (seconds: number) => {
    if (!seconds) return '0 min'

    const minutes = Math.floor(seconds / 60)

    if (minutes < 60) {
      return `${minutes} min`
    }

    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60

    return `${hours}h ${remainingMinutes}m`
  }

  const handleAskAITutor = async () => {
    const question = aiQuestion.trim()

    if (!question) {
      setAiAnswer('Please enter a question first.')
      return
    }

    setAiLoading(true)
    setAiAnswer('')

    try {
      const lectureId = selectedLecture?.id || 1

      const response = await fetch(
        'http://127.0.0.1:8000/ai/rag/lecture',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            question,
            lecture_id: lectureId,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setAiAnswer(
          data.detail || 'Unable to prepare the AI Tutor response.'
        )
        return
      }

      const promptText = data.prompt || ''
      const contextMatch = promptText.match(
        /Course Context:\s*([\s\S]*?)\s*Instructions:/
      )

      const courseContext = contextMatch
        ? contextMatch[1].trim()
        : 'Course context was retrieved successfully.'

      setAiAnswer(
        `Course context retrieved successfully for lecture ${data.lecture_id}.\n\nBased on the available lecture material:\n\n${courseContext}\n\nNote: The AI Tutor answer-generation step is ready to connect, but an LLM response is not currently being generated.`
      )
    } catch (error) {
      console.error('AI Tutor error:', error)
      setAiAnswer(
        'Unable to connect to the AI service. Make sure the AI service is running on port 8000.'
      )
    } finally {
      setAiLoading(false)
    }
  }

  const handleGenerateStudySummary = async () => {
    setAiStudyLoading(true)
    setAiStudySummary('')

    try {
      const lectureId = selectedLecture?.id || 1

      const response = await fetch(
        'http://127.0.0.1:8000/ai/rag/lecture',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            question:
              'Create study notes from the available lecture material.',
            lecture_id: lectureId,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setAiStudySummary(
          data.detail || 'Unable to prepare study notes.'
        )
        return
      }

      const promptText = data.prompt || ''
      const contextMatch = promptText.match(
        /Course Context:\s*([\s\S]*?)\s*Instructions:/
      )

      const courseContext = contextMatch
        ? contextMatch[1].trim()
        : ''

      const contextLines = courseContext
        .split('\n')
        .map((line: string) => line.trim())
        .filter(Boolean)

      const lectureTitle = contextLines[0] || 'Current Lecture'
      const lectureDetails =
        contextLines.slice(1).join(' ') ||
        'No additional lecture description is available.'

      setAiStudySummary(
        `Study Summary — ${lectureTitle}\n\nKey topic:\n• ${lectureDetails}\n\nWhat to remember:\n• This lecture covers the concepts available in the current course material.\n• Review the lecture material and use the AI Tutor to ask follow-up questions.\n\nNote: This study summary currently uses the retrieved RAG lecture context. Full LLM-generated summaries can be connected when an available LLM provider is configured.`
      )
    } catch (error) {
      console.error('Study summary error:', error)
      setAiStudySummary(
        'Unable to connect to the AI service. Make sure the AI service is running on port 8000.'
      )
    } finally {
      setAiStudyLoading(false)
    }
  }



  const loadAnnouncements = async (courseId: number) => {
    if (token === '') return

    setAnnouncementLoading(true)
    try {
      const response = await fetch(
        'http://localhost:5000/api/announcements/' + courseId,
        { headers: { Authorization: 'Bearer ' + token } }
      )
      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to load announcements.')
        return
      }

      setAnnouncements(data.announcements || [])
    } catch (error) {
      console.error('Announcements error:', error)
      setMessage('Unable to load announcements.')
    } finally {
      setAnnouncementLoading(false)
    }
  }

  const handleCreateAnnouncement = async () => {
    if (token === '') {
      setMessage('Please login first.')
      return
    }

    if (selectedCourse === null) {
      setMessage('Please select a course first.')
      return
    }

    if (announcementText.trim() === '') {
      setMessage('Please enter an announcement.')
      return
    }

    setAnnouncementLoading(true)
    try {
      const response = await fetch(
        'http://localhost:5000/api/announcements/' + selectedCourse,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({ content: announcementText.trim() }),
        }
      )
      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to create announcement.')
        return
      }

      setAnnouncementText('')
      setMessage('Announcement posted successfully.')
      await loadAnnouncements(selectedCourse)
    } catch (error) {
      console.error('Create announcement error:', error)
      setMessage('Unable to create announcement.')
    } finally {
      setAnnouncementLoading(false)
    }
  }

  const loadNotifications = async () => {
    if (!token) return
    setNotificationLoading(true)
    try {
      const [notificationsResponse, countResponse] = await Promise.all([
        fetch('http://localhost:5000/api/notifications', {
          headers: { Authorization: 'Bearer ' + token },
        }),
        fetch('http://localhost:5000/api/notifications/unread-count', {
          headers: { Authorization: 'Bearer ' + token },
        }),
      ])
      const notificationsData = await notificationsResponse.json()
      const countData = await countResponse.json()

      if (notificationsResponse.ok) {
        setNotifications(notificationsData.notifications || [])
      }
      if (countResponse.ok) {
        setUnreadNotificationCount(Number(countData.unread_count) || 0)
      }
    } catch (error) {
      console.error('Notifications fetch error:', error)
    } finally {
      setNotificationLoading(false)
    }
  }

  const handleMarkNotificationRead = async (notificationId: number) => {
    if (!token) return
    try {
      const response = await fetch(
        'http://localhost:5000/api/notifications/' + notificationId + '/read',
        {
          method: 'PATCH',
          headers: { Authorization: 'Bearer ' + token },
        }
      )
      const data = await response.json()
      if (!response.ok) {
        setMessage(data.message || 'Unable to mark notification as read.')
        return
      }
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      )
      setUnreadNotificationCount((current) => Math.max(0, current - 1))
    } catch (error) {
      console.error('Mark notification read error:', error)
      setMessage('Unable to mark notification as read.')
    }
  }

  const handleMarkAllNotificationsRead = async () => {
    if (!token) return
    try {
      const response = await fetch(
        'http://localhost:5000/api/notifications/read-all',
        {
          method: 'PATCH',
          headers: { Authorization: 'Bearer ' + token },
        }
      )
      const data = await response.json()
      if (!response.ok) {
        setMessage(data.message || 'Unable to mark notifications as read.')
        return
      }
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      )
      setUnreadNotificationCount(0)
    } catch (error) {
      console.error('Mark all notifications error:', error)
      setMessage('Unable to mark notifications as read.')
    }
  }

  const loadDiscussionThreads = async (courseId: number) => {
    if (token === '') return
    setDiscussionLoading(true)
    try {
      const response = await fetch(
        'http://localhost:5000/api/discussions/' + courseId,
        { headers: { Authorization: 'Bearer ' + token } }
      )
      const data = await response.json()
      if (response.ok === false) {
        setMessage(data.message || 'Unable to load discussions.')
        return
      }
      setDiscussionThreads(data.threads || [])
    } catch (error) {
      console.error('Discussion threads error:', error)
      setMessage('Unable to load discussions.')
    } finally {
      setDiscussionLoading(false)
    }
  }

  const loadDiscussionPosts = async (threadId: number) => {
    if (token === '') return
    setDiscussionLoading(true)
    try {
      const response = await fetch(
        'http://localhost:5000/api/discussions/thread/' + threadId + '/posts',
        { headers: { Authorization: 'Bearer ' + token } }
      )
      const data = await response.json()
      if (response.ok === false) {
        setMessage(data.message || 'Unable to load discussion posts.')
        return
      }
      setSelectedDiscussionThread(threadId)
      setDiscussionPosts(data.posts || [])
    } catch (error) {
      console.error('Discussion posts error:', error)
      setMessage('Unable to load discussion posts.')
    } finally {
      setDiscussionLoading(false)
    }
  }

  const handleCreateDiscussionThread = async () => {
    if (token === '') { setMessage('Please login first.'); return }; if (selectedCourse === null) { setMessage('Please select a course first.'); return }
    if (discussionTitle.trim() === '') {
      setMessage('Please enter a discussion title.')
      return
    }
    setDiscussionLoading(true)
    try {
      const response = await fetch(
        'http://localhost:5000/api/discussions/' + selectedCourse,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({ title: discussionTitle.trim() }),
        }
      )
      const data = await response.json()
      if (response.ok === false) {
        setMessage(data.message || 'Unable to create discussion thread.')
        return
      }
      setDiscussionTitle('')
      await loadDiscussionThreads(selectedCourse)
    } catch (error) {
      console.error('Create discussion thread error:', error)
      setMessage('Unable to create discussion thread.')
    } finally {
      setDiscussionLoading(false)
    }
  }

  const handleCreateDiscussionPost = async () => {
    if (token === '' || selectedDiscussionThread === null || discussionPostText.trim() === '') return
    setDiscussionLoading(true)
    try {
      const response = await fetch(
        'http://localhost:5000/api/discussions/thread/' + selectedDiscussionThread + '/posts',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({ content: discussionPostText.trim() }),
        }
      )
      const data = await response.json()
      if (response.ok === false) {
        setMessage(data.message || 'Unable to post reply.')
        return
      }
      setDiscussionPostText('')
      await loadDiscussionPosts(selectedDiscussionThread)
      if (selectedCourse !== null) {
        await loadDiscussionThreads(selectedCourse)
      }
    } catch (error) {
      console.error('Create discussion post error:', error)
      setMessage('Unable to create discussion post.')
    } finally {
      setDiscussionLoading(false)
    }
  }

  const handleFlagDiscussionPost = async (postId: number) => {
    if (!token) return

    try {
      const response = await fetch(
        'http://localhost:5000/api/discussions/posts/' + postId + '/flag',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + token,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to flag post.')
        return
      }

      setDiscussionPosts((current) =>
        current.map((post) =>
          post.id === postId
            ? { ...post, is_flagged: true }
            : post
        )
      )

      setMessage('Post flagged for moderation. 🚩')
    } catch (error) {
      console.error('Flag discussion post error:', error)
      setMessage('Unable to flag post.')
    }
  }

  const loadAdminPanel = async () => {
    if (!token || userRole !== 'admin') return

    setAdminLoading(true)

    try {
      const [usersResponse, coursesResponse, analyticsResponse] = await Promise.all([
        fetch('http://localhost:5000/api/admin/users', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch('http://localhost:5000/api/admin/courses/pending', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch('http://localhost:5000/api/admin/analytics', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ])

      const usersData = await usersResponse.json()
      const coursesData = await coursesResponse.json()
      const analyticsData = await analyticsResponse.json()

      if (!usersResponse.ok) {
        throw new Error(usersData.message || 'Unable to load users.')
      }

      if (!coursesResponse.ok) {
        throw new Error(
          coursesData.message || 'Unable to load pending courses.'
        )
      }

      if (!analyticsResponse.ok) {
        throw new Error(
          analyticsData.message || 'Unable to load admin analytics.'
        )
      }

      setAdminUsers(usersData.users || [])
      setAdminPendingCourses(coursesData.courses || [])
      setAdminAnalytics(analyticsData.analytics || { ...analyticsData.users, ...analyticsData.courses })
    } catch (error) {
      console.error('Admin panel error:', error)
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load admin panel.'
      )
    } finally {
      setAdminLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      void loadNotifications()
    } else {
      setNotifications([])
      setUnreadNotificationCount(0)
      setNotificationOpen(false)
    }
  }, [token])

  useEffect(() => {
    if (token && userRole === 'admin') {
      void loadAdminPanel()
    }
  }, [token, userRole])

  useEffect(() => {
    if (token !== "" && selectedCourse !== null) {
      void loadDiscussionThreads(selectedCourse)
      void loadAnnouncements(selectedCourse)
    }
  }, [token, selectedCourse])

  const handleAdminRoleChange = async (
    userId: number,
    role: string
  ) => {
    if (!token || userRole !== 'admin') return

    try {
      const response = await fetch(
        `http://localhost:5000/api/admin/users/${userId}/role`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to update user role.')
        return
      }

      setAdminUsers((current) =>
        current.map((user) =>
          user.id === userId
            ? { ...user, role: data.user.role }
            : user
        )
      )
      setMessage('User role updated successfully.')
    } catch (error) {
      console.error('Role update error:', error)
      setMessage('Unable to update user role.')
    }
  }

  const handleAdminCourseStatus = async (
    courseId: number,
    status: 'approved' | 'rejected'
  ) => {
    if (!token || userRole !== 'admin') return

    try {
      const response = await fetch(
        `http://localhost:5000/api/admin/courses/${courseId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Unable to update course status.')
        return
      }

      setAdminPendingCourses((current) =>
        current.filter((course) => course.id !== courseId)
      )
      setMessage(
        status === 'approved'
          ? 'Course approved successfully.'
          : 'Course rejected successfully.'
      )
    } catch (error) {
      console.error('Course approval error:', error)
      setMessage('Unable to update course status.')
    }
  }

  return (
    <div className={`app ${darkMode ? 'dark-mode' : ''}`}>
      <style>{`
        .dark-mode {
          color-scheme: dark;
        }

        .dark-mode .navbar {
          background: #0f172a;
          border-bottom-color: #334155;
        }

        .dark-mode .navbar nav a {
          color: #cbd5e1;
        }

        .dark-mode .navbar nav a:hover {
          color: #60a5fa;
        }

        .dark-mode .hero,
        .dark-mode .features,
        .dark-mode .about {
          background: #0f172a;
          color: #e2e8f0;
        }

        .dark-mode .hero-card,
        .dark-mode .feature-card,
        .dark-mode .login-modal,
        .dark-mode .card,
        .dark-mode .course-card,
        .dark-mode .dashboard-card {
          background: #1e293b;
          color: #e2e8f0;
          border-color: #334155;
        }

        .dark-mode input,
        .dark-mode textarea,
        .dark-mode select {
          background: #0f172a;
          color: #e2e8f0;
          border-color: #475569;
        }

        .dark-mode input::placeholder,
        .dark-mode textarea::placeholder {
          color: #94a3b8;
        }

        .dark-mode .theme-toggle {
          background: #1e293b;
          color: #f8fafc;
          border-color: #475569;
        }

        .dark-mode .theme-toggle:hover {
          background: #334155;
        }

        .dark-mode .chat-box,
        .dark-mode .message-box {
          background: #1e293b;
          color: #e2e8f0;
          border-color: #334155;
        }

        .theme-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 40px;
          padding: 8px 12px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          background: #ffffff;
          color: #1e293b;
          cursor: pointer;
          font: inherit;
        }

        .theme-toggle:hover {
          background: #f1f5f9;
        }

        button:focus-visible,
        a:focus-visible,
        input:focus-visible,
        textarea:focus-visible,
        select:focus-visible {
          outline: 3px solid #60a5fa;
          outline-offset: 2px;
        }

        @media (max-width: 768px) {
          .theme-toggle-label {
            display: none;
          }

          .theme-toggle {
            width: 40px;
            padding: 8px;
          }
        }
      `}</style>

      <header className="navbar">

        <div className="logo">
          <span className="logo-icon">V</span>
          <span>VertexLearn AI</span>
        </div>

        <nav>
          <a href="#home">Home</a>
          <a href="#courses">Courses</a>
          <a href="#dashboard">Dashboard</a>
          {token && <a href="#analytics">Analytics</a>}
          {token && userRole === 'admin' && (
            <a
              href="#admin-panel"
              onClick={() => {
                void loadAdminPanel()
              }}
            >
              Admin Panel
            </a>
          )}
          <a href="#about">About</a>
        </nav>

        {token && (
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setNotificationOpen((current) => !current)
                if (!notificationOpen) {
                  void loadNotifications()
                }
              }}
            >
              🔔
              {unreadNotificationCount > 0 && (
                <span
                  style={{
                    marginLeft: '5px',
                    background: '#ef4444',
                    color: '#fff',
                    borderRadius: '999px',
                    padding: '2px 7px',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {notificationOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '48px',
                  right: 0,
                  width: '340px',
                  maxWidth: 'calc(100vw - 32px)',
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                  padding: '14px',
                  zIndex: 1000,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <strong>🔔 Notifications</strong>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => void handleMarkAllNotificationsRead()}
                    disabled={unreadNotificationCount === 0}
                  >
                    Mark all read
                  </button>
                </div>

                {notificationLoading ? (
                  <p>Loading notifications...</p>
                ) : notifications.length === 0 ? (
                  <p style={{ margin: 0 }}>No notifications yet.</p>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gap: '8px',
                      maxHeight: '360px',
                      overflowY: 'auto',
                    }}
                  >
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          background: notification.is_read ? '#f9fafb' : '#eef2ff',
                          border: '1px solid #e5e7eb',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '8px',
                          }}
                        >
                          <strong>{notification.title}</strong>
                          {!notification.is_read && (
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                color: '#4f46e5',
                              }}
                            >
                              NEW
                            </span>
                          )}
                        </div>

                        <p
                          style={{
                            margin: '6px 0',
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {notification.body}
                        </p>

                        <small style={{ color: '#6b7280' }}>
                          {new Date(notification.created_at).toLocaleString()}
                        </small>

                        {!notification.is_read && (
                          <div style={{ marginTop: '8px' }}>
                            <button
                              type="button"
                              className="secondary-btn"
                              onClick={() =>
                                void handleMarkNotificationRead(notification.id)
                              }
                            >
                              Mark as read
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          className="theme-toggle"
          onClick={() => setDarkMode((current) => !current)}
          aria-label={
            darkMode
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          <span aria-hidden="true">
            {darkMode ? '☀️' : '🌙'}
          </span>
          <span className="theme-toggle-label">
            {darkMode ? 'Light' : 'Dark'}
          </span>
        </button>

        {token ? (
          <button
            type="button"
            className="login-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        ) : (
          <button
            type="button"
            className="login-btn"
            onClick={() => setShowLogin(true)}
          >
            Login
          </button>
        )}

      </header>

      <main>

        {!selectedCourse ? (
          <>

            <section
              id="home"
              className="hero-section"
            >

              <div className="hero-content">

                <p className="tag">
                  AI-POWERED LEARNING PLATFORM
                </p>

                <h1>
                  Learn Smarter with
                  <span> VertexLearn AI</span>
                </h1>

                <p className="hero-text">
                  Learn, practice and grow with personalized
                  AI-powered learning experiences.
                </p>

                <div className="hero-buttons">

                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() =>
                      document
                        .getElementById('courses')
                        ?.scrollIntoView({
                          behavior: 'smooth',
                        })
                    }
                  >
                    Explore Courses
                  </button>

                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() =>
                      document
                        .getElementById('ai-tutor')
                        ?.scrollIntoView({
                          behavior: 'smooth',
                        })
                    }
                  >
                    Ask AI Tutor
                  </button>

                </div>

              </div>

              <div className="hero-card">

                <div className="ai-icon">✦</div>

                <h2>AI Tutor</h2>

                <p>
                  Ask questions and get help with your courses.
                </p>

                <div
                  id="ai-tutor"
                  className="chat-box"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span>🤖</span>
                    <p style={{ margin: 0 }}>
                      Ask a question about the course material.
                    </p>
                  </div>

                  <textarea
                    value={aiQuestion}
                    onChange={(event) => setAiQuestion(event.target.value)}
                    placeholder="Example: What is Full Stack Development?"
                    rows={3}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                  />

                  <div
                    style={{
                      display: 'flex',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={handleAskAITutor}
                      disabled={aiLoading || aiStudyLoading}
                    >
                      {aiLoading ? 'Preparing...' : 'Ask AI Tutor'}
                    </button>

                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={handleGenerateStudySummary}
                      disabled={aiLoading || aiStudyLoading}
                    >
                      {aiStudyLoading
                        ? 'Preparing Notes...'
                        : '📚 Study Summary'}
                    </button>
                  </div>

                  {aiAnswer && (
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '14px',
                        borderRadius: '8px',
                        background: '#f5f7ff',
                        border: '1px solid rgba(0,0,0,0.08)',
                        whiteSpace: 'pre-wrap',
                        textAlign: 'left',
                        maxHeight: '260px',
                        overflowY: 'auto',
                      }}
                    >
                      {aiAnswer}
                    </div>
                  )}

                  {aiStudySummary && (
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '16px',
                        borderRadius: '8px',
                        background: '#fffaf0',
                        border: '1px solid rgba(0,0,0,0.08)',
                        whiteSpace: 'pre-wrap',
                        textAlign: 'left',
                        maxHeight: '300px',
                        overflowY: 'auto',
                      }}
                    >
                      {aiStudySummary}
                    </div>
                  )}
                </div>

              </div>

            </section>

            <section
              id="courses"
              className="features"
            >

              <h2>Available Courses</h2>

              <p className="section-text">
                Explore courses available on VertexLearn AI.
              </p>

              {message && (
                <p className="message">
                  {message}
                </p>
              )}

              {loading ? (
                <p className="section-text">
                  Loading courses...
                </p>
              ) : courses.length === 0 ? (
                <p className="section-text">
                  No courses available yet.
                </p>
              ) : (
                <div className="feature-grid">

                  {courses.map((course) => (

                    <div
                      className="feature-card"
                      key={course.id}
                    >

                      <div className="feature-icon">
                        📚
                      </div>

                      <h3>
                        {course.title}
                      </h3>

                      <p>
                        {course.description}
                      </p>

                      <small>
                        Instructor: {course.instructor_name}
                      </small>

                      <div className="course-action">

                        {userRole === 'instructor' ? (

                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() =>
                              handleOpenCourse(course.id)
                            }
                          >
                            👨‍🏫 Open Course
                          </button>

                        ) : isEnrolled(course.id) ? (

                          <>
                            <button
                              type="button"
                              className="primary-btn"
                              disabled
                            >
                              ✓ Enrolled
                            </button>

                            <button
                              type="button"
                              className="secondary-btn"
                              onClick={() =>
                                handleOpenCourse(course.id)
                              }
                            >
                              📖 Learn Course
                            </button>
                          </>

                        ) : (

                          <button
                            type="button"
                            className="primary-btn enroll-btn"
                            onClick={() =>
                              handleEnroll(course.id)
                            }
                          >
                            Enroll Now
                          </button>

                        )}

                      </div>

                    </div>

                  ))}

                </div>
              )}

            </section>
                    <section
              id="dashboard"
              className="about-section"
            >

              <h2>Student Dashboard</h2>

              <p className="section-text">
                Your enrolled courses
              </p>

              {!token ? (

                <div>

                  <p>
                    Login to view your enrolled courses.
                  </p>

                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setShowLogin(true)}
                  >
                    Login
                  </button>

                </div>

              ) : myCourses.length === 0 ? (

                <p>
                  You have not enrolled in any courses yet.
                </p>

              ) : (

                <div className="feature-grid">

                  {myCourses.map((course) => (

                    <div
                      className="feature-card"
                      key={course.id}
                    >

                      <div className="feature-icon">
                        🎓
                      </div>

                      <h3>
                        {course.title}
                      </h3>

                      <p>
                        {course.description}
                      </p>

                      <small>
                        Instructor: {course.instructor_name}
                      </small>

                      <p>
                        <strong>Status:</strong> Enrolled
                      </p>

                      <button
                        type="button"
                        className="primary-btn"
                        onClick={() =>
                          handleOpenCourse(course.id)
                        }
                      >
                        📖 Continue Learning
                      </button>

                    </div>

                  ))}

                </div>

              )}

            </section>

            {token && (
              <section
                id="analytics"
                className="about-section"
              >
                <h2>📊 Analytics Dashboard</h2>

                <p className="section-text">
                  Track learning progress and platform activity.
                </p>

                {analyticsLoading ? (
                  <p>Loading analytics...</p>
                ) : userRole === 'student' && studentAnalytics ? (
                  <>
                    <div
                      className="feature-grid"
                      style={{
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(180px, 1fr))',
                      }}
                    >
                      <div className="feature-card">
                        <div className="feature-icon">📚</div>
                        <h3>Enrolled Courses</h3>
                        <p>
                          {studentAnalytics.overview.enrolled_courses}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">✅</div>
                        <h3>Completed Lectures</h3>
                        <p>
                          {studentAnalytics.overview.completed_lectures}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">📝</div>
                        <h3>Notes</h3>
                        <p>{studentAnalytics.overview.total_notes}</p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">🔖</div>
                        <h3>Bookmarks</h3>
                        <p>{studentAnalytics.overview.total_bookmarks}</p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">🧠</div>
                        <h3>Quiz Attempts</h3>
                        <p>{studentAnalytics.quizzes.attempts}</p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">🎓</div>
                        <h3>Certificates</h3>
                        <p>
                          {studentAnalytics.overview.certificates_earned}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">🏅</div>
                        <h3>Badges</h3>
                        <p>{studentAnalytics.overview.badges_earned}</p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">🔥</div>
                        <h3>Current Streak</h3>
                        <p>
                          {studentAnalytics.streak.current_streak} day
                          {studentAnalytics.streak.current_streak === 1
                            ? ''
                            : 's'}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: '24px',
                        padding: '20px',
                        border: '1px solid rgba(0,0,0,0.12)',
                        borderRadius: '12px',
                        background: '#ffffff',
                      }}
                    >
                      <h3>📈 Course Progress</h3>

                      {studentAnalytics.courses.length === 0 ? (
                        <p>No enrolled course analytics available.</p>
                      ) : (
                        studentAnalytics.courses.map((course) => (
                          <div
                            key={course.id}
                            style={{
                              marginTop: '16px',
                              padding: '14px',
                              borderRadius: '10px',
                              background: '#f5f7ff',
                            }}
                          >
                            <strong>{course.title}</strong>
                            <p>
                              {course.completed_lectures} /{' '}
                              {course.total_lectures} lectures completed —{' '}
                              {course.completion_percentage}%
                            </p>

                            <div
                              style={{
                                height: '10px',
                                background: '#e5e7eb',
                                borderRadius: '999px',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${Math.min(
                                    Math.max(
                                      Number(course.completion_percentage) || 0,
                                      0
                                    ),
                                    100
                                  )}%`,
                                  height: '100%',
                                  background: '#4f46e5',
                                }}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: '20px',
                        padding: '20px',
                        border: '1px solid rgba(0,0,0,0.12)',
                        borderRadius: '12px',
                        background: '#ffffff',
                      }}
                    >
                      <h3>📊 Quiz & Assignment Performance</h3>
                      <p>
                        <strong>Quiz average:</strong>{' '}
                        {studentAnalytics.quizzes.average_percentage}%
                      </p>
                      <p>
                        <strong>Quiz score:</strong>{' '}
                        {studentAnalytics.quizzes.total_score} /{' '}
                        {studentAnalytics.quizzes.total_possible}
                      </p>
                      <p>
                        <strong>Assignments submitted:</strong>{' '}
                        {studentAnalytics.assignments.submitted}
                      </p>
                      <p>
                        <strong>Assignments graded:</strong>{' '}
                        {studentAnalytics.assignments.graded}
                      </p>
                      <p>
                        <strong>Average assignment score:</strong>{' '}
                        {studentAnalytics.assignments.average_score}
                      </p>
                      <p>
                        <strong>Longest streak:</strong>{' '}
                        {studentAnalytics.streak.longest_streak} day
                        {studentAnalytics.streak.longest_streak === 1
                          ? ''
                          : 's'}
                      </p>
                    </div>
                  </>
                ) : userRole === 'instructor' && instructorAnalytics ? (
                  <>
                    <div
                      className="feature-grid"
                      style={{
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(180px, 1fr))',
                      }}
                    >
                      <div className="feature-card">
                        <div className="feature-icon">📚</div>
                        <h3>Total Courses</h3>
                        <p>
                          {instructorAnalytics.overview.total_courses}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">👨‍🎓</div>
                        <h3>Enrollments</h3>
                        <p>
                          {instructorAnalytics.overview.total_enrollments}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">📋</div>
                        <h3>Assignments</h3>
                        <p>
                          {instructorAnalytics.overview.total_assignments}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">🧠</div>
                        <h3>Quizzes</h3>
                        <p>
                          {instructorAnalytics.overview.total_quizzes}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">📝</div>
                        <h3>Quiz Attempts</h3>
                        <p>
                          {instructorAnalytics.overview.quiz_attempts}
                        </p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">📤</div>
                        <h3>Submissions</h3>
                        <p>
                          {instructorAnalytics.grading.total_submissions}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: '24px',
                        padding: '20px',
                        border: '1px solid rgba(0,0,0,0.12)',
                        borderRadius: '12px',
                        background: '#ffffff',
                      }}
                    >
                      <h3>📚 Course Analytics</h3>

                      {instructorAnalytics.courses.length === 0 ? (
                        <p>No course analytics available.</p>
                      ) : (
                        instructorAnalytics.courses.map((course) => (
                          <div
                            key={course.id}
                            style={{
                              marginTop: '16px',
                              padding: '14px',
                              borderRadius: '10px',
                              background: '#f5f7ff',
                            }}
                          >
                            <strong>{course.title}</strong>
                            <p>
                              Enrolled students:{' '}
                              {course.enrolled_students}
                            </p>
                            <p>
                              Total lectures: {course.total_lectures}
                            </p>
                            <p>
                              Completed lecture records:{' '}
                              {course.completed_lecture_records}
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: '20px',
                        padding: '20px',
                        border: '1px solid rgba(0,0,0,0.12)',
                        borderRadius: '12px',
                        background: '#ffffff',
                      }}
                    >
                      <h3>👨‍🏫 Grading Overview</h3>
                      <p>
                        <strong>Total submissions:</strong>{' '}
                        {instructorAnalytics.grading.total_submissions}
                      </p>
                      <p>
                        <strong>Graded submissions:</strong>{' '}
                        {instructorAnalytics.grading.graded_submissions}
                      </p>
                      <p>
                        <strong>Average score:</strong>{' '}
                        {instructorAnalytics.grading.average_score}
                      </p>
                    </div>
                  </>
                ) : (
                  <p>No analytics available yet.</p>
                )}
              </section>
            )}

            {token && userRole === 'admin' && (
              <section
                id="admin-panel"
                className="about-section"
              >
                <h2>Admin Panel</h2>

                <p className="section-text">
                  Manage users, roles, and course approval requests.
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    marginBottom: '24px',
                    flexWrap: 'wrap',
                  }}
                >
                  <strong>Platform Administration</strong>

                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      void loadAdminPanel()
                    }}
                    disabled={adminLoading}
                  >
                    {adminLoading ? 'Refreshing...' : '🔄 Refresh'}
                  </button>
                </div>

                {adminLoading ? (
                  <p className="section-text">Loading admin data...</p>
                ) : (
                  <>
                    <div className="feature-grid">
                      <div className="feature-card">
                        <div className="feature-icon">👥</div>
                        <h3>Users</h3>
                        <p>{adminUsers.length} registered users</p>
                      </div>

                      <div className="feature-card">
                        <div className="feature-icon">📚</div>
                        <h3>Pending Courses</h3>
                        <p>
                          {adminPendingCourses.length} course
                          {adminPendingCourses.length === 1 ? '' : 's'} awaiting review
                        </p>
                      </div>
                    </div>

                    {adminAnalytics && (
                      <div style={{ marginTop: '32px' }}>
                        <h3>📊 Platform Analytics</h3>
                        <div className="feature-grid" style={{ marginTop: '16px' }}>
                          <div className="feature-card">
                            <div className="feature-icon">👥</div>
                            <h3>Total Users</h3>
                            <p>{adminAnalytics.total_users}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">🎓</div>
                            <h3>Students</h3>
                            <p>{adminAnalytics.students}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">👨‍🏫</div>
                            <h3>Instructors</h3>
                            <p>{adminAnalytics.instructors}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">🛡️</div>
                            <h3>Admins</h3>
                            <p>{adminAnalytics.admins}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">📚</div>
                            <h3>Total Courses</h3>
                            <p>{adminAnalytics.total_courses}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">✅</div>
                            <h3>Approved</h3>
                            <p>{adminAnalytics.approved_courses}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">⏳</div>
                            <h3>Pending</h3>
                            <p>{adminAnalytics.pending_courses}</p>
                          </div>
                          <div className="feature-card">
                            <div className="feature-icon">❌</div>
                            <h3>Rejected</h3>
                            <p>{adminAnalytics.rejected_courses}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div style={{ marginTop: '32px' }}>
                      <h3>User Management</h3>

                      {adminUsers.length === 0 ? (
                        <p className="section-text">No users found.</p>
                      ) : (
                        <div style={{ overflowX: 'auto' }}>
                          <table
                            style={{
                              width: '100%',
                              borderCollapse: 'collapse',
                              marginTop: '16px',
                            }}
                          >
                            <thead>
                              <tr>
                                <th style={{ textAlign: 'left', padding: '10px' }}>
                                  Name
                                </th>
                                <th style={{ textAlign: 'left', padding: '10px' }}>
                                  Email
                                </th>
                                <th style={{ textAlign: 'left', padding: '10px' }}>
                                  Role
                                </th>
                                <th style={{ textAlign: 'left', padding: '10px' }}>
                                  Action
                                </th>
                              </tr>
                            </thead>

                            <tbody>
                              {adminUsers.map((user) => (
                                <tr key={user.id}>
                                  <td style={{ padding: '10px' }}>{user.name}</td>
                                  <td style={{ padding: '10px' }}>{user.email}</td>
                                  <td style={{ padding: '10px' }}>{user.role}</td>
                                  <td style={{ padding: '10px' }}>
                                    <select
                                      value={user.role}
                                      onChange={(event) => {
                                        void handleAdminRoleChange(
                                          user.id,
                                          event.target.value
                                        )
                                      }}
                                    >
                                      <option value="student">student</option>
                                      <option value="instructor">instructor</option>
                                      <option value="admin">admin</option>
                                    </select>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: '40px' }}>
                      <h3>Course Approval Queue</h3>

                      {adminPendingCourses.length === 0 ? (
                        <p className="section-text">
                          No pending courses. All submitted courses are currently reviewed.
                        </p>
                      ) : (
                        <div className="feature-grid" style={{ marginTop: '16px' }}>
                          {adminPendingCourses.map((course) => (
                            <div className="feature-card" key={course.id}>
                              <div className="feature-icon">📖</div>

                              <h3>{course.title}</h3>

                              <p>{course.description}</p>

                              <small>
                                Instructor: {course.instructor_name}
                              </small>

                              <p style={{ marginTop: '10px' }}>
                                Status: <strong>{course.approval_status}</strong>
                              </p>

                              <div
                                className="course-action"
                                style={{
                                  display: 'flex',
                                  gap: '10px',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <button
                                  type="button"
                                  className="primary-btn"
                                  onClick={() => {
                                    void handleAdminCourseStatus(
                                      course.id,
                                      'approved'
                                    )
                                  }}
                                >
                                  ✓ Approve
                                </button>

                                <button
                                  type="button"
                                  className="secondary-btn"
                                  onClick={() => {
                                    void handleAdminCourseStatus(
                                      course.id,
                                      'rejected'
                                    )
                                  }}
                                >
                                  ✕ Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}

            <section
              id="about"
              className="about-section"
            >

              <h2>
                Built for better learning
              </h2>

              <p>
                VertexLearn AI combines a learning management
                system with an AI tutor to help students learn
                more effectively.
              </p>

            </section>

          </>

        ) : (

          <section className="learning-page">

            <button
              type="button"
              className="secondary-btn back-btn"
              onClick={handleBackToCourses}
            >
              ← Back to Courses
            </button>

            {learningLoading ? (

              <div className="learning-loading">
                <h2>Loading course...</h2>
                <p>Please wait.</p>
              </div>

            ) : learningData ? (

              <div className="learning-container">

                <div className="learning-header">

                  <p className="tag">
                    COURSE LEARNING
                  </p>

                  <h1>
                    {learningData.course.title}
                  </h1>

                  <p>
                    {learningData.course.description}
                  </p>

                </div>

                <div className="learning-layout">

                  <aside className="module-sidebar">

                    <h2>Course Content</h2>

                    {learningData.modules.length === 0 ? (

                      <p>
                        No modules available yet.
                      </p>

                    ) : (

                      learningData.modules.map((module) => (

                        <div
                          className="module-item"
                          key={module.id}
                        >

                          <h3>
                            {module.position}. {module.title}
                          </h3>

                          {module.description && (
                            <p>
                              {module.description}
                            </p>
                          )}

                          <div className="lecture-list">

                            {module.lectures.map(
                              (lecture) => {

                                const progress =
                                  getLectureProgress(
                                    lecture.id
                                  )

                                return (

                                  <button
                                    type="button"
                                    key={lecture.id}
                                    className={
                                      selectedLecture?.id ===
                                      lecture.id
                                        ? 'lecture-btn active'
                                        : 'lecture-btn'
                                    }
                                    onClick={() =>
                                      handleSelectLecture(
                                        lecture
                                      )
                                    }
                                  >

                                    <span>
                                      {progress?.completed
                                        ? '✓'
                                        : '▶'}
                                    </span>

                                    <span>
                                      {lecture.position}.{' '}
                                      {lecture.title}
                                    </span>

                                    <small>
                                      {formatDuration(
                                        lecture.duration_seconds
                                      )}
                                    </small>

                                  </button>

                                )
                              }
                            )}

                          </div>

                        </div>

                      ))

                    )}

                  </aside>

                  <div className="lecture-content">

                    {selectedLecture ? (

                      <>

                        <div className="video-container">

                          {selectedLecture.video_file_url ? (

                            <video
                              controls
                              width="100%"
                              src={`http://localhost:5000${selectedLecture.video_file_url}`}
                              title={selectedLecture.title}
                            >
                              Your browser does not support video playback.
                            </video>

                          ) : selectedLecture.video_url ? (

                            <iframe
                              src={
                                selectedLecture.video_url
                              }
                              title={
                                selectedLecture.title
                              }
                              allowFullScreen
                            />

                          ) : (

                            <div className="video-placeholder">

                              <div>🎥</div>

                              <h3>
                                Video coming soon
                              </h3>

                              <p>
                                This lecture does not have
                                a video yet.
                              </p>

                            </div>

                          )}

                        </div>

                        <div className="lecture-info">

                          <p className="tag">
                            LECTURE
                          </p>

                          <h2>
                            {selectedLecture.title}
                          </h2>

                          <p>
                            {selectedLecture.description}
                          </p>

                          <div className="lecture-meta">
                            ⏱️ Duration:{' '}
                            {formatDuration(
                              selectedLecture.duration_seconds
                            )}
                          </div>

                          {getLectureProgress(
                            selectedLecture.id
                          ) && (

                            <div className="progress-info">

                              <p>
                                <strong>
                                  Progress:
                                </strong>{' '}

                                {Math.round(
                                  (getLectureProgress(
                                    selectedLecture.id
                                  )!.watched_seconds /
                                    Math.max(
                                      selectedLecture.duration_seconds,
                                      1
                                    )) *
                                    100
                                )}% watched
                              </p>

                              {getLectureProgress(
                                selectedLecture.id
                              )!.completed && (

                                <p>
                                  ✅ Lecture completed
                                </p>

                              )}

                            </div>

                          )}

                          <button
                            type="button"
                            className="primary-btn"
                            onClick={
                              handleMarkLectureComplete
                            }
                            disabled={
                              progressLoading ||
                              getLectureProgress(
                                selectedLecture.id
                              )?.completed === true
                            }
                          >
                            {getLectureProgress(
                              selectedLecture.id
                            )?.completed
                              ? '✓ Lecture Completed'
                              : '✓ Mark Lecture Complete'}
                          </button>

                          <div className="learning-tools">
                            <h3>📝 Notes & 🔖 Bookmarks</h3>

                            <div className="note-form">
                              <label>
                                Timestamp (seconds)
                                <input
                                  type="number"
                                  min="0"
                                  value={noteTimestamp}
                                  onChange={(event) =>
                                    setNoteTimestamp(
                                      Number(event.target.value) || 0
                                    )
                                  }
                                />
                              </label>

                              <textarea
                                placeholder="Write a note about this lecture..."
                                value={noteText}
                                onChange={(event) =>
                                  setNoteText(event.target.value)
                                }
                                rows={4}
                              />

                              <div className="learning-tool-buttons">
                                <button
                                  type="button"
                                  className="primary-btn"
                                  onClick={handleAddNote}
                                  disabled={notesLoading || !noteText.trim()}
                                >
                                  📝 Save Note
                                </button>

                                <button
                                  type="button"
                                  className="secondary-btn"
                                  onClick={handleAddBookmark}
                                  disabled={bookmarkLoading}
                                >
                                  🔖 Bookmark Timestamp
                                </button>
                              </div>
                            </div>

                            <div className="saved-notes">
                              <h4>Saved Notes</h4>

                              {notesLoading ? (
                                <p>Loading notes...</p>
                              ) : notes.length === 0 ? (
                                <p>No notes yet.</p>
                              ) : (
                                notes.map((note) => (
                                  <div className="saved-item" key={note.id}>
                                    <div>
                                      <strong>
                                        ⏱️ {note.timestamp_seconds}s
                                      </strong>
                                      <p>{note.content}</p>
                                    </div>

                                    <button
                                      type="button"
                                      className="secondary-btn"
                                      onClick={() =>
                                        handleDeleteNote(note.id)
                                      }
                                    >
                                      Delete
                                    </button>
                                  </div>
                                ))
                              )}
                            </div>

                            <div className="saved-bookmarks">
                              <h4>Saved Bookmarks</h4>

                              {bookmarks.length === 0 ? (
                                <p>No bookmarks yet.</p>
                              ) : (
                                bookmarks.map((bookmark) => (
                                  <div
                                    className="saved-item"
                                    key={bookmark.id}
                                  >
                                    <strong>
                                      🔖 {bookmark.timestamp_seconds}s
                                    </strong>

                                    <button
                                      type="button"
                                      className="secondary-btn"
                                      onClick={() =>
                                        handleDeleteBookmark(bookmark.id)
                                      }
                                    >
                                      Delete
                                    </button>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <div className="assignments-section">
                            <h3>📚 Assignments</h3>

                            {assignmentsLoading ? (
                              <p>Loading assignments...</p>
                            ) : assignments.length === 0 ? (
                              <p>No assignments available yet.</p>
                            ) : (
                              <div className="assignment-list">
                                {assignments.map((assignment) => {
                                  const submissions =
                                    instructorSubmissions[assignment.id] || []

                                  return (
                                    <div
                                      className="saved-item"
                                      key={assignment.id}
                                    >
                                      <div style={{ width: '100%' }}>
                                        <h4>{assignment.title}</h4>

                                        {assignment.description && (
                                          <p>{assignment.description}</p>
                                        )}

                                        <p>
                                          <strong>Maximum Score:</strong>{' '}
                                          {assignment.max_score}
                                        </p>

                                        {assignment.due_date && (
                                          <p>
                                            <strong>Due:</strong>{' '}
                                            {new Date(
                                              assignment.due_date
                                            ).toLocaleString()}
                                          </p>
                                        )}

                                        {userRole === 'instructor' ? (
                                          <div
                                            style={{
                                              marginTop: '16px',
                                              display: 'grid',
                                              gap: '12px',
                                            }}
                                          >
                                            <h4>👨‍🏫 Student Submissions</h4>

                                            {submissions.length === 0 ? (
                                              <p>No student submissions yet.</p>
                                            ) : (
                                              submissions.map((item) => (
                                                <div
                                                  key={item.id}
                                                  style={{
                                                    padding: '14px',
                                                    border: '1px solid rgba(0,0,0,0.12)',
                                                    borderRadius: '10px',
                                                  }}
                                                >
                                                  <p>
                                                    <strong>Student ID:</strong>{' '}
                                                    {item.student_id}
                                                  </p>

                                                  {item.student_name && (
                                                    <p>
                                                      <strong>Name:</strong>{' '}
                                                      {item.student_name}
                                                    </p>
                                                  )}

                                                  {item.student_email && (
                                                    <p>
                                                      <strong>Email:</strong>{' '}
                                                      {item.student_email}
                                                    </p>
                                                  )}

                                                  <p>
                                                    <strong>Submitted:</strong>{' '}
                                                    {new Date(
                                                      item.submitted_at
                                                    ).toLocaleString()}
                                                  </p>

                                                  {item.submission_url && (
                                                    <p>
                                                      <strong>URL:</strong>{' '}
                                                      <a
                                                        href={item.submission_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                      >
                                                        {item.submission_url}
                                                      </a>
                                                    </p>
                                                  )}

                                                  {item.submission_text && (
                                                    <p>
                                                      <strong>Submission:</strong>{' '}
                                                      {item.submission_text}
                                                    </p>
                                                  )}

                                                  {item.score !== null ? (
                                                    <div
                                                      style={{
                                                        marginTop: '10px',
                                                        padding: '10px',
                                                        borderRadius: '8px',
                                                        background:
                                                          'rgba(34, 197, 94, 0.08)',
                                                      }}
                                                    >
                                                      <p>
                                                        <strong>✅ Graded:</strong>{' '}
                                                        {item.score} /{' '}
                                                        {assignment.max_score}
                                                      </p>

                                                      {item.feedback && (
                                                        <p>
                                                          <strong>Feedback:</strong>{' '}
                                                          {item.feedback}
                                                        </p>
                                                      )}
                                                    </div>
                                                  ) : (
                                                    <div
                                                      style={{
                                                        marginTop: '12px',
                                                        display: 'grid',
                                                        gap: '8px',
                                                      }}
                                                    >
                                                      <input
                                                        type="number"
                                                        min="0"
                                                        max={assignment.max_score}
                                                        placeholder={`Score (0-${assignment.max_score})`}
                                                        value={
                                                          gradingScores[item.id] || ''
                                                        }
                                                        onChange={(event) =>
                                                          setGradingScores(
                                                            (current) => ({
                                                              ...current,
                                                              [item.id]:
                                                                event.target.value,
                                                            })
                                                          )
                                                        }
                                                      />

                                                      <textarea
                                                        placeholder="Feedback for the student..."
                                                        rows={3}
                                                        value={
                                                          gradingFeedback[item.id] || ''
                                                        }
                                                        onChange={(event) =>
                                                          setGradingFeedback(
                                                            (current) => ({
                                                              ...current,
                                                              [item.id]:
                                                                event.target.value,
                                                            })
                                                          )
                                                        }
                                                      />

                                                      <button
                                                        type="button"
                                                        className="primary-btn"
                                                        onClick={() =>
                                                          handleGradeSubmission(
                                                            item.id,
                                                            assignment.max_score
                                                          )
                                                        }
                                                        disabled={
                                                          gradingSubmissionId ===
                                                          item.id
                                                        }
                                                      >
                                                        {gradingSubmissionId ===
                                                        item.id
                                                          ? 'Grading...'
                                                          : '✅ Grade Submission'}
                                                      </button>
                                                    </div>
                                                  )}
                                                </div>
                                              ))
                                            )}
                                          </div>
                                        ) : (
                                          <div
                                            style={{
                                              marginTop: '16px',
                                              display: 'grid',
                                              gap: '10px',
                                            }}
                                          >
                                            {studentSubmissions[assignment.id] ? (
                                            <div
                                              style={{
                                                padding: '14px',
                                                borderRadius: '10px',
                                                background:
                                                  studentSubmissions[assignment.id]?.score !== null &&
                                                  studentSubmissions[assignment.id]?.score !== undefined
                                                    ? '#ecfdf5'
                                                    : '#fff7ed',
                                                border:
                                                  studentSubmissions[assignment.id]?.score !== null &&
                                                  studentSubmissions[assignment.id]?.score !== undefined
                                                    ? '1px solid #a7f3d0'
                                                    : '1px solid #fed7aa',
                                              }}
                                            >
                                              <h4>📤 Assignment Submitted</h4>
                                              <p>
                                                <strong>Submitted:</strong> 
                                                {new Date(
                                                  studentSubmissions[assignment.id]!.submitted_at
                                                ).toLocaleString()}
                                              </p>
                                              {studentSubmissions[assignment.id]?.submission_url && (
                                                <p>
                                                  <strong>Submission URL:</strong> 
                                                  <a
                                                    href={studentSubmissions[assignment.id]!.submission_url!}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                  >
                                                    Open Submission
                                                  </a>
                                                </p>
                                              )}
                                              {studentSubmissions[assignment.id]?.submission_text && (
                                                <p>
                                                  <strong>Submission:</strong> 
                                                  {studentSubmissions[assignment.id]!.submission_text}
                                                </p>
                                              )}
                                              {studentSubmissions[assignment.id]?.score !== null &&
                                              studentSubmissions[assignment.id]?.score !== undefined ? (
                                                <>
                                                  <p>
                                                    <strong>Grade:</strong> 
                                                    {studentSubmissions[assignment.id]!.score} / {assignment.max_score}
                                                  </p>
                                                  {studentSubmissions[assignment.id]?.feedback && (
                                                    <p>
                                                      <strong>Feedback:</strong> 
                                                      {studentSubmissions[assignment.id]!.feedback}
                                                    </p>
                                                  )}
                                                  {studentSubmissions[assignment.id]?.graded_at && (
                                                    <p>
                                                      <strong>Graded:</strong> 
                                                      {new Date(
                                                        studentSubmissions[assignment.id]!.graded_at!
                                                      ).toLocaleString()}
                                                    </p>
                                                  )}
                                                </>
                                              ) : (
                                                <p><strong>Status:</strong> Awaiting instructor grading</p>
                                              )}
                                            </div>
                                          ) : null}

                                          <div
                                            style={{
                                              display: 'grid',
                                              gap: '10px',
                                            }}
                                          >
                                            <h4>📝 Submit Assignment</h4>
                                            <input
                                              type="url"
                                              placeholder="Submission URL (GitHub, Google Drive, etc.)"
                                              value={submissionUrl}
                                              onChange={(event) => setSubmissionUrl(event.target.value)}
                                            />
                                            <textarea
                                              placeholder="Or write your submission here..."
                                              value={submissionText}
                                              onChange={(event) => setSubmissionText(event.target.value)}
                                              rows={4}
                                            />
                                            <button
                                              type="button"
                                              className="primary-btn"
                                              onClick={() => handleSubmitAssignment(assignment.id)}
                                              disabled={submittingAssignmentId === assignment.id}
                                            >
                                              {submittingAssignmentId === assignment.id
                                                ? 'Submitting...'
                                                : '📤 Submit Assignment'}
                                            </button>
                                          </div>
                                          </div>
                                          )}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>

                          {userRole === 'student' && (
                            <div
                              className="assignments-section"
                              style={{
                                marginTop: '24px',
                                padding: '20px',
                                border: '1px solid rgba(0,0,0,0.12)',
                                borderRadius: '12px',
                                background: '#ffffff',
                              }}
                            >
                              <h3>🎓 Certificates & Achievements</h3>

                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns:
                                    'repeat(auto-fit, minmax(180px, 1fr))',
                                  gap: '12px',
                                  marginBottom: '18px',
                                }}
                              >
                                <div
                                  style={{
                                    padding: '14px',
                                    borderRadius: '10px',
                                    background: '#f5f7ff',
                                  }}
                                >
                                  <strong>🔥 Current Streak</strong>
                                  <div style={{ fontSize: '24px', marginTop: '6px' }}>
                                    {streak.current_streak} day
                                    {streak.current_streak === 1 ? '' : 's'}
                                  </div>
                                </div>

                                <div
                                  style={{
                                    padding: '14px',
                                    borderRadius: '10px',
                                    background: '#f5f7ff',
                                  }}
                                >
                                  <strong>🏆 Longest Streak</strong>
                                  <div style={{ fontSize: '24px', marginTop: '6px' }}>
                                    {streak.longest_streak} day
                                    {streak.longest_streak === 1 ? '' : 's'}
                                  </div>
                                </div>

                                <div
                                  style={{
                                    padding: '14px',
                                    borderRadius: '10px',
                                    background: '#f5f7ff',
                                  }}
                                >
                                  <strong>🏅 Badges</strong>
                                  <div style={{ fontSize: '24px', marginTop: '6px' }}>
                                    {badges.length}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="primary-btn"
                                onClick={handleGenerateCertificate}
                                disabled={certificateGenerating}
                              >
                                {certificateGenerating
                                  ? 'Generating...'
                                  : '🎓 Generate Certificate'}
                              </button>

                              <div style={{ marginTop: '20px' }}>
                                <h4>📜 My Certificates</h4>

                                {certificateLoading ? (
                                  <p>Loading certificates...</p>
                                ) : certificates.length === 0 ? (
                                  <p>
                                    No certificates yet. Complete all lectures
                                    in the course and generate your certificate.
                                  </p>
                                ) : (
                                  certificates.map((certificate) => (
                                    <div
                                      className="saved-item"
                                      key={certificate.id}
                                    >
                                      <div>
                                        <strong>
                                          🎓 {certificate.course_title}
                                        </strong>
                                        <p>
                                          Certificate Code:{' '}
                                          {certificate.certificate_code}
                                        </p>
                                        <small>
                                          Issued:{' '}
                                          {new Date(
                                            certificate.issued_at
                                          ).toLocaleString()}
                                        </small>
                                      </div>

                                      <button
                                        type="button"
                                        className="secondary-btn"
                                        onClick={() =>
                                          handleOpenCertificate(certificate.id)
                                        }
                                      >
                                        📥 Download PDF
                                      </button>
                                    </div>
                                  ))
                                )}
                              </div>

                              <div style={{ marginTop: '20px' }}>
                                <h4>🏅 My Badges</h4>

                                {badges.length === 0 ? (
                                  <p>No badges earned yet.</p>
                                ) : (
                                  <div
                                    style={{
                                      display: 'grid',
                                      gap: '10px',
                                    }}
                                  >
                                    {badges.map((badge) => (
                                      <div
                                        key={badge.id}
                                        style={{
                                          padding: '12px',
                                          border: '1px solid rgba(0,0,0,0.1)',
                                          borderRadius: '10px',
                                        }}
                                      >
                                        <strong>🏅 {badge.name}</strong>
                                        <p>{badge.description}</p>
                                        <small>
                                          Awarded:{' '}
                                          {new Date(
                                            badge.awarded_at
                                          ).toLocaleString()}
                                        </small>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="assignments-section">
                            <h3>🧠 Quizzes</h3>

                            {quizzesLoading ? (
                              <p>Loading quizzes...</p>
                            ) : quizzes.length === 0 ? (
                              <p>No quizzes available yet.</p>
                            ) : (
                              <div className="assignment-list">
                                {quizzes.map((quiz) => (
                                  <div className="saved-item" key={quiz.id}>
                                    <div style={{ width: '100%' }}>
                                      <h4>{quiz.title}</h4>

                                      {quiz.description && (
                                        <p>{quiz.description}</p>
                                      )}

                                      <p>
                                        <strong>Questions:</strong>{' '}
                                        {quiz.question_count ?? '—'}
                                      </p>

                                      <button
                                        type="button"
                                        className="secondary-btn"
                                        onClick={() =>
                                          loadQuiz(
                                            quiz.id,
                                            userRole === 'instructor'
                                          )
                                        }
                                      >
                                        {userRole === 'instructor'
                                          ? '👨‍🏫 Manage Quiz'
                                          : '📝 Take Quiz'}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {userRole === 'instructor' && (
                              <div
                                style={{
                                  marginTop: '20px',
                                  padding: '20px',
                                  border: '1px solid rgba(0,0,0,0.15)',
                                  borderRadius: '12px',
                                  display: 'grid',
                                  gap: '12px',
                                  background: '#ffffff',
                                }}
                              >
                                <h4 style={{ margin: 0 }}>➕ Create New Quiz</h4>

                                <input
                                  type="text"
                                  placeholder="Enter quiz title"
                                  value={quizTitle}
                                  onChange={(event) =>
                                    setQuizTitle(event.target.value)
                                  }
                                  style={{
                                    display: 'block',
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    padding: '12px',
                                    border: '1px solid #999',
                                    borderRadius: '8px',
                                    background: '#fff',
                                    color: '#111',
                                    fontSize: '16px',
                                  }}
                                />

                                <textarea
                                  placeholder="Enter quiz description (optional)"
                                  rows={3}
                                  value={quizDescription}
                                  onChange={(event) =>
                                    setQuizDescription(event.target.value)
                                  }
                                  style={{
                                    display: 'block',
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    padding: '12px',
                                    border: '1px solid #999',
                                    borderRadius: '8px',
                                    background: '#fff',
                                    color: '#111',
                                    fontSize: '16px',
                                    resize: 'vertical',
                                  }}
                                />

                                <button
                                  type="button"
                                  className="primary-btn"
                                  onClick={handleCreateQuiz}
                                  disabled={creatingQuiz}
                                  style={{
                                    cursor: creatingQuiz ? 'wait' : 'pointer',
                                    opacity: creatingQuiz ? 0.7 : 1,
                                  }}
                                >
                                  {creatingQuiz
                                    ? 'Creating...'
                                    : '📝 Create Quiz'}
                                </button>

                                {!quizTitle.trim() && !creatingQuiz && (
                                  <small style={{ color: '#666' }}>
                                    Enter a quiz title, then click Create Quiz.
                                  </small>
                                )}
                              </div>
                            )}

                            {quizLoading && (
                              <p style={{ marginTop: '16px' }}>
                                Loading quiz...
                              </p>
                            )}

                            {selectedQuiz && !quizLoading && (
                              <div
                                style={{
                                  marginTop: '20px',
                                  padding: '18px',
                                  border: '1px solid rgba(0,0,0,0.12)',
                                  borderRadius: '12px',
                                  display: 'grid',
                                  gap: '14px',
                                }}
                              >
                                <div>
                                  <h3>{selectedQuiz.title}</h3>
                                  {selectedQuiz.description && (
                                    <p>{selectedQuiz.description}</p>
                                  )}
                                </div>

                                {userRole === 'instructor' ? (
                                  <>
                                    <div
                                      style={{
                                        padding: '14px',
                                        borderRadius: '10px',
                                        background:
                                          'rgba(59, 130, 246, 0.06)',
                                        display: 'grid',
                                        gap: '10px',
                                      }}
                                    >
                                      <h4>➕ Add MCQ Question</h4>

                                      <textarea
                                        placeholder="Question"
                                        rows={3}
                                        value={questionText}
                                        onChange={(event) =>
                                          setQuestionText(event.target.value)
                                        }
                                      />

                                      <input
                                        type="text"
                                        placeholder="Option A"
                                        value={optionA}
                                        onChange={(event) =>
                                          setOptionA(event.target.value)
                                        }
                                      />

                                      <input
                                        type="text"
                                        placeholder="Option B"
                                        value={optionB}
                                        onChange={(event) =>
                                          setOptionB(event.target.value)
                                        }
                                      />

                                      <input
                                        type="text"
                                        placeholder="Option C"
                                        value={optionC}
                                        onChange={(event) =>
                                          setOptionC(event.target.value)
                                        }
                                      />

                                      <input
                                        type="text"
                                        placeholder="Option D"
                                        value={optionD}
                                        onChange={(event) =>
                                          setOptionD(event.target.value)
                                        }
                                      />

                                      <label>
                                        Correct option
                                        <select
                                          value={correctOption}
                                          onChange={(event) =>
                                            setCorrectOption(event.target.value)
                                          }
                                        >
                                          <option value="A">A</option>
                                          <option value="B">B</option>
                                          <option value="C">C</option>
                                          <option value="D">D</option>
                                        </select>
                                      </label>

                                      <label>
                                        Marks
                                        <input
                                          type="number"
                                          min="1"
                                          step="1"
                                          value={questionMarks}
                                          onChange={(event) =>
                                            setQuestionMarks(event.target.value)
                                          }
                                        />
                                      </label>

                                      <button
                                        type="button"
                                        className="primary-btn"
                                        onClick={handleAddQuizQuestion}
                                        disabled={addingQuestion}
                                      >
                                        {addingQuestion
                                          ? 'Adding...'
                                          : '➕ Add Question'}
                                      </button>
                                    </div>

                                    <div>
                                      <h4>📋 Quiz Questions</h4>

                                      {quizQuestions.length === 0 ? (
                                        <p>No questions added yet.</p>
                                      ) : (
                                        quizQuestions.map(
                                          (question, index) => (
                                            <div
                                              key={question.id}
                                              style={{
                                                marginTop: '12px',
                                                padding: '14px',
                                                border:
                                                  '1px solid rgba(0,0,0,0.12)',
                                                borderRadius: '10px',
                                              }}
                                            >
                                              <p>
                                                <strong>
                                                  {index + 1}.{' '}
                                                  {question.question}
                                                </strong>
                                              </p>
                                              <p>A. {question.option_a}</p>
                                              <p>B. {question.option_b}</p>
                                              <p>C. {question.option_c}</p>
                                              <p>D. {question.option_d}</p>
                                              <p>
                                                <strong>
                                                  Correct:
                                                </strong>{' '}
                                                {question.correct_option}
                                                {' · '}
                                                <strong>Marks:</strong>{' '}
                                                {question.marks}
                                              </p>
                                            </div>
                                          )
                                        )
                                      )}
                                    </div>

                                    <div>
                                      <h4>📊 Student Quiz Attempts</h4>

                                      {quizAttempts.length === 0 ? (
                                        <p>No student attempts yet.</p>
                                      ) : (
                                        quizAttempts.map((attempt) => (
                                          <div
                                            key={attempt.id}
                                            style={{
                                              marginTop: '10px',
                                              padding: '12px',
                                              border:
                                                '1px solid rgba(0,0,0,0.12)',
                                              borderRadius: '10px',
                                            }}
                                          >
                                            <p>
                                              <strong>Student:</strong>{' '}
                                              {attempt.student_name ||
                                                attempt.student_id}
                                            </p>
                                            {attempt.student_email && (
                                              <p>
                                                <strong>Email:</strong>{' '}
                                                {attempt.student_email}
                                              </p>
                                            )}
                                            <p>
                                              <strong>Score:</strong>{' '}
                                              {attempt.score} /{' '}
                                              {attempt.total_marks}
                                            </p>
                                            <p>
                                              <strong>Submitted:</strong>{' '}
                                              {new Date(
                                                attempt.submitted_at
                                              ).toLocaleString()}
                                            </p>
                                          </div>
                                        ))
                                      )}
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    {quizResult ? (
                                      <div
                                        style={{
                                          padding: '18px',
                                          borderRadius: '12px',
                                          background:
                                            'rgba(34, 197, 94, 0.08)',
                                        }}
                                      >
                                        <h3>🎉 Quiz Result</h3>
                                        <p>
                                          <strong>Score:</strong>{' '}
                                          {quizResult.score} /{' '}
                                          {quizResult.total_marks}
                                        </p>
                                        <p>
                                          <strong>Percentage:</strong>{' '}
                                          {quizResult.total_marks
                                            ? Math.round(
                                                (quizResult.score /
                                                  quizResult.total_marks) *
                                                  100
                                              )
                                            : 0}
                                          %
                                        </p>
                                      </div>
                                    ) : quizQuestions.length === 0 ? (
                                      <p>
                                        This quiz has no questions yet.
                                      </p>
                                    ) : (
                                      <>
                                        {quizQuestions.map(
                                          (question, index) => (
                                            <div
                                              key={question.id}
                                              style={{
                                                padding: '14px',
                                                border:
                                                  '1px solid rgba(0,0,0,0.12)',
                                                borderRadius: '10px',
                                                display: 'grid',
                                                gap: '8px',
                                              }}
                                            >
                                              <p>
                                                <strong>
                                                  {index + 1}.{' '}
                                                  {question.question}
                                                </strong>{' '}
                                                ({question.marks} mark
                                                {question.marks === 1
                                                  ? ''
                                                  : 's'}
                                                )
                                              </p>

                                              {[
                                                ['A', question.option_a],
                                                ['B', question.option_b],
                                                ['C', question.option_c],
                                                ['D', question.option_d],
                                              ].map(([letter, text]) => (
                                                <label
                                                  key={letter}
                                                  style={{
                                                    display: 'flex',
                                                    gap: '8px',
                                                    alignItems: 'center',
                                                  }}
                                                >
                                                  <input
                                                    type="radio"
                                                    name={`quiz-question-${question.id}`}
                                                    value={letter}
                                                    checked={
                                                      quizAnswers[
                                                        question.id
                                                      ] === letter
                                                    }
                                                    onChange={(event) =>
                                                      setQuizAnswers(
                                                        (current) => ({
                                                          ...current,
                                                          [question.id]:
                                                            event.target.value,
                                                        })
                                                      )
                                                    }
                                                  />
                                                  <span>
                                                    {letter}. {text}
                                                  </span>
                                                </label>
                                              ))}
                                            </div>
                                          )
                                        )}

                                        <button
                                          type="button"
                                          className="primary-btn"
                                          onClick={handleSubmitQuiz}
                                          disabled={quizSubmitting}
                                        >
                                          {quizSubmitting
                                            ? 'Submitting...'
                                            : '🚀 Submit Quiz'}
                                        </button>
                                      </>
                                    )}

                                    {quizAttempts.length > 0 && (
                                      <div>
                                        <h4>📈 My Previous Attempts</h4>
                                        {quizAttempts.map((attempt) => (
                                          <p key={attempt.id}>
                                            {attempt.score} /{' '}
                                            {attempt.total_marks} —{' '}
                                            {new Date(
                                              attempt.submitted_at
                                            ).toLocaleString()}
                                          </p>
                                        ))}
                                      </div>
                                    )}
                                  </>
                                )}

                                <button
                                  type="button"
                                  className="secondary-btn"
                                  onClick={() => {
                                    setSelectedQuiz(null)
                                    setQuizQuestions([])
                                    setQuizAnswers({})
                                    setQuizAttempts([])
                                    setQuizResult(null)
                                  }}
                                >
                                  ← Close Quiz
                                </button>
                              </div>
                            )}
                          </div>

                        </div>

                      </>

                    ) : (

                      <div className="video-placeholder">

                        <div>📚</div>

                        <h2>
                          Select a lecture
                        </h2>

                        <p>
                          Choose a lecture from the
                          course content.
                        </p>

                      </div>

                    )}

                  </div>

                </div>

              </div>

            ) : (

              <div className="learning-loading">

                <h2>
                  Unable to load course
                </h2>

              </div>

            )}

          <section
            className="about-section"
            style={{ marginTop: '24px' }}
          >
            <h2>📢 Announcements</h2>
            <p className="section-text">
              Important updates and course announcements.
            </p>

            {(userRole === 'instructor' || userRole === 'admin') && (
              <div
                style={{
                  padding: '20px',
                  border: '1px solid rgba(0,0,0,0.12)',
                  borderRadius: '12px',
                  background: '#ffffff',
                  marginTop: '16px',
                  marginBottom: '16px',
                }}
              >
                <h3>📣 Post an Announcement</h3>
                <textarea
                  value={announcementText}
                  onChange={(event) => setAnnouncementText(event.target.value)}
                  placeholder="Write an important course update..."
                  rows={4}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    resize: 'vertical',
                    marginBottom: '10px',
                  }}
                />
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => void handleCreateAnnouncement()}
                  disabled={announcementLoading}
                >
                  {announcementLoading ? 'Posting...' : 'Post Announcement'}
                </button>
              </div>
            )}

            <div
              style={{
                padding: '20px',
                border: '1px solid rgba(0,0,0,0.12)',
                borderRadius: '12px',
                background: '#ffffff',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '14px',
                }}
              >
                <h3 style={{ margin: 0 }}>📌 Latest Updates</h3>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => selectedCourse !== null && void loadAnnouncements(selectedCourse)}
                  disabled={announcementLoading}
                >
                  🔄 Refresh
                </button>
              </div>

              {announcements.length === 0 ? (
                <p>No announcements yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {announcements.map((announcement) => (
                    <div
                      key={announcement.id}
                      style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: '#f5f7ff',
                        border: '1px solid #e5e7eb',
                      }}
                    >
                      <p style={{ margin: '0 0 8px', whiteSpace: 'pre-wrap' }}>
                        {announcement.content}
                      </p>
                      <small style={{ color: '#6b7280' }}>
                        {announcement.posted_by_name ? `By ${announcement.posted_by_name} · ` : ''}
                        {new Date(announcement.created_at).toLocaleString()}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section
            className="about-section"
            style={{ marginTop: '24px' }}
          >
            <h2>💬 Discussion Forum</h2>
            <p className="section-text">
              Ask questions, share ideas, and discuss this course with other learners.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(260px, 1fr) minmax(320px, 1.5fr)',
                gap: '20px',
                marginTop: '20px',
              }}
            >
              <div
                style={{
                  padding: '20px',
                  border: '1px solid rgba(0,0,0,0.12)',
                  borderRadius: '12px',
                  background: '#ffffff',
                }}
              >
                <h3>🧵 Discussions</h3>

                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                  <input
                    type="text"
                    value={discussionTitle}
                    onChange={(event) => setDiscussionTitle(event.target.value)}
                    placeholder="Start a new discussion..."
                    style={{
                      flex: 1,
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                    }}
                  />
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => void handleCreateDiscussionThread()}
                  >
                    Post
                  </button>
                </div>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => selectedCourse !== null && void loadDiscussionThreads(selectedCourse)}
                  disabled={discussionLoading}
                  style={{ marginBottom: '14px' }}
                >
                  🔄 Refresh Discussions
                </button>

                {discussionThreads.length === 0 ? (
                  <p>No discussions yet. Start the first one!</p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {discussionThreads.map((thread) => (
                      <button
                        key={thread.id}
                        type="button"
                        onClick={() => loadDiscussionPosts(thread.id)}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          border:
                            selectedDiscussionThread === thread.id
                              ? '2px solid #4f46e5'
                              : '1px solid #e5e7eb',
                          borderRadius: '10px',
                          background:
                            selectedDiscussionThread === thread.id
                              ? '#f5f7ff'
                              : '#ffffff',
                          cursor: 'pointer',
                        }}
                      >
                        <strong>{thread.title}</strong>
                        <div
                          style={{
                            marginTop: '6px',
                            fontSize: '13px',
                            color: '#6b7280',
                          }}
                        >
                          By {thread.created_by_name} · {thread.post_count} replies
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  padding: '20px',
                  border: '1px solid rgba(0,0,0,0.12)',
                  borderRadius: '12px',
                  background: '#ffffff',
                }}
              >
                <h3>💭 Conversation</h3>

                {selectedDiscussionThread === null ? (
                  <p>Select a discussion to view replies.</p>
                ) : (
                  <>
                    <div
                      style={{
                        maxHeight: '360px',
                        overflowY: 'auto',
                        marginBottom: '16px',
                      }}
                    >
                      {discussionPosts.length === 0 ? (
                        <p>No replies yet. Be the first to reply!</p>
                      ) : (
                        discussionPosts.map((post) => (
                          <div
                            key={post.id}
                            style={{
                              padding: '12px',
                              marginBottom: '10px',
                              borderRadius: '10px',
                              background: '#f5f7ff',
                            }}
                          >
                            <strong>{post.user_name}</strong>
                            <p style={{ margin: '6px 0 0' }}>{post.content}</p>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '10px',
                                marginTop: '6px',
                              }}
                            >
                              <small style={{ color: '#6b7280' }}>
                                {new Date(post.created_at).toLocaleString()}
                              </small>
                              <button
                                type="button"
                                onMouseDown={(event) => { event.preventDefault(); event.stopPropagation(); void handleFlagDiscussionPost(post.id) }}
                                disabled={post.is_flagged}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  border: '1px solid #b91c1c',
                                  background: post.is_flagged ? '#f3f4f6' : '#fee2e2',
                                  cursor: post.is_flagged ? 'default' : 'pointer',
                                  color: post.is_flagged ? '#9ca3af' : '#b91c1c',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  pointerEvents: 'auto',
                                  position: 'relative',
                                  zIndex: 9999,
                                }}
                              >
                                {post.is_flagged ? '🚩 Flagged' : '🚩 Flag Post'}
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={discussionPostText}
                        onChange={(event) => setDiscussionPostText(event.target.value)}
                        placeholder="Write a reply..."
                        style={{
                          flex: 1,
                          padding: '10px',
                          border: '1px solid #d1d5db',
                          borderRadius: '8px',
                        }}
                      />
                      <button
                        type="button"
                        className="primary-btn"
                        onClick={handleCreateDiscussionPost}
                        disabled={discussionLoading}
                      >
                        Reply
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          </section>

        )}

      </main>

      {showLogin && (

        <div className="login-overlay">

          <div className="login-modal">

            <h2>
              Login to VertexLearn AI
            </h2>

            <form onSubmit={handleLogin}>

              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                required
              />

              <button
                type="submit"
                className="primary-btn"
                disabled={loginLoading}
              >
                {loginLoading
                  ? 'Logging in...'
                  : 'Login'}
              </button>

            </form>

            <button
              type="button"
              className="secondary-btn"
              onClick={() => setShowLogin(false)}
            >
              Cancel
            </button>

          </div>

        </div>

      )}

      <footer>

        <p>
          © 2026 VertexLearn AI. All rights reserved.
        </p>

      </footer>

    </div>
  )
}

export default App