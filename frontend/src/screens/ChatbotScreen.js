import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, KeyboardAvoidingView, Platform, Animated
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, BorderRadius } from '../theme';
import { useAuth } from '../AuthContext';

export default function ChatbotScreen() {
  const { apiFetch } = useAuth();
  const [messages, setMessages] = useState([
    { id: '0', text: "Hello! I'm your AI learning assistant. How can I help you today?", isBot: true },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef(null);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { id: Date.now().toString(), text: input.trim(), isBot: false };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch('/chatbot', {
        method: 'POST',
        body: JSON.stringify({ message: userMsg.text }),
      });
      const botMsg = { id: (Date.now() + 1).toString(), text: res.reply, isBot: true };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I'm having trouble connecting. Please try again!",
        isBot: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }) => (
    <View style={[styles.messageRow, item.isBot ? styles.botRow : styles.userRow]}>
      {item.isBot && (
        <View style={styles.botAvatar}>
          <Ionicons name="sparkles" size={16} color={Colors.primary} />
        </View>
      )}
      <View style={[styles.bubble, item.isBot ? styles.botBubble : styles.userBubble]}>
        <Text style={[styles.bubbleText, !item.isBot && { color: '#fff' }]}>{item.text}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerBot}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.headerIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Ionicons name="sparkles" size={20} color="#fff" />
          </LinearGradient>
          <View>
            <Text style={styles.headerTitle}>AI Assistant</Text>
            <Text style={styles.headerSub}>Always here to help you learn</Text>
          </View>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {/* Quick Chips */}
      <View style={styles.chipsRow}>
        {['Help', 'Progress', 'Quiz tips', 'Recommend'].map(chip => (
          <TouchableOpacity
            key={chip}
            style={styles.chip}
            onPress={() => { setInput(chip); }}
          >
            <Text style={styles.chipText}>{chip}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Input */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ask me anything..."
            placeholderTextColor={Colors.textMuted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} disabled={loading || !input.trim()}>
            <LinearGradient
              colors={input.trim() ? Colors.gradientPrimary : [Colors.bgCardLight, Colors.bgCardLight]}
              style={styles.sendGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            >
              <Ionicons name="send" size={18} color={input.trim() ? '#fff' : Colors.textMuted} />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingTop: 60, paddingHorizontal: Spacing.md, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerBot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  headerIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  headerSub: { fontSize: 12, color: Colors.textSecondary },
  messageList: { padding: Spacing.md, paddingBottom: Spacing.sm },
  messageRow: { flexDirection: 'row', marginBottom: Spacing.md, maxWidth: '85%' },
  botRow: { alignSelf: 'flex-start' },
  userRow: { alignSelf: 'flex-end' },
  botAvatar: {
    width: 30, height: 30, borderRadius: 10,
    backgroundColor: 'rgba(108,99,255,0.15)', justifyContent: 'center', alignItems: 'center',
    marginRight: 8, marginTop: 4,
  },
  bubble: { borderRadius: BorderRadius.lg, padding: Spacing.md, maxWidth: '100%' },
  botBubble: { backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border, borderTopLeftRadius: 4 },
  userBubble: { backgroundColor: Colors.primary, borderTopRightRadius: 4 },
  bubbleText: { fontSize: 14, color: Colors.text, lineHeight: 21 },
  chipsRow: { flexDirection: 'row', paddingHorizontal: Spacing.md, gap: 8, paddingVertical: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border },
  chipText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, paddingBottom: 34,
    borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.bgCard,
  },
  input: {
    flex: 1, backgroundColor: Colors.bgInput, borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 12, color: Colors.text, fontSize: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  sendBtn: { borderRadius: BorderRadius.md, overflow: 'hidden' },
  sendGradient: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: BorderRadius.md },
});
