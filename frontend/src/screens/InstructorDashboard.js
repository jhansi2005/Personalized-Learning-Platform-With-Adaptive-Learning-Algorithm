import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../theme';
import { useAuth } from '../AuthContext';

export default function InstructorDashboard({ navigation }) {
  const { user, apiFetch, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedStudent, setExpandedStudent] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await apiFetch('/instructor/analytics');
      setData(res);
    } catch (err) {
      console.log('Error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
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
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={Colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Instructor Panel</Text>
            <Text style={styles.greetingSub}>Welcome, {user?.name}</Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Overview Stats */}
        <View style={styles.overviewRow}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.overviewCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Ionicons name="people" size={28} color="#fff" />
            <Text style={styles.overviewValue}>{data?.total_students || 0}</Text>
            <Text style={styles.overviewLabel}>Students</Text>
          </LinearGradient>
          <LinearGradient colors={Colors.gradientAccent} style={styles.overviewCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Ionicons name="layers" size={28} color="#fff" />
            <Text style={styles.overviewValue}>{data?.topic_stats?.length || 0}</Text>
            <Text style={styles.overviewLabel}>Topics</Text>
          </LinearGradient>
        </View>

        {/* Topic Performance */}
        {data?.topic_stats?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}><Ionicons name="bar-chart" size={20} color={Colors.primary} /><Text style={styles.sectionTitle}>Topic Performance</Text></View>
            {data.topic_stats.map((topic) => (
              <View key={topic.id} style={styles.topicStatCard}>
                <View style={styles.topicStatHeader}>
                  <Text style={styles.topicStatTitle} numberOfLines={1}>{topic.title}</Text>
                  <Text style={styles.topicStatStudents}>{topic.student_count} students</Text>
                </View>
                <View style={styles.topicStatRow}>
                  <View style={styles.topicStatItem}>
                    <Text style={styles.topicStatLabel}>Avg Mastery</Text>
                    <Text style={[styles.topicStatValue, {
                      color: (topic.avg_mastery || 0) >= 0.65 ? Colors.success
                        : (topic.avg_mastery || 0) >= 0.3 ? Colors.warning : Colors.danger
                    }]}>
                      {Math.round((topic.avg_mastery || 0) * 100)}%
                    </Text>
                  </View>
                  <View style={styles.topicStatItem}>
                    <Text style={styles.topicStatLabel}>Avg Score</Text>
                    <Text style={styles.topicStatValue}>{Math.round(topic.avg_score || 0)}%</Text>
                  </View>
                </View>
                <View style={styles.barBg}>
                  <LinearGradient
                    colors={(topic.avg_mastery || 0) >= 0.65 ? Colors.gradientSuccess : (topic.avg_mastery || 0) >= 0.3 ? Colors.gradientWarning : Colors.gradientDanger}
                    style={[styles.barFill, { width: `${Math.max((topic.avg_mastery || 0) * 100, 3)}%` }]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Student List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Ionicons name="people" size={20} color={Colors.accent} /><Text style={styles.sectionTitle}>Student Performance</Text></View>
          {data?.students?.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No students registered yet</Text>
            </View>
          ) : (
            data?.students?.map((student) => (
              <TouchableOpacity
                key={student.id}
                style={styles.studentCard}
                onPress={() => setExpandedStudent(expandedStudent === student.id ? null : student.id)}
              >
                <View style={styles.studentHeader}>
                  <View style={styles.studentAvatar}>
                    <Text style={styles.avatarText}>
                      {student.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>{student.name}</Text>
                    <Text style={styles.studentEmail}>{student.email}</Text>
                  </View>
                  <View style={styles.studentMasteryBadge}>
                    <Text style={styles.studentMasteryText}>{student.avg_mastery}%</Text>
                  </View>
                </View>

                <View style={styles.studentStatsRow}>
                  <View style={styles.studentStatItem}>
                    <Text style={styles.studentStatValue}>{student.total_quizzes}</Text>
                    <Text style={styles.studentStatLabel}>Quizzes</Text>
                  </View>
                  <View style={styles.studentStatItem}>
                    <Text style={styles.studentStatValue}>{student.avg_score}%</Text>
                    <Text style={styles.studentStatLabel}>Avg Score</Text>
                  </View>
                  <View style={styles.studentStatItem}>
                    <Text style={styles.studentStatValue}>{student.topics_started}</Text>
                    <Text style={styles.studentStatLabel}>Topics</Text>
                  </View>
                </View>

                {expandedStudent === student.id && student.topics?.length > 0 && (
                  <View style={styles.studentTopics}>
                    {student.topics.map((t) => (
                      <View key={t.topic_id} style={styles.studentTopicRow}>
                        <Text style={styles.studentTopicTitle} numberOfLines={1}>{t.topic_title}</Text>
                        <Text style={[styles.studentTopicMastery, {
                          color: t.mastery_level >= 0.65 ? Colors.success
                            : t.mastery_level >= 0.3 ? Colors.warning : Colors.danger
                        }]}>
                          {Math.round(t.mastery_level * 100)}%
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingHorizontal: Spacing.md },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 60, paddingBottom: Spacing.lg,
  },
  greeting: { fontSize: 26, fontWeight: '800', color: Colors.text },
  greetingSub: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  logoutBtn: { padding: Spacing.sm },
  overviewRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg },
  overviewCard: {
    flex: 1, padding: Spacing.lg, borderRadius: BorderRadius.lg,
    alignItems: 'center', ...Shadows.card,
  },
  overviewValue: { fontSize: 28, fontWeight: '800', color: '#fff', marginTop: 8 },
  overviewLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2, fontWeight: '500' },
  section: { marginBottom: Spacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  topicStatCard: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.md,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  topicStatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  topicStatTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, flex: 1 },
  topicStatStudents: { fontSize: 11, color: Colors.textMuted },
  topicStatRow: { flexDirection: 'row', gap: Spacing.lg, marginBottom: 8 },
  topicStatItem: {},
  topicStatLabel: { fontSize: 11, color: Colors.textMuted },
  topicStatValue: { fontSize: 15, fontWeight: '700', color: Colors.text },
  barBg: { height: 6, backgroundColor: Colors.bgCardLight, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  studentCard: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  studentHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  studentAvatar: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(108,99,255,0.2)', justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.md,
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  studentName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  studentEmail: { fontSize: 12, color: Colors.textMuted },
  studentMasteryBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
    backgroundColor: 'rgba(108,99,255,0.15)',
  },
  studentMasteryText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  studentStatsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  studentStatItem: { alignItems: 'center' },
  studentStatValue: { fontSize: 16, fontWeight: '700', color: Colors.text },
  studentStatLabel: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  studentTopics: { marginTop: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  studentTopicRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  studentTopicTitle: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  studentTopicMastery: { fontSize: 13, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyText: { fontSize: 14, color: Colors.textMuted, marginTop: 8 },
});
