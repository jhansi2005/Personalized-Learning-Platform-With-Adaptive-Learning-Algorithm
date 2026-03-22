import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Alert, Animated, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../theme';
import { useAuth } from '../AuthContext';

export default function QuizScreen({ route, navigation }) {
  const { topicId, topicTitle } = route.params;
  const { apiFetch } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef(null);
  const questionStartTime = useRef(Date.now());

  useEffect(() => {
    loadQuiz();
    return () => clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    if (questions.length > 0) {
      setTimeLeft(30);
      questionStartTime.current = Date.now();
      clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleNext(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  }, [currentIdx, questions.length]);

  const loadQuiz = async () => {
    try {
      const data = await apiFetch(`/quiz/${topicId}`);
      setQuestions(data.questions);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to load quiz');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleNext = (timedOut = false) => {
    clearInterval(timerRef.current);
    const timeSpent = Math.round((Date.now() - questionStartTime.current) / 1000);
    const answer = {
      question_id: questions[currentIdx].id,
      selected_answer: timedOut ? '' : (selectedAnswer || ''),
      time_spent: timeSpent,
    };

    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);

    if (currentIdx < questions.length - 1) {
      // Animate transition
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();
      setCurrentIdx(currentIdx + 1);
      setSelectedAnswer(null);
    } else {
      submitQuiz(newAnswers);
    }
  };

  const submitQuiz = async (finalAnswers) => {
    setSubmitting(true);
    try {
      const res = await apiFetch('/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({ topic_id: topicId, answers: finalAnswers }),
      });
      setResult(res);
    } catch (err) {
      Alert.alert('Error', 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || submitting) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>
          {submitting ? 'Analyzing your performance...' : 'Preparing adaptive quiz...'}
        </Text>
      </View>
    );
  }

  // Results screen
  if (result) {
    const scoreColor = result.score >= 80 ? Colors.success : result.score >= 50 ? Colors.warning : Colors.danger;
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultContent}>
          <View style={styles.resultHeader}>
            <View style={[styles.scoreCircle, { borderColor: scoreColor }]}>
              <Text style={[styles.scoreValue, { color: scoreColor }]}>{Math.round(result.score)}%</Text>
              <Text style={styles.scoreLabel}>Score</Text>
            </View>
          </View>

          <Text style={styles.resultMessage}>{result.message}</Text>

          <View style={styles.resultStats}>
            <ResultStat icon="checkmark-circle" label="Correct" value={result.correct} color={Colors.success} />
            <ResultStat icon="close-circle" label="Wrong" value={result.total - result.correct} color={Colors.danger} />
            <ResultStat icon="analytics" label="Mastery" value={`${Math.round(result.mastery_level * 100)}%`} color={Colors.primary} />
          </View>

          <View style={styles.difficultyCard}>
            <Text style={styles.diffLabel}>Adaptive Difficulty Level</Text>
            <View style={styles.diffRow}>
              {[1, 2, 3].map(level => (
                <View
                  key={level}
                  style={[styles.diffDot, {
                    backgroundColor: level <= result.new_difficulty ? Colors.primary : Colors.bgCardLight,
                    width: level <= result.new_difficulty ? 40 : 30,
                  }]}
                />
              ))}
            </View>
            <Text style={styles.diffValue}>
              {result.new_difficulty === 1 ? 'Easy' : result.new_difficulty === 2 ? 'Medium' : 'Hard'}
            </Text>
          </View>

          <TouchableOpacity style={styles.retryBtn} onPress={() => { setResult(null); setCurrentIdx(0); setAnswers([]); setSelectedAnswer(null); loadQuiz(); }}>
            <LinearGradient colors={Colors.gradientPrimary} style={styles.retryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="refresh" size={18} color="#fff" />
              <Text style={styles.retryText}>Try Again</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backToBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backToBtnText}>Back to Lessons</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Quiz question view
  const q = questions[currentIdx];
  const options = [
    { key: 'A', text: q.option_a },
    { key: 'B', text: q.option_b },
    { key: 'C', text: q.option_c },
    { key: 'D', text: q.option_d },
  ];

  return (
    <View style={styles.container}>
      {/* Progress bar */}
      <View style={styles.quizHeader}>
        <TouchableOpacity onPress={() => { clearInterval(timerRef.current); navigation.goBack(); }}>
          <Ionicons name="close" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <LinearGradient
            colors={Colors.gradientPrimary}
            style={[styles.progressFill, { width: `${((currentIdx + 1) / questions.length) * 100}%` }]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          />
        </View>
        <View style={[styles.timerBadge, { backgroundColor: timeLeft <= 10 ? 'rgba(231,76,60,0.2)' : 'rgba(108,99,255,0.15)' }]}>
          <Ionicons name="time" size={14} color={timeLeft <= 10 ? Colors.danger : Colors.primary} />
          <Text style={[styles.timerText, { color: timeLeft <= 10 ? Colors.danger : Colors.primary }]}>{timeLeft}s</Text>
        </View>
      </View>

      <Animated.View style={[styles.questionArea, { opacity: fadeAnim }]}>
        <Text style={styles.questionCount}>Question {currentIdx + 1} of {questions.length}</Text>
        <Text style={styles.questionText}>{q.question}</Text>

        <View style={styles.optionsContainer}>
          {options.map(opt => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.optionBtn, selectedAnswer === opt.key && styles.optionSelected]}
              onPress={() => setSelectedAnswer(opt.key)}
            >
              <View style={[styles.optionKey, selectedAnswer === opt.key && styles.optionKeySelected]}>
                <Text style={[styles.optionKeyText, selectedAnswer === opt.key && { color: '#fff' }]}>{opt.key}</Text>
              </View>
              <Text style={[styles.optionText, selectedAnswer === opt.key && { color: Colors.text }]}>{opt.text}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.nextBtn, !selectedAnswer && styles.nextBtnDisabled]}
          onPress={() => handleNext(false)}
          disabled={!selectedAnswer}
        >
          <LinearGradient
            colors={selectedAnswer ? Colors.gradientPrimary : [Colors.bgCardLight, Colors.bgCardLight]}
            style={styles.nextGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          >
            <Text style={[styles.nextText, !selectedAnswer && { color: Colors.textMuted }]}>
              {currentIdx === questions.length - 1 ? 'Submit Quiz' : 'Next Question'}
            </Text>
            <Ionicons
              name={currentIdx === questions.length - 1 ? 'checkmark-circle' : 'arrow-forward'}
              size={20} color={selectedAnswer ? '#fff' : Colors.textMuted}
            />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function ResultStat({ icon, label, value, color }) {
  return (
    <View style={styles.resultStatItem}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={styles.resultStatValue}>{value}</Text>
      <Text style={styles.resultStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  loadingText: { color: Colors.textSecondary, marginTop: Spacing.md, fontSize: 14 },
  quizHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingTop: 60, paddingHorizontal: Spacing.md, paddingBottom: Spacing.md,
  },
  progressBar: { flex: 1, height: 6, backgroundColor: Colors.bgCardLight, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  timerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  timerText: { fontSize: 14, fontWeight: '700' },
  questionArea: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  questionCount: { fontSize: 13, color: Colors.textMuted, fontWeight: '600', marginBottom: Spacing.sm },
  questionText: { fontSize: 20, fontWeight: '700', color: Colors.text, lineHeight: 30, marginBottom: Spacing.xl },
  optionsContainer: { gap: Spacing.sm },
  optionBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.border,
  },
  optionSelected: { borderColor: Colors.primary, backgroundColor: 'rgba(108,99,255,0.1)' },
  optionKey: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: Colors.bgInput, justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.md, borderWidth: 1, borderColor: Colors.border,
  },
  optionKeySelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionKeyText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  optionText: { fontSize: 15, color: Colors.textSecondary, flex: 1 },
  bottomBar: { padding: Spacing.md, paddingBottom: 40 },
  nextBtn: { borderRadius: BorderRadius.md, overflow: 'hidden', ...Shadows.button },
  nextBtnDisabled: { shadowOpacity: 0 },
  nextGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 16, borderRadius: BorderRadius.md,
  },
  nextText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  // Results
  resultContent: { alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: 80 },
  resultHeader: { marginBottom: Spacing.lg },
  scoreCircle: {
    width: 130, height: 130, borderRadius: 65,
    borderWidth: 4, justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.bgCard,
  },
  scoreValue: { fontSize: 36, fontWeight: '800' },
  scoreLabel: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  resultMessage: { fontSize: 16, color: Colors.text, textAlign: 'center', lineHeight: 24, marginBottom: Spacing.xl },
  resultStats: { flexDirection: 'row', gap: Spacing.lg, marginBottom: Spacing.xl },
  resultStatItem: { alignItems: 'center' },
  resultStatValue: { fontSize: 20, fontWeight: '700', color: Colors.text, marginTop: 4 },
  resultStatLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  difficultyCard: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, alignItems: 'center', width: '100%',
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.lg,
  },
  diffLabel: { fontSize: 14, color: Colors.textSecondary, marginBottom: Spacing.sm },
  diffRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.sm },
  diffDot: { height: 8, borderRadius: 4 },
  diffValue: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  retryBtn: { width: '100%', borderRadius: BorderRadius.md, overflow: 'hidden', marginBottom: Spacing.sm },
  retryGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, borderRadius: BorderRadius.md },
  retryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  backToBtn: { paddingVertical: Spacing.md },
  backToBtnText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '500' },
});
