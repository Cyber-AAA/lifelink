import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  time: string;
  isMe: boolean;
}

function LifeLinkLogoMark({ size = 20 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#B91C1C',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
        <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
        <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export default function DirectChatScreen() {
  const router = useRouter();
  const { requestId } = useLocalSearchParams();
  const rid = (requestId as string) || 'REQ-101';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      senderId: 'hosp',
      senderName: 'NY Rajhansh Emergency Desk',
      message: 'Patient is being prepared for surgery. Please confirm when you arrive at reception.',
      time: '12:04 PM',
      isMe: false,
    },
    {
      id: 'm2',
      senderId: 'me',
      senderName: 'You (Ahmad Raza)',
      message: 'On my way! ETA is 10 minutes, approaching Sector G-8.',
      time: '12:07 PM',
      isMe: true,
    },
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isTypingOther, setIsTypingOther] = useState<string | null>(null);
  const [chatPermission, setChatPermission] = useState<'all' | 'accepted_only'>('all');
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    // Fetch initial chat history
    api.get(`/chat/${rid}`)
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setMessages(res.data.data);
        }
      })
      .catch(() => {});

    // Socket connections (ensure JWT register-user auth before joining room)
    const socket = socketService.getSocket();
    if (socket) {
      void socketService.authenticate();
      socketService.joinRoom(rid);

      socket.on('chat:message', (newMsg: any) => {
        setMessages((prev) => [
          ...prev,
          {
            id: newMsg.id || Date.now().toString(),
            senderId: newMsg.senderId,
            senderName: newMsg.senderName,
            message: newMsg.message,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isMe: newMsg.senderId === 'current_user',
          },
        ]);
        scrollViewRef.current?.scrollToEnd({ animated: true });
      });

      socket.on('chat:typing', ({ userName, isTyping }: any) => {
        setIsTypingOther(isTyping ? userName : null);
      });

      socket.on('chat:permission-changed', ({ permission }: any) => {
        setChatPermission(permission);
      });

      socket.on('chat:error', ({ message }: any) => {
        Alert.alert('Chat Notice', message);
      });
    }

    return () => {
      socket?.off('chat:message');
      socket?.off('chat:typing');
      socket?.off('chat:permission-changed');
      socket?.off('chat:error');
    };
  }, [rid]);

  const handleSend = () => {
    if (!inputMessage.trim()) return;

    const newMsgText = inputMessage.trim();
    setInputMessage('');

    const optimisticMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: 'current_user',
      senderName: 'You',
      message: newMsgText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMe: true,
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    socketService.sendMessage(rid, 'current_user', 'Ahmad Raza', newMsgText);
    scrollViewRef.current?.scrollToEnd({ animated: true });
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Chat Top Bar */}
        <View style={s.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 12H5M12 19l-7-7 7-7"
                stroke="#111827"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <LifeLinkLogoMark size={22} />
            <View style={s.headerTitleCol}>
              <Text style={s.headerTitleText}>
                Life<Text style={{ color: '#B91C1C' }}>Link</Text> • Live Dispatch
              </Text>
              <Text style={s.headerSubText}>Room #{rid} • Verified Direct Line</Text>
            </View>
          </View>

          <View style={s.livePulseBadge}>
            <View style={s.liveDot} />
            <Text style={s.liveText}>LIVE</Text>
          </View>
        </View>

        {/* Messages Stream */}
        <ScrollView
          ref={scrollViewRef}
          style={s.chatList}
          contentContainerStyle={s.chatListContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={s.encryptionNotice}>
            <Text style={s.encryptionNoticeText}>
              🔒 Medical privacy protected. Only responding donors and hospital staff have access.
            </Text>
          </View>

          {messages.map((m) => (
            <View
              key={m.id}
              style={[s.bubbleRow, m.isMe ? s.bubbleRowMe : s.bubbleRowOther]}
            >
              {!m.isMe && (
                <View style={s.senderAvatar}>
                  <Text style={s.senderAvatarText}>{m.senderName.slice(0, 1)}</Text>
                </View>
              )}

              <View
                style={[
                  s.messageBubble,
                  m.isMe ? s.bubbleMe : s.bubbleOther,
                ]}
              >
                {!m.isMe && <Text style={s.senderNameText}>{m.senderName}</Text>}
                <Text style={[s.messageText, m.isMe && s.messageTextMe]}>{m.message}</Text>
                <Text style={[s.timeText, m.isMe && s.timeTextMe]}>{m.time}</Text>
              </View>
            </View>
          ))}

          {isTypingOther && (
            <View style={s.typingIndicator}>
              <Text style={s.typingText}>{isTypingOther} is typing...</Text>
            </View>
          )}
        </ScrollView>

        {/* Input Bar */}
        <View style={s.inputContainer}>
          <TextInput
            style={s.textInput}
            placeholder="Type your emergency update..."
            placeholderTextColor="#9CA3AF"
            value={inputMessage}
            onChangeText={(text) => {
              setInputMessage(text);
              socketService.sendTyping(rid, 'Ahmad Raza', text.length > 0);
            }}
            onSubmitEditing={handleSend}
          />

          <TouchableOpacity
            style={[s.sendBtn, !inputMessage.trim() && s.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputMessage.trim()}
            activeOpacity={0.85}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerSubText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  livePulseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  liveText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#059669',
  },
  chatList: {
    flex: 1,
  },
  chatListContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
    gap: 12,
  },
  encryptionNotice: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    marginBottom: 8,
  },
  encryptionNoticeText: {
    fontSize: 10.5,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 14,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  bubbleRowMe: {
    justifyContent: 'flex-end',
  },
  bubbleRowOther: {
    justifyContent: 'flex-start',
  },
  senderAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  senderAvatarText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
  },
  messageBubble: {
    maxWidth: '78%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  bubbleMe: {
    backgroundColor: '#B91C1C',
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  senderNameText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#B91C1C',
    marginBottom: 2,
  },
  messageText: {
    fontSize: 13,
    color: '#1F2937',
    lineHeight: 17,
  },
  messageTextMe: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  timeText: {
    fontSize: 9.5,
    color: '#9CA3AF',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeTextMe: {
    color: 'rgba(255, 255, 255, 0.75)',
  },
  typingIndicator: {
    paddingVertical: 4,
  },
  typingText: {
    fontSize: 11,
    color: '#B91C1C',
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    height: 44,
    fontSize: 13,
    color: '#111827',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
