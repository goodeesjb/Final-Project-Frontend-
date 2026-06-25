import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Minus } from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { createChatRoom, getChatMessages, closeChatRoom } from '../api/chat';
import type { ChatMsgDto } from '../api/chat';

interface Message {
  id: number;
  from: 'user' | 'agent' | 'system';
  text: string;
  time: string;
}

function toLocalTime(iso: string) {
  return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

function msgFromDto(dto: ChatMsgDto): Message {
  return {
    id: dto.messageId,
    from: dto.senderType.toLowerCase() as 'user' | 'agent' | 'system',
    text: dto.content,
    time: toLocalTime(dto.sentAt),
  };
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'naming' | 'chatting'>('idle');
  const [nameInput, setNameInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [unread, setUnread] = useState(0);

  const roomIdRef = useRef<number | null>(null);
  const stompRef = useRef<Client | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function run() {
      if (open && !minimized) {
        setUnread(0);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      }
    }
    run();
  }, [open, minimized, messages]);

  useEffect(() => {
    return () => { stompRef.current?.deactivate(); };
  }, []);

  function getUser() {
    try {
      const s = JSON.parse(localStorage.getItem('grmarket_user') ?? '{}');
      return { loginId: s.loginId ?? '', name: s.name ?? '' };
    } catch { return { loginId: '', name: '' }; }
  }

  async function startChat(userName: string) {
    setPhase('chatting');
    try {
      const { loginId } = getUser();
      const room = await createChatRoom({ userName, loginId: loginId || undefined });
      roomIdRef.current = room.roomId;

      const history = await getChatMessages(room.roomId);
      setMessages(history.map(msgFromDto));

      const client = new Client({
        webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
        reconnectDelay: 5000,
        onConnect: () => {
          client.subscribe(`/topic/chat/${room.roomId}`, frame => {
            const dto: ChatMsgDto = JSON.parse(frame.body);
            const msg = msgFromDto(dto);
            setMessages(prev => {
              if (prev.some(m => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            setUnread(n => (open && !minimized) ? n : n + 1);
          });
        },
      });
      client.activate();
      stompRef.current = client;
    } catch {
      setPhase('idle');
    }
  }

  function handleOpen() {
    setOpen(true);
    setMinimized(false);
    setUnread(0);
    if (phase === 'idle') {
      const { name } = getUser();
      if (name) {
        startChat(name);
      } else {
        setPhase('naming');
      }
    }
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  async function handleClose() {
    if (roomIdRef.current !== null) {
      try { await closeChatRoom(roomIdRef.current); } catch { /* ignore */ }
    }
    stompRef.current?.deactivate();
    stompRef.current = null;
    roomIdRef.current = null;
    setPhase('idle');
    setMessages([]);
    setInput('');
    setOpen(false);
  }

  function sendMessage() {
    const text = input.trim();
    if (!text || !stompRef.current?.connected || roomIdRef.current === null) return;
    stompRef.current.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({ roomId: roomIdRef.current, senderType: 'USER', content: text }),
    });
    setInput('');
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  return (
    <>
      {open && (
        <div className={`fixed bottom-24 right-5 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden transition-all duration-200 ${minimized ? 'h-14' : 'h-[480px]'}`}>
          {/* 헤더 */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-sky-600 to-emerald-500 flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-bold">G</div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 border-2 border-white rounded-full" />
              </div>
              <div>
                <p className="text-white text-xs font-bold leading-none">그냥마켓 상담사</p>
                <p className="text-sky-100 text-[10px] mt-0.5">온라인</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setMinimized(v => !v)} className="w-6 h-6 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 rounded-md transition-colors">
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button onClick={handleClose} className="w-6 h-6 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 rounded-md transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* 이름 입력 단계 */}
              {phase === 'naming' && (
                <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4">
                  <p className="text-sm font-semibold text-slate-700 text-center">채팅을 시작하기 전에<br />이름을 입력해 주세요</p>
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="이름"
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && nameInput.trim()) startChat(nameInput.trim()); }}
                    className="w-full text-sm border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                  <button
                    onClick={() => { if (nameInput.trim()) startChat(nameInput.trim()); }}
                    disabled={!nameInput.trim()}
                    className="w-full py-2.5 bg-sky-600 text-white text-sm font-bold rounded-xl hover:bg-sky-700 disabled:opacity-50"
                  >
                    채팅 시작하기
                  </button>
                </div>
              )}

              {/* 연결 중 */}
              {phase === 'idle' && (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-xs text-slate-400">연결 중...</p>
                </div>
              )}

              {/* 채팅 중 */}
              {phase === 'chatting' && (
                <>
                  <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-slate-50">
                    {messages.map(msg => (
                      <div key={msg.id}>
                        {msg.from === 'system' && (
                          <div className="flex justify-center">
                            <p className="text-[10px] text-slate-400 bg-slate-200 rounded-full px-3 py-1 text-center whitespace-pre-line leading-relaxed">{msg.text}</p>
                          </div>
                        )}
                        {msg.from === 'agent' && (
                          <div className="flex items-end gap-2">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-sky-500 to-emerald-400 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">G</div>
                            <div className="max-w-[75%]">
                              <div className="bg-white rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm border border-slate-100">
                                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{msg.text}</p>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-0.5 ml-1">{msg.time}</p>
                            </div>
                          </div>
                        )}
                        {msg.from === 'user' && (
                          <div className="flex items-end justify-end gap-2">
                            <div className="max-w-[75%]">
                              <div className="bg-sky-600 rounded-2xl rounded-br-sm px-3 py-2">
                                <p className="text-xs text-white whitespace-pre-line leading-relaxed">{msg.text}</p>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-0.5 text-right mr-1">{msg.time}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    <div ref={bottomRef} />
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2.5 border-t border-slate-200 bg-white flex-shrink-0">
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder="메시지를 입력하세요..."
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className="flex-1 text-xs bg-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-colors"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!input.trim()}
                      className="w-8 h-8 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
                    >
                      <Send className="w-3.5 h-3.5 text-white" />
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* 플로팅 버튼 */}
      <button
        onClick={open ? () => setMinimized(v => !v) : handleOpen}
        className="fixed bottom-5 right-5 z-50 w-14 h-14 bg-gradient-to-br from-sky-500 to-emerald-500 hover:from-sky-600 hover:to-emerald-600 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
        title="1:1 채팅 상담"
      >
        <MessageCircle className="w-6 h-6 text-white" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </>
  );
}
