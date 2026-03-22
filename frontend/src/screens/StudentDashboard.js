import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../theme';
import { useAuth } from '../AuthContext';

const { width } = Dimensions.get('window');

export default function StudentDashboard({ navigation }) {
  const { user, apiFetch, logout } = useAuth();
  const [progress, setProgress] = useState(null);
  const [courses, setCourses] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [prog, crs, recs] = await Promise.all([
        apiFetch('/progress'),
        apiFetch('/courses'),
        apiFetch('/recommendations'),
      ]);
      setProgress(prog);
      setCourses(crs);
      setRecommendations(recs);
    } catch (err) {
      console.log('Error loading dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiFetch]);

  useEffect(() => { loadData(); }, []);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const overall = progress?.overall || {};

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]}  <Ionicons name="hand-right" size={22} color={Colors.primary} /></Text>
            <Text style={styles.greetingSub}>Let's continue learning!</Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsRow}>
          <StatCard icon="trophy" label="Mastery" value={`${overall.avg_mastery || 0}%`} gradient={Colors.gradientPrimary} />
          <StatCard icon="book" label="Lessons" value={overall.total_lessons || 0} gradient={Colors.gradientSuccess} />
          <StatCard icon="help-circle" label="Quizzes" value={overall.total_quizzes || 0} gradient={Colors.gradientAccent} />
          <StatCard icon="layers" label="Topics" value={overall.topics_started || 0} gradient={Colors.gradientWarning} />
        </ScrollView>

        {/* Mastery Overview */}
        {progress?.topics?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}><Ionicons name="bar-chart" size={20} color={Colors.primary} /><Text style={styles.sectionTitle}>Your Mastery</Text></View>
            {progress.topics.map((t) => (
              <View key={t.topic_id} style={styles.masteryRow}>
                <View style={styles.masteryInfo}>
                  <Text style={styles.masteryLabel} numberOfLines={1}>{t.topic_title}</Text>
                  <Text style={styles.masteryValue}>{Math.round(t.mastery_level * 100)}%</Text>
                </View>
                <View style={styles.progressBarBg}>
                  <LinearGradient
                    colors={t.mastery_level >= 0.65 ? Colors.gradientSuccess : t.mastery_level >= 0.3 ? Colors.gradientWarning : Colors.gradientDanger}
                    style={[styles.progressBarFill, { width: `${Math.max(t.mastery_level * 100, 3)}%` }]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* AI Recommendations */}
        {recommendations.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}><Ionicons name="bulb" size={20} color={Colors.warning} /><Text style={styles.sectionTitle}>AI Recommendations</Text></View>
            {recommendations.map((rec, idx) => (
              <TouchableOpacity
                key={idx}
                style={[styles.recCard, {
                  borderLeftColor: rec.priority === 'high' ? Colors.danger : rec.priority === 'medium' ? Colors.warning : Colors.success
                }]}
                onPress={() => navigation.navigate('Lessons', { topicId: rec.topic_id, topicTitle: rec.topic_title })}
              >
                <View style={styles.recBadge}>
                  <Text style={styles.recBadgeText}>{rec.type.toUpperCase()}</Text>
                </View>
                <Text style={styles.recMessage}>{rec.message}</Text>
                <Text style={styles.recCourse}>{rec.course_title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Courses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Ionicons name="library" size={20} color={Colors.success} /><Text style={styles.sectionTitle}>Courses</Text></View>
          {courses.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={styles.courseCard}
              onPress={() => navigation.navigate('Topics', { courseId: course.id, courseTitle: course.title })}
            >
              <View style={[styles.courseIcon, { backgroundColor: course.color + '20' }]}>
                <Ionicons name={course.icon} size={24} color={course.color} />
              </View>
              <View style={styles.courseInfo}>
                <Text style={styles.courseTitle}>{course.title}</Text>
                <Text style={styles.courseDesc} numberOfLines={1}>{course.description}</Text>
                <Text style={styles.courseMeta}>{course.topic_count} topics</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

function StatCard({ icon, label, value, gradient }) {
  return (
    <LinearGradient colors={gradient} style={styles.statCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <Ionicons name={icon} size={22} color="#fff" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingHorizontal: Spacing.md },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 60, paddingBottom: Spacing.md,
  },
  greeting: { fontSize: 26, fontWeight: '800', color: Colors.text },
  greetingSub: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  logoutBtn: { padding: Spacing.sm },
  statsRow: { marginBottom: Spacing.lg },
  statCard: {
    width: (width - 80) / 3, minWidth: 100, padding: Spacing.md, borderRadius: BorderRadius.lg,
    marginRight: Spacing.sm, alignItems: 'center', ...Shadows.card,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: '#fff', marginTop: 6 },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2, fontWeight: '500' },
  section: { marginBottom: Spacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  masteryRow: { marginBottom: Spacing.md },
  masteryInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  masteryLabel: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  masteryValue: { fontSize: 13, fontWeight: '700', color: Colors.text },
  progressBarBg: {
    height: 8, backgroundColor: Colors.bgCardLight, borderRadius: 4, overflow: 'hidden',
  },
  progressBarFill: { height: 8, borderRadius: 4 },
  recCard: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.md,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderLeftWidth: 4, borderWidth: 1, borderColor: Colors.border,
  },
  recBadge: {
    alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 4, backgroundColor: 'rgba(108,99,255,0.2)', marginBottom: 6,
  },
  recBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.primary, letterSpacing: 1 },
  recMessage: { fontSize: 13, color: Colors.text, lineHeight: 20 },
  recCourse: { fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  courseCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.card,
  },
  courseIcon: {
    width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md,
  },
  courseEmoji: { fontSize: 24 },
  courseInfo: { flex: 1 },
  courseTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  courseDesc: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  courseMeta: { fontSize: 11, color: Colors.textMuted, marginTop: 4 },
});
