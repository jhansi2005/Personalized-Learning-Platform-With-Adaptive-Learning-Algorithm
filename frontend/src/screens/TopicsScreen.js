import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../theme';
import { useAuth } from '../AuthContext';

export default function TopicsScreen({ route, navigation }) {
  const { courseId, courseTitle } = route.params;
  const { apiFetch } = useAuth();
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTopics();
  }, []);

  const loadTopics = async () => {
    try {
      const data = await apiFetch(`/topics/${courseId}`);
      setTopics(data);
    } catch (err) {
      console.log('Error:', err);
    } finally {
      setLoading(false);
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
            <Text style={styles.headerTitle}>{courseTitle}</Text>
            <Text style={styles.headerSub}>{topics.length} Topics</Text>
          </View>
        </View>

        {topics.map((topic, idx) => {
          const mastery = Math.round(topic.mastery_level * 100);
          return (
            <TouchableOpacity
              key={topic.id}
              style={styles.topicCard}
              onPress={() => navigation.navigate('Lessons', { topicId: topic.id, topicTitle: topic.title })}
            >
              <View style={styles.topicNumber}>
                <Text style={styles.topicNumberText}>{idx + 1}</Text>
              </View>
              <View style={styles.topicInfo}>
                <Text style={styles.topicTitle}>{topic.title}</Text>
                <Text style={styles.topicMeta}>
                  {topic.lesson_count} lessons · {topic.quiz_count} quiz questions
                </Text>
                {mastery > 0 && (
                  <View style={styles.miniProgress}>
                    <View style={styles.miniProgressBg}>
                      <LinearGradient
                        colors={mastery >= 65 ? Colors.gradientSuccess : mastery >= 30 ? Colors.gradientWarning : Colors.gradientDanger}
                        style={[styles.miniProgressFill, { width: `${Math.max(mastery, 5)}%` }]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      />
                    </View>
                    <Text style={styles.miniProgressText}>{mastery}%</Text>
                  </View>
                )}
              </View>
              <View style={styles.topicActions}>
                <TouchableOpacity
                  style={styles.quizBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    navigation.navigate('Quiz', { topicId: topic.id, topicTitle: topic.title });
                  }}
                >
                  <Ionicons name="help-circle" size={18} color={Colors.primary} />
                </TouchableOpacity>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </View>
            </TouchableOpacity>
          );
        })}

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
  headerTitle: { fontSize: 24, fontWeight: '800', color: Colors.text },
  headerSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  topicCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.card,
  },
  topicNumber: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: 'rgba(108,99,255,0.15)', justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.md,
  },
  topicNumberText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  topicInfo: { flex: 1 },
  topicTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  topicMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  miniProgress: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  miniProgressBg: { flex: 1, height: 6, backgroundColor: Colors.bgCardLight, borderRadius: 3, overflow: 'hidden', marginRight: 8 },
  miniProgressFill: { height: 6, borderRadius: 3 },
  miniProgressText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary, width: 30 },
  topicActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quizBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: 'rgba(108,99,255,0.12)', justifyContent: 'center', alignItems: 'center',
  },
});
