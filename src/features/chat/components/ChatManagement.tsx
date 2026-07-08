import { useState, useRef, useEffect } from 'react';
import { Send, Circle } from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { getChatRooms, getChatMessages, closeChatRoom } from '../api/chat';
import type { ChatRoomDto, ChatMsgDto } from '../api/chat';

interface RoomWithMessages extends ChatRoomDto {
  messages: ChatMsgDto[];
  unread: number;
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

const STATUS_META = {
  WAITING: { label: '대기 중', color: 'text-amber-500', dot: 'bg-amber-400' },
  ACTIVE:  { label: '상담 중', color: 'text-emerald-600', dot: 'bg-emerald-400' },
  CLOSED:  { label: '종료',   color: 'text-slate-400',   dot: 'bg-slate-300' },
};

export default function ChatManagement() {
  const [rooms, setRooms] = useState<RoomWithMessages[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'WAITING' | 'ACTIVE' | 'CLOSED'>('ALL');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stompRef = useRef<Client | null>(null);
  const roomSubRef = useRef<{ unsubscribe: () => void } | null>(null);

  const selected = rooms.find(r => r.roomId === selectedId) ?? null;

  useEffect(() => {
    async function loadRooms() {
      try {
        const data = await getChatRooms();
        setRooms(data.map(r => ({ ...r, messages: [], unread: 0 })));
        if (data.length > 0) setSelectedId(data[0].roomId);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    loadRooms();

    const client = new Client({
      webSocketFactory: () => new SockJS(`${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/ws`),
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe('/topic/admin/rooms', frame => {
          const newRoom: ChatRoomDto = JSON.parse(frame.body);
          setRooms(prev => {
            if (prev.some(r => r.roomId === newRoom.roomId)) return prev;
            return [{ ...newRoom, messages: [], unread: 1 }, ...prev];
          });
        });
      },
    });
    client.activate();
    stompRef.current = client;

    return () => { client.deactivate(); };
  }, []);

  useEffect(() => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, [selected?.messages.length]);

  useEffect(() => {
    if (!selectedId || !stompRef.current) return;

    roomSubRef.current?.unsubscribe();

    // 메시지 이력 로드
    getChatMessages(selectedId).then(msgs => {
      setRooms(prev => prev.map(r => r.roomId === selectedId ? { ...r, messages: msgs, unread: 0 } : r));
    });

    // 해당 채팅방 구독
    const subscribe = () => {
      if (!stompRef.current?.connected) return;
      const sub = stompRef.current.subscribe(`/topic/chat/${selectedId}`, frame => {
        const msg: ChatMsgDto = JSON.parse(frame.body);
        setRooms(prev => prev.map(r => {
          if (r.roomId !== msg.roomId) return r;
          if (r.messages.some(m => m.messageId === msg.messageId)) return r;
          const nextStatus =
            msg.senderType === 'SYSTEM' && msg.content.includes('종료') ? 'CLOSED' :
            msg.senderType === 'AGENT' && r.status === 'WAITING' ? 'ACTIVE' :
            r.status;
          const updated: RoomWithMessages = {
            ...r,
            messages: [...r.messages, msg],
            status: nextStatus,
          };
          return updated;
        }));
      });
      roomSubRef.current = sub;
    };

    if (stompRef.current.connected) {
      subscribe();
    } else {
      const prev = stompRef.current.onConnect;
      stompRef.current.onConnect = (frame) => {
        prev?.(frame);
        subscribe();
      };
    }
  }, [selectedId]);

  function handleSelect(roomId: number) {
    setSelectedId(roomId);
    setRooms(prev => prev.map(r => r.roomId === roomId ? { ...r, unread: 0 } : r));
    setInput('');
  }

  function sendReply() {
    const text = input.trim();
    if (!text || !selected || selected.status === 'CLOSED' || !stompRef.current?.connected) return;
    stompRef.current.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({ roomId: selected.roomId, senderType: 'AGENT', content: text }),
    });
    setInput('');
  }

  async function handleCloseRoom() {
    if (!selected) return;
    if (!window.confirm(`${selected.userName}님의 채팅을 종료하시겠습니까?`)) return;
    try {
      await closeChatRoom(selected.roomId);
      setRooms(prev => prev.map(r => r.roomId === selected.roomId ? { ...r, status: 'CLOSED' } : r));
    } catch { /* ignore */ }
  }

  const filtered = rooms.filter(r => filter === 'ALL' || r.status === filter);
  const waitingCount = rooms.filter(r => r.status === 'WAITING').length;

  if (loading) return <div className="text-center py-16 text-slate-400 text-sm">불러오는 중...</div>;

  return (
    <div className="flex h-[640px] -m-6 overflow-hidden rounded-xl">
      {/* 좌측: 채팅방 목록 */}
      <div className="w-64 flex-shrink-0 border-r border-slate-200 flex flex-col bg-slate-50">
        <div className="px-4 py-3 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-800">채팅 상담</h3>
            {waitingCount > 0 && (
              <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full">대기 {waitingCount}</span>
            )}
          </div>
          <div className="flex gap-1">
            {(['ALL', 'WAITING', 'ACTIVE', 'CLOSED'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`flex-1 py-1 text-[10px] font-medium rounded transition-colors ${filter === f ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {f === 'ALL' ? '전체' : STATUS_META[f].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">채팅방이 없습니다</p>
          ) : filtered.map(room => {
            const meta = STATUS_META[room.status];
            return (
              <button key={room.roomId} onClick={() => handleSelect(room.roomId)}
                className={`w-full text-left px-4 py-3 border-b border-slate-100 hover:bg-white transition-colors ${selectedId === room.roomId ? 'bg-white border-l-2 border-l-sky-500' : ''}`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-sm font-semibold text-slate-800">{room.userName}</span>
                  <div className="flex items-center gap-1.5">
                    {room.unread > 0 && (
                      <span className="w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{room.unread}</span>
                    )}
                    <Circle className={`w-2 h-2 fill-current ${meta.color}`} />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">{meta.label} · {timeLabel(room.createdAt)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 우측: 채팅 내용 */}
      <div className="flex-1 flex flex-col bg-white">
        {selected ? (
          <>
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <div>
                <p className="text-sm font-bold text-slate-800">{selected.userName}</p>
                <p className={`text-xs ${STATUS_META[selected.status].color}`}>{STATUS_META[selected.status].label}</p>
              </div>
              {selected.status !== 'CLOSED' && (
                <button onClick={handleCloseRoom}
                  className="px-3 py-1.5 text-xs font-medium text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                >
                  채팅 종료
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50">
              {selected.messages.map(msg => (
                <div key={msg.messageId}>
                  {msg.senderType === 'SYSTEM' && (
                    <div className="flex justify-center">
                      <span className="text-[10px] text-slate-400 bg-slate-200 rounded-full px-3 py-1">{msg.content}</span>
                    </div>
                  )}
                  {msg.senderType === 'USER' && (
                    <div className="flex items-end gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-300 flex items-center justify-center text-xs font-bold text-slate-600 flex-shrink-0">
                        {selected.userName[0]}
                      </div>
                      <div className="max-w-[70%]">
                        <div className="bg-white rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm border border-slate-100">
                          <p className="text-xs text-slate-700 whitespace-pre-line">{msg.content}</p>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 ml-1">{timeLabel(msg.sentAt)}</p>
                      </div>
                    </div>
                  )}
                  {msg.senderType === 'AGENT' && (
                    <div className="flex items-end justify-end gap-2">
                      <div className="max-w-[70%]">
                        <div className="bg-sky-600 rounded-2xl rounded-br-sm px-3 py-2">
                          <p className="text-xs text-white whitespace-pre-line">{msg.content}</p>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 text-right mr-1">{timeLabel(msg.sentAt)}</p>
                      </div>
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-500 to-emerald-400 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">관</div>
                    </div>
                  )}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <div className="px-4 py-3 border-t border-slate-200 flex-shrink-0">
              {selected.status === 'CLOSED' ? (
                <p className="text-xs text-slate-400 text-center py-1">종료된 채팅입니다.</p>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="답변을 입력하세요... (Enter 전송)"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                    className="flex-1 text-sm bg-slate-100 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-colors"
                  />
                  <button onClick={sendReply} disabled={!input.trim()}
                    className="w-10 h-10 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 rounded-xl flex items-center justify-center transition-colors"
                  >
                    <Send className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-slate-400">채팅방을 선택하세요</p>
          </div>
        )}
      </div>
    </div>
  );
}
