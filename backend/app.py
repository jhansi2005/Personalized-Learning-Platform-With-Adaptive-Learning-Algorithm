"""
Personalized Learning Platform - Flask Backend
Main API server with all endpoints.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required, get_jwt_identity
)
from models import get_db, init_db
from adaptive_engine import (
    compute_mastery, bkt_update, recommend_difficulty,
    get_recommendations, generate_adaptive_quiz, chatbot_reply,
    estimate_ability
)
from seed_data import seed
import hashlib
import json
import os

app = Flask(__name__)
app.config['JWT_SECRET_KEY'] = 'adaptive-learning-secret-key-2025'
CORS(app)
jwt = JWTManager(app)


def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()


# ========================================
#  AUTH ENDPOINTS
# ========================================

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', 'student')

    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400

    if role not in ('student', 'instructor'):
        return jsonify({'error': 'Role must be student or instructor'}), 400

    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
            (name, email, hash_password(password), role)
        )
        conn.commit()
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        token = create_access_token(identity=json.dumps({'id': user['id'], 'role': role}))
        return jsonify({
            'token': token,
            'user': {'id': user['id'], 'name': user['name'], 'email': user['email'], 'role': user['role']}
        }), 201
    except Exception as e:
        if 'UNIQUE' in str(e):
            return jsonify({'error': 'Email already registered'}), 409
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()


@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()

    if not user or user['password'] != hash_password(password):
        return jsonify({'error': 'Invalid email or password'}), 401

    token = create_access_token(identity=json.dumps({'id': user['id'], 'role': user['role']}))
    return jsonify({
        'token': token,
        'user': {'id': user['id'], 'name': user['name'], 'email': user['email'], 'role': user['role']}
    })


def get_current_user():
    identity = json.loads(get_jwt_identity())
    return identity


# ========================================
#  COURSE ENDPOINTS
# ========================================

@app.route('/api/courses', methods=['GET'])
@jwt_required()
def get_courses():
    conn = get_db()
    courses = conn.execute("SELECT * FROM courses ORDER BY id").fetchall()
    result = []
    for c in courses:
        topic_count = conn.execute(
            "SELECT COUNT(*) as cnt FROM topics WHERE course_id = ?", (c['id'],)
        ).fetchone()['cnt']
        result.append({
            'id': c['id'], 'title': c['title'], 'description': c['description'],
            'icon': c['icon'], 'color': c['color'], 'topic_count': topic_count
        })
    conn.close()
    return jsonify(result)


@app.route('/api/topics/<int:course_id>', methods=['GET'])
@jwt_required()
def get_topics(course_id):
    user = get_current_user()
    conn = get_db()
    topics = conn.execute(
        "SELECT * FROM topics WHERE course_id = ? ORDER BY order_index", (course_id,)
    ).fetchall()

    result = []
    for t in topics:
        progress = conn.execute(
            "SELECT * FROM learning_progress WHERE user_id = ? AND topic_id = ?",
            (user['id'], t['id'])
        ).fetchone()

        lesson_count = conn.execute(
            "SELECT COUNT(*) as cnt FROM lessons WHERE topic_id = ?", (t['id'],)
        ).fetchone()['cnt']
        quiz_count = conn.execute(
            "SELECT COUNT(*) as cnt FROM quiz_questions WHERE topic_id = ?", (t['id'],)
        ).fetchone()['cnt']

        result.append({
            'id': t['id'], 'title': t['title'], 'description': t['description'],
            'lesson_count': lesson_count, 'quiz_count': quiz_count,
            'mastery_level': progress['mastery_level'] if progress else 0,
            'lessons_completed': progress['lessons_completed'] if progress else 0,
            'current_difficulty': progress['current_difficulty'] if progress else 1,
        })
    conn.close()
    return jsonify(result)


@app.route('/api/lessons/<int:topic_id>', methods=['GET'])
@jwt_required()
def get_lessons(topic_id):
    user = get_current_user()
    conn = get_db()
    lessons = conn.execute(
        "SELECT * FROM lessons WHERE topic_id = ? ORDER BY order_index", (topic_id,)
    ).fetchall()

    result = []
    for l in lessons:
        completed = conn.execute(
            "SELECT id FROM lesson_completions WHERE user_id = ? AND lesson_id = ?",
            (user['id'], l['id'])
        ).fetchone()
        result.append({
            'id': l['id'], 'title': l['title'], 'content': l['content'],
            'lesson_type': l['lesson_type'], 'difficulty': l['difficulty'],
            'duration_minutes': l['duration_minutes'],
            'completed': completed is not None
        })
    conn.close()
    return jsonify(result)


@app.route('/api/lessons/<int:lesson_id>/complete', methods=['POST'])
@jwt_required()
def complete_lesson(lesson_id):
    user = get_current_user()
    conn = get_db()
    try:
        conn.execute(
            "INSERT OR IGNORE INTO lesson_completions (user_id, lesson_id) VALUES (?, ?)",
            (user['id'], lesson_id)
        )
        # Update progress
        lesson = conn.execute("SELECT topic_id FROM lessons WHERE id = ?", (lesson_id,)).fetchone()
        if lesson:
            completed_count = conn.execute(
                """SELECT COUNT(*) as cnt FROM lesson_completions lc
                   JOIN lessons l ON lc.lesson_id = l.id
                   WHERE lc.user_id = ? AND l.topic_id = ?""",
                (user['id'], lesson['topic_id'])
            ).fetchone()['cnt']

            conn.execute(
                """INSERT INTO learning_progress (user_id, topic_id, lessons_completed)
                   VALUES (?, ?, ?)
                   ON CONFLICT(user_id, topic_id) DO UPDATE SET
                   lessons_completed = ?, last_accessed = CURRENT_TIMESTAMP""",
                (user['id'], lesson['topic_id'], completed_count, completed_count)
            )
        conn.commit()
        return jsonify({'success': True})
    finally:
        conn.close()


# ========================================
#  QUIZ ENDPOINTS
# ========================================

@app.route('/api/quiz/<int:topic_id>', methods=['GET'])
@jwt_required()
def get_quiz(topic_id):
    user = get_current_user()
    conn = get_db()

    # Get current mastery
    progress = conn.execute(
        "SELECT mastery_level FROM learning_progress WHERE user_id = ? AND topic_id = ?",
        (user['id'], topic_id)
    ).fetchone()
    mastery = progress['mastery_level'] if progress else 0.0

    # Get all questions for topic
    questions = conn.execute(
        "SELECT * FROM quiz_questions WHERE topic_id = ?", (topic_id,)
    ).fetchall()
    questions = [dict(q) for q in questions]
    conn.close()

    if not questions:
        return jsonify({'error': 'No questions available for this topic'}), 404

    # Use adaptive engine to select questions
    selected = generate_adaptive_quiz(questions, mastery, count=5)

    # Remove correct_answer from response
    quiz_questions = []
    for q in selected:
        quiz_questions.append({
            'id': q['id'], 'question': q['question'],
            'option_a': q['option_a'], 'option_b': q['option_b'],
            'option_c': q['option_c'], 'option_d': q['option_d'],
            'difficulty': q['difficulty']
        })

    return jsonify({
        'topic_id': topic_id,
        'current_mastery': mastery,
        'recommended_difficulty': recommend_difficulty(mastery),
        'questions': quiz_questions
    })


@app.route('/api/quiz/submit', methods=['POST'])
@jwt_required()
def submit_quiz():
    user = get_current_user()
    data = request.get_json()
    topic_id = data.get('topic_id')
    answers = data.get('answers', [])  # list of {question_id, selected_answer, time_spent}

    if not topic_id or not answers:
        return jsonify({'error': 'topic_id and answers are required'}), 400

    conn = get_db()
    correct_count = 0
    total = len(answers)
    responses_for_irt = []

    for ans in answers:
        question = conn.execute(
            "SELECT * FROM quiz_questions WHERE id = ?", (ans['question_id'],)
        ).fetchone()
        if not question:
            continue

        is_correct = 1 if ans.get('selected_answer', '').upper() == question['correct_answer'] else 0
        correct_count += is_correct

        conn.execute(
            """INSERT INTO quiz_responses (user_id, question_id, selected_answer, is_correct, time_spent_seconds)
               VALUES (?, ?, ?, ?, ?)""",
            (user['id'], ans['question_id'], ans.get('selected_answer', ''),
             is_correct, ans.get('time_spent', 0))
        )

        responses_for_irt.append({
            'correct': bool(is_correct),
            'difficulty': question['difficulty'],
            'discrimination': question['discrimination'],
            'guessing': question['guessing']
        })

    # Compute new mastery using BKT
    all_responses = conn.execute(
        """SELECT qr.is_correct FROM quiz_responses qr
           JOIN quiz_questions qq ON qr.question_id = qq.id
           WHERE qr.user_id = ? AND qq.topic_id = ?
           ORDER BY qr.answered_at""",
        (user['id'], topic_id)
    ).fetchall()

    response_bools = [bool(r['is_correct']) for r in all_responses]
    mastery = compute_mastery(response_bools)
    ability = estimate_ability(responses_for_irt)
    new_difficulty = recommend_difficulty(mastery)

    # Get current progress
    current = conn.execute(
        "SELECT * FROM learning_progress WHERE user_id = ? AND topic_id = ?",
        (user['id'], topic_id)
    ).fetchone()

    quizzes_taken = (current['quizzes_taken'] + 1) if current else 1
    score = (correct_count / total * 100) if total > 0 else 0
    avg_score = score if not current else ((current['avg_score'] * current['quizzes_taken'] + score) / quizzes_taken)

    conn.execute(
        """INSERT INTO learning_progress (user_id, topic_id, mastery_level, quizzes_taken, avg_score, current_difficulty)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, topic_id) DO UPDATE SET
           mastery_level = ?, quizzes_taken = ?, avg_score = ?, current_difficulty = ?,
           last_accessed = CURRENT_TIMESTAMP""",
        (user['id'], topic_id, mastery, quizzes_taken, avg_score, new_difficulty,
         mastery, quizzes_taken, avg_score, new_difficulty)
    )

    conn.commit()
    conn.close()

    return jsonify({
        'score': score,
        'correct': correct_count,
        'total': total,
        'mastery_level': mastery,
        'estimated_ability': ability,
        'new_difficulty': new_difficulty,
        'message': _get_feedback_message(score, mastery)
    })


def _get_feedback_message(score, mastery):
    if score >= 80:
        return "Excellent! You're mastering this topic. Ready for harder challenges!"
    elif score >= 60:
        return "Good job! Keep practicing to strengthen your understanding."
    elif score >= 40:
        return "Keep going! Review the lessons and try again to improve."
    else:
        return "Don't give up! The system will adjust the difficulty to help you learn better."


# ========================================
#  PROGRESS & RECOMMENDATIONS
# ========================================

@app.route('/api/progress', methods=['GET'])
@jwt_required()
def get_progress():
    user = get_current_user()
    conn = get_db()

    progress = conn.execute(
        """SELECT lp.*, t.title as topic_title, c.title as course_title, c.color, c.icon
           FROM learning_progress lp
           JOIN topics t ON lp.topic_id = t.id
           JOIN courses c ON t.course_id = c.id
           WHERE lp.user_id = ?
           ORDER BY lp.last_accessed DESC""",
        (user['id'],)
    ).fetchall()

    # Overall stats
    total_quizzes = sum(p['quizzes_taken'] for p in progress) if progress else 0
    avg_mastery = sum(p['mastery_level'] for p in progress) / len(progress) if progress else 0
    total_lessons = sum(p['lessons_completed'] for p in progress) if progress else 0

    result = {
        'overall': {
            'total_quizzes': total_quizzes,
            'avg_mastery': round(avg_mastery * 100, 1),
            'total_lessons': total_lessons,
            'topics_started': len(progress)
        },
        'topics': [dict(p) for p in progress]
    }
    conn.close()
    return jsonify(result)


@app.route('/api/recommendations', methods=['GET'])
@jwt_required()
def get_recommendations_api():
    user = get_current_user()
    conn = get_db()

    # Get progress for all topics
    progress = conn.execute(
        """SELECT lp.topic_id, lp.mastery_level, lp.lessons_completed, lp.quizzes_taken,
                  lp.current_difficulty, t.title as topic_title, c.title as course_title
           FROM learning_progress lp
           JOIN topics t ON lp.topic_id = t.id
           JOIN courses c ON t.course_id = c.id
           WHERE lp.user_id = ?""",
        (user['id'],)
    ).fetchall()

    # Also get topics with no progress
    all_topics = conn.execute(
        """SELECT t.id as topic_id, t.title as topic_title, c.title as course_title
           FROM topics t JOIN courses c ON t.course_id = c.id"""
    ).fetchall()

    conn.close()

    progress_list = [dict(p) for p in progress]
    started_ids = {p['topic_id'] for p in progress_list}

    # Add unstarted topics
    for t in all_topics:
        if t['topic_id'] not in started_ids:
            progress_list.append({
                'topic_id': t['topic_id'],
                'topic_title': t['topic_title'],
                'course_title': t['course_title'],
                'mastery_level': 0,
                'lessons_completed': 0,
                'quizzes_taken': 0,
                'current_difficulty': 1
            })

    recs = get_recommendations(progress_list)
    return jsonify(recs)


# ========================================
#  INSTRUCTOR ENDPOINTS
# ========================================

@app.route('/api/instructor/analytics', methods=['GET'])
@jwt_required()
def instructor_analytics():
    user = get_current_user()
    if user['role'] != 'instructor':
        return jsonify({'error': 'Instructor access required'}), 403

    conn = get_db()

    # All students
    students = conn.execute(
        "SELECT id, name, email FROM users WHERE role = 'student'"
    ).fetchall()

    student_data = []
    for s in students:
        progress = conn.execute(
            """SELECT lp.*, t.title as topic_title
               FROM learning_progress lp
               JOIN topics t ON lp.topic_id = t.id
               WHERE lp.user_id = ?""",
            (s['id'],)
        ).fetchall()

        avg_mastery = sum(p['mastery_level'] for p in progress) / len(progress) if progress else 0
        total_quizzes = sum(p['quizzes_taken'] for p in progress)
        avg_score = sum(p['avg_score'] for p in progress) / len(progress) if progress else 0

        student_data.append({
            'id': s['id'], 'name': s['name'], 'email': s['email'],
            'avg_mastery': round(avg_mastery * 100, 1),
            'total_quizzes': total_quizzes,
            'avg_score': round(avg_score, 1),
            'topics_started': len(progress),
            'topics': [dict(p) for p in progress]
        })

    # Topic-wise performance
    topic_stats = conn.execute(
        """SELECT t.title, t.id,
                  AVG(lp.mastery_level) as avg_mastery,
                  AVG(lp.avg_score) as avg_score,
                  COUNT(DISTINCT lp.user_id) as student_count
           FROM topics t
           LEFT JOIN learning_progress lp ON t.id = lp.topic_id
           GROUP BY t.id"""
    ).fetchall()

    conn.close()

    return jsonify({
        'total_students': len(students),
        'students': student_data,
        'topic_stats': [dict(t) for t in topic_stats]
    })


# ========================================
#  CHATBOT
# ========================================

@app.route('/api/chatbot', methods=['POST'])
@jwt_required()
def chatbot():
    data = request.get_json()
    message = data.get('message', '')
    reply = chatbot_reply(message)
    return jsonify({'reply': reply})


# ========================================
#  STARTUP
# ========================================

if __name__ == '__main__':
    init_db()
    seed()
    print("\nPersonalized Learning Platform API running at http://localhost:5001")
    print("   Endpoints:")
    print("   POST /api/register")
    print("   POST /api/login")
    print("   GET  /api/courses")
    print("   GET  /api/topics/<course_id>")
    print("   GET  /api/lessons/<topic_id>")
    print("   GET  /api/quiz/<topic_id>")
    print("   POST /api/quiz/submit")
    print("   GET  /api/progress")
    print("   GET  /api/recommendations")
    print("   GET  /api/instructor/analytics")
    print("   POST /api/chatbot\n")
    app.run(debug=True, host='0.0.0.0', port=5001)
