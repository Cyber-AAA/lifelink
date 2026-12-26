import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { io, Socket } from 'socket.io-client';
import Colors from '../../constants/Colors';
import { authService, chatService, clearStoredToken, getStoredToken, SOCKET_URL } from '../../services/api';
import { showAlert } from '../../utils/alert';

interface Message {
  id: string;
  requestId: string;
  senderId?: string;
  senderName?: string;
  message: string;
  createdAt: string;
  isMe?: boolean;
}

const QUICK_REPLIES = [
  '🚗 On my way now!',
  '🏥 Arrived at Blood Bank desk',
  '📍 What is the exact room / bed #?',
  '✅ Transfusion completed',
];

export default function ChatScreen() {
  const router = useRouter();
  const { requestId } = useLocalSearchParams<{ requestId: string }>();

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [mySenderId, setMySenderId] = useState('user_demo_me');
  const [mySenderName, setMySenderName] = useState('LifeLink Member');

  const socketRef = useRef<Socket | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    authService
      .getMe()
      .then((res) => {
        if (res?.data?.id) setMySenderId(res.data.id);
        if (res?.data?.name) setMySenderName(res.data.name);
      })
      .catch(() => {
        // Keep fallback identity if offline
      });
  }, []);

  // 1. Load historical messages
  const loadHistory = useCallback(async () => {
    if (!requestId) return;
    try {
      const res = await chatService.getChatHistory(requestId);
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map((m: any) => ({
          ...m,
          isMe: m.senderId === mySenderId || m.senderName === mySenderName,
        }));
        setMessages(mapped);
      } else {
        // Fallback welcoming message
        setMessages([
          {
            id: 'init-1',
            requestId,
            senderId: 'hospital-desk',
            senderName: 'Emergency Coordinator',
            message: 'Emergency request opened. Please coordinate arrival, donor eligibility, and bedside location here.',
            createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
            isMe: false,
          },
        ]);
      }
    } catch {
      setMessages([
        {
          id: 'init-fallback',
          requestId,
          senderId: 'hospital-desk',
          senderName: 'Emergency Coordinator',
          message: 'Direct channel established. Responders please confirm estimated time of arrival.',
          createdAt: new Date().toISOString(),
          isMe: false,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  // 2. Setup WebSocket connection
  useEffect(() => {
    loadHistory();

    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
      reconnectionAttempts: 3,
      timeout: 4000,
    });
    socketRef.current = socket;

    socket.on('connect', async () => {
      setConnected(true);
      const token = await getStoredToken();
      if (token) {
        socket.emit('register-user', { token });
      }
      socket.emit('join-request-room', { requestId });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('chat:message', (newMsg: Message) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [
          ...prev,
          {
            ...newMsg,
            isMe: newMsg.senderId === mySenderId || newMsg.senderName === mySenderName,
          },
        ];
      });
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });

    socket.on('chat:error', (err: { message: string }) => {
      showAlert('Chat Notice', err.message || 'Permission denied.');
    });

    socket.on('auth:error', async (err: { message?: string }) => {
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('invalid') || msg.includes('expired')) {
        await clearStoredToken();
      }
    });

    return () => {
      if (requestId) {
        socket.emit('leave-request-room', { requestId });
      }
      socket.disconnect();
    };
  }, [requestId, loadHistory]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !requestId) return;

    setInputText('');
    setSending(true);

    const tempMsg: Message = {
      id: `local-${Date.now()}`,
      requestId,
      senderId: mySenderId,
      senderName: mySenderName,
      message: text,
      createdAt: new Date().toISOString(),
      isMe: true,
    };

    setMessages((prev) => [...prev, tempMsg]);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      // REST endpoint persists message and broadcasts via Socket.io to the request room
      await chatService.sendMessage(requestId, text, mySenderName);
    } catch {
      // Fallback to authenticated WebSocket if REST fails
      if (socketRef.current?.connected) {
        socketRef.current.emit('chat:send', {
          requestId,
          senderName: mySenderName,
          message: text,
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Emergency Chat Room</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, connected ? styles.dotOnline : styles.dotOffline]} />
              <Text style={styles.statusText}>{connected ? 'Real-Time WebSocket' : 'Secure REST Sync'}</Text>
            </View>
          </View>
          <View style={{ width: 50 }} />
        </View>

        {/* Case Banner */}
        <View style={styles.contextBanner}>
          <Text style={styles.contextIcon}>🚨</Text>
          <Text style={styles.contextText}>
            Coordinating for Emergency Requisition #{requestId?.slice(0, 8).toUpperCase()}
          </Text>
        </View>

        {/* Chat History List */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Syncing message thread...</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messageList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            renderItem={({ item }) => {
              const isMe = Boolean(item.isMe || item.senderId === mySenderId || item.senderName === mySenderName);
              const time = new Date(item.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <View style={[styles.messageRow, isMe ? styles.rowMe : styles.rowThem]}>
                  <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                    {!isMe && <Text style={styles.senderName}>{item.senderName || 'Coordinator'}</Text>}
                    <Text style={[styles.messageText, isMe ? styles.textMe : styles.textThem]}>
                      {item.message}
                    </Text>
                    <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeThem]}>
                      {time}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Quick Replies Bar */}
        <View style={styles.quickReplyContainer}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={QUICK_REPLIES}
            keyExtractor={(item) => item}
            contentContainerStyle={styles.quickScroll}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.quickChip}
                onPress={() => handleSend(item)}
              >
                <Text style={styles.quickChipText}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Type your message or ETA..."
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            disabled={!inputText.trim() || sending}
            onPress={() => handleSend()}
            activeOpacity={0.8}
          >
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 24 : 12,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotOnline: {
    backgroundColor: '#10B981',
  },
  dotOffline: {
    backgroundColor: '#3B82F6',
  },
  statusText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  contextBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
    gap: 8,
  },
  contextIcon: {
    fontSize: 14,
  },
  contextText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  messageList: {
    padding: 16,
    gap: 12,
  },
  messageRow: {
    flexDirection: 'row',
  },
  rowMe: {
    justifyContent: 'flex-end',
  },
  rowThem: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  bubbleMe: {
    backgroundColor: '#DC2626',
    borderBottomRightRadius: 2,
  },
  bubbleThem: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  senderName: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  textMe: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  textThem: {
    color: '#0F172A',
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeMe: {
    color: '#FECACA',
  },
  timeThem: {
    color: '#94A3B8',
  },
  quickReplyContainer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 8,
  },
  quickScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
    maxHeight: 90,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sendBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  sendBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
