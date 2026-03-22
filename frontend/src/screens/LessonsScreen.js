import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, BorderRadius, Shadows } from '../theme';
import { useAuth } from '../AuthContext';

export default function LessonsScreen({ route, navigation }) {
  const { topicId, topicTitle } = route.params;
  const { apiFetch } = useAuth();
  const [lessons, setLessons] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadLessons(); }, []);

  const loadLessons = async () => {
    try {
      const data = await apiFetch(`/lessons/${topicId}`);
      setLessons(data);
    } catch (err) {
      console.log('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const completeLesson = async (lessonId) => {
    try {
      await apiFetch(`/lessons/${lessonId}/complete`, { method: 'POST' });
      setLessons(prev => prev.map(l =>
        l.id === lessonId ? { ...l, completed: true } : l
      ));
    } catch (err) {
      console.log('Error:', err);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{topicTitle}</Text>
            <Text style={styles.headerSub}>
              {lessons.filter(l => l.completed).length}/{lessons.length} lessons completed
            </Text>
          </View>
          <TouchableOpacity
            style={styles.quizFloatBtn}
            onPress={() => navigation.navigate('Quiz', { topicId, topicTitle })}
          >
            <LinearGradient colors={Colors.gradientPrimary} style={styles.quizFloatGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="help-circle" size={16} color="#fff" />
              <Text style={styles.quizFloatText}>Quiz</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {lessons.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No lessons available yet</Text>
          </View>
        ) : (
          lessons.map((lesson, idx) => (
            <TouchableOpacity
              key={lesson.id}
              style={[styles.lessonCard, expanded === lesson.id && styles.lessonCardExpanded]}
              onPress={() => setExpanded(expanded === lesson.id ? null : lesson.id)}
              activeOpacity={0.7}
            >
              <View style={styles.lessonHeader}>
                <View style={[styles.stepIndicator, lesson.completed && styles.stepCompleted]}>
                  {lesson.completed ? (
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  ) : (
                    <Text style={styles.stepText}>{idx + 1}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lessonTitle}>{lesson.title}</Text>
                  <View style={styles.lessonMeta}>
                    <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                    <Text style={styles.lessonMetaText}>{lesson.duration_minutes} min</Text>
                    <View style={[styles.diffBadge, {
                      backgroundColor: lesson.difficulty === 1 ? 'rgba(46,204,113,0.15)' :
                        lesson.difficulty === 2 ? 'rgba(243,156,18,0.15)' : 'rgba(231,76,60,0.15)'
                    }]}>
                      <Text style={[styles.diffText, {
                        color: lesson.difficulty === 1 ? Colors.success :
                          lesson.difficulty === 2 ? Colors.warning : Colors.danger
                      }]}>
                        {lesson.difficulty === 1 ? 'Easy' : lesson.difficulty === 2 ? 'Medium' : 'Hard'}
                      </Text>
                    </View>
                  </View>
                </View>
                <Ionicons
                  name={expanded === lesson.id ? 'chevron-up' : 'chevron-down'}
                  size={18} color={Colors.textMuted}
                />
              </View>

              {expanded === lesson.id && (
                <View style={styles.lessonContent}>
                  <View style={styles.separator} />
                  <Text style={styles.contentText}>{lesson.content}</Text>
                  {!lesson.completed && (
                    <TouchableOpacity
                      style={styles.completeBtn}
                      onPress={() => completeLesson(lesson.id)}
                    >
                      <LinearGradient colors={Colors.gradientSuccess} style={styles.completeBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                        <Ionicons name="checkmark-circle" size={18} color="#fff" />
                        <Text style={styles.completeBtnText}>Mark as Complete</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingHorizontal: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 60, paddingBottom: Spacing.lg },
  backBtn: { marginRight: Spacing.md, padding: 4 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
  headerSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  quizFloatBtn: { borderRadius: BorderRadius.md, overflow: 'hidden' },
  quizFloatGradient: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: BorderRadius.md },
  quizFloatText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: Colors.textMuted, marginTop: Spacing.md },
  lessonCard: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  lessonCardExpanded: { borderColor: Colors.primary },
  lessonHeader: { flexDirection: 'row', alignItems: 'center' },
  stepIndicator: {
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: Colors.bgInput, justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.md, borderWidth: 1, borderColor: Colors.border,
  },
  stepCompleted: { backgroundColor: Colors.success, borderColor: Colors.success },
  stepText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  lessonTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  lessonMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 },
  lessonMetaText: { fontSize: 11, color: Colors.textMuted, marginRight: 8 },
  diffBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 },
  diffText: { fontSize: 10, fontWeight: '600' },
  lessonContent: { marginTop: Spacing.md },
  separator: { height: 1, backgroundColor: Colors.border, marginBottom: Spacing.md },
  contentText: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
  completeBtn: { marginTop: Spacing.md, borderRadius: BorderRadius.md, overflow: 'hidden' },
  completeBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: BorderRadius.md },
  completeBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
