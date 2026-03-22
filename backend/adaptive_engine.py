"""
Adaptive Learning Engine
Implements Bayesian Knowledge Tracing (BKT) and Item Response Theory (IRT)
for personalized learning path generation.
"""

import math
import random

# ============================================================
# Bayesian Knowledge Tracing (BKT)
# ============================================================
# BKT Parameters:
#   p_L0   = prior probability of mastery (initial knowledge)
#   p_T    = probability of learning (transition from unlearned -> learned)
#   p_S    = probability of slip (correct answer when unmastered)
#   p_G    = probability of guess (correct answer when unmastered)

BKT_DEFAULTS = {
    'p_L0': 0.1,
    'p_T': 0.15,
    'p_S': 0.10,
    'p_G': 0.25,
}

def bkt_update(p_L, correct, p_T=None, p_S=None, p_G=None):
    """
    Update the probability of mastery given an observation.
    p_L: current probability of mastery
    correct: whether the student answered correctly (bool)
    Returns: updated probability of mastery
    """
    if p_T is None: p_T = BKT_DEFAULTS['p_T']
    if p_S is None: p_S = BKT_DEFAULTS['p_S']
    if p_G is None: p_G = BKT_DEFAULTS['p_G']

    if correct:
        # P(L|correct) = P(correct|L)*P(L) / P(correct)
        p_correct_given_L = 1 - p_S
        p_correct_given_notL = p_G
        p_correct = p_correct_given_L * p_L + p_correct_given_notL * (1 - p_L)
        p_L_given_obs = (p_correct_given_L * p_L) / p_correct if p_correct > 0 else p_L
    else:
        # P(L|incorrect) = P(incorrect|L)*P(L) / P(incorrect)
        p_incorrect_given_L = p_S
        p_incorrect_given_notL = 1 - p_G
        p_incorrect = p_incorrect_given_L * p_L + p_incorrect_given_notL * (1 - p_L)
        p_L_given_obs = (p_incorrect_given_L * p_L) / p_incorrect if p_incorrect > 0 else p_L

    # Apply learning transition
    p_L_new = p_L_given_obs + (1 - p_L_given_obs) * p_T
    return min(max(p_L_new, 0.0), 1.0)


def compute_mastery(responses):
    """
    Compute mastery level from a sequence of responses.
    responses: list of booleans (True=correct, False=incorrect)
    Returns: mastery probability [0, 1]
    """
    p_L = BKT_DEFAULTS['p_L0']
    for correct in responses:
        p_L = bkt_update(p_L, correct)
    return p_L


# ============================================================
# Item Response Theory (IRT) - 3PL Model
# ============================================================
# IRT Parameters per question:
#   a = discrimination
#   b = difficulty (on ability scale)
#   c = guessing parameter

def irt_probability(ability, difficulty, discrimination=1.0, guessing=0.25):
    """
    3-Parameter Logistic IRT model.
    Returns probability of correct response given ability and item parameters.
    """
    exponent = discrimination * (ability - difficulty)
    exponent = max(min(exponent, 10), -10)  # clamp to avoid overflow
    p = guessing + (1 - guessing) / (1 + math.exp(-exponent))
    return p


def estimate_ability(responses_with_params):
    """
    Estimate learner ability using maximum likelihood estimation.
    responses_with_params: list of dicts with keys:
        'correct' (bool), 'difficulty' (int 1-3), 'discrimination' (float), 'guessing' (float)
    Returns: estimated ability on scale [-3, 3]
    """
    if not responses_with_params:
        return 0.0

    # Simple MLE via grid search
    best_ability = 0.0
    best_likelihood = float('-inf')

    for ability_candidate in [x * 0.1 for x in range(-30, 31)]:
        log_likelihood = 0.0
        for resp in responses_with_params:
            diff_scaled = (resp.get('difficulty', 1) - 2)  # map 1,2,3 -> -1,0,1
            p = irt_probability(
                ability_candidate,
                diff_scaled,
                resp.get('discrimination', 1.0),
                resp.get('guessing', 0.25)
            )
            if resp['correct']:
                log_likelihood += math.log(max(p, 1e-10))
            else:
                log_likelihood += math.log(max(1 - p, 1e-10))

        if log_likelihood > best_likelihood:
            best_likelihood = log_likelihood
            best_ability = ability_candidate

    return best_ability


# ============================================================
# Adaptive Difficulty & Recommendation
# ============================================================

def recommend_difficulty(mastery_level):
    """
    Recommend the appropriate difficulty level based on mastery.
    Returns: difficulty level (1=easy, 2=medium, 3=hard)
    """
    if mastery_level < 0.3:
        return 1
    elif mastery_level < 0.65:
        return 2
    else:
        return 3


def get_recommendations(user_progress_list):
    """
    Generate content recommendations based on user progress across topics.
    user_progress_list: list of dicts with keys:
        'topic_id', 'topic_title', 'course_title', 'mastery_level',
        'lessons_completed', 'quizzes_taken', 'current_difficulty'
    Returns: list of recommendation dicts
    """
    recommendations = []

    # Sort by mastery level ascending (weakest topics first)
    sorted_progress = sorted(user_progress_list, key=lambda x: x.get('mastery_level', 0))

    for prog in sorted_progress:
        mastery = prog.get('mastery_level', 0)
        topic_title = prog.get('topic_title', 'Unknown Topic')
        course_title = prog.get('course_title', '')

        if mastery < 0.3:
            recommendations.append({
                'topic_id': prog['topic_id'],
                'topic_title': topic_title,
                'course_title': course_title,
                'type': 'revision',
                'priority': 'high',
                'message': f'Revisit "{topic_title}" — your mastery is low. Start with easier lessons.',
                'suggested_difficulty': 1,
                'mastery_level': mastery
            })
        elif mastery < 0.65:
            recommendations.append({
                'topic_id': prog['topic_id'],
                'topic_title': topic_title,
                'course_title': course_title,
                'type': 'practice',
                'priority': 'medium',
                'message': f'Practice more on "{topic_title}" to strengthen your understanding.',
                'suggested_difficulty': 2,
                'mastery_level': mastery
            })
        elif mastery < 0.85:
            recommendations.append({
                'topic_id': prog['topic_id'],
                'topic_title': topic_title,
                'course_title': course_title,
                'type': 'challenge',
                'priority': 'low',
                'message': f'Try harder questions on "{topic_title}" to master it!',
                'suggested_difficulty': 3,
                'mastery_level': mastery
            })

    # Also find topics with no progress at all - suggest starting them
    return recommendations[:5]  # top 5 recommendations


def generate_adaptive_quiz(questions, mastery_level, count=5):
    """
    Select quiz questions adaptively based on mastery level.
    Uses IRT to pick questions near the learner's ability boundary.
    """
    target_difficulty = recommend_difficulty(mastery_level)

    # Prioritize questions at target difficulty, then nearby
    scored = []
    for q in questions:
        diff_distance = abs(q.get('difficulty', 1) - target_difficulty)
        # Add some randomness to avoid always same questions
        score = diff_distance + random.random() * 0.5
        scored.append((score, q))

    scored.sort(key=lambda x: x[0])
    selected = [q for _, q in scored[:count]]
    random.shuffle(selected)
    return selected


# ============================================================
# Chatbot Response Engine
# ============================================================

CHATBOT_RESPONSES = {
    'hello': "Hello! I'm your AI learning assistant. How can I help you today?",
    'hi': "Hi there! Ready to learn something new? Ask me anything!",
    'help': "I can help you with:\n- Finding the right study material\n- Explaining your progress\n- Suggesting topics to review\n- Answering questions about courses\nJust ask!",
    'progress': "Check your dashboard for detailed progress charts! Your mastery levels update after every quiz you take.",
    'quiz': "Quizzes adapt to your skill level! The more you practice, the better the system understands your strengths and adjusts the difficulty.",
    'difficult': "Don't worry! If a topic feels hard, the system will automatically adjust and give you easier content to build your foundation first.",
    'easy': "Great job! The platform will increase the difficulty as you master topics, keeping you challenged and engaged.",
    'recommend': "Based on your performance, I suggest focusing on topics where your mastery is below 65%. Check the Recommendations section on your dashboard!",
    'score': "Your scores are tracked over time. Each correct answer helps the AI understand your strengths and adjust your learning path.",
    'thank': "You're welcome! Keep learning and stay curious!",
    'bye': "Goodbye! Happy learning! Come back anytime you need help.",
}

def chatbot_reply(message):
    """Simple keyword-matching chatbot."""
    message_lower = message.lower().strip()

    for keyword, response in CHATBOT_RESPONSES.items():
        if keyword in message_lower:
            return response

    # Default responses
    defaults = [
        "That's a great question! I'm still learning to answer that. Try asking about your progress, quizzes, or recommendations.",
        "I'm here to help with your learning journey! You can ask about topics, quizzes, or how the adaptive system works.",
        "Hmm, I'm not sure about that. Try asking me about your progress, difficulty levels, or study recommendations!",
    ]
    return random.choice(defaults)
