const BASE = 'https://api.justmkt.shop/api/chat';

export interface ChatRoomDto {
  roomId: number;
  loginId: string | null;
  userName: string;
  status: 'WAITING' | 'ACTIVE' | 'CLOSED';
  createdAt: string;
  closedAt: string | null;
}

export interface ChatMsgDto {
  messageId: number;
  roomId: number;
  senderType: 'USER' | 'AGENT' | 'SYSTEM';
  content: string;
  sentAt: string;
}

export async function createChatRoom(data: { userName: string; loginId?: string }): Promise<ChatRoomDto> {
  const res = await fetch(`${BASE}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('채팅방 생성에 실패했습니다.');
  const json = await res.json();
  return json.data;
}

export async function getChatRooms(): Promise<ChatRoomDto[]> {
  const res = await fetch(`${BASE}/rooms`);
  if (!res.ok) throw new Error('채팅방 목록을 불러오지 못했습니다.');
  const json = await res.json();
  return json.data;
}

export async function getChatMessages(roomId: number): Promise<ChatMsgDto[]> {
  const res = await fetch(`${BASE}/rooms/${roomId}/messages`);
  if (!res.ok) throw new Error('채팅 이력을 불러오지 못했습니다.');
  const json = await res.json();
  return json.data;
}

export async function closeChatRoom(roomId: number): Promise<void> {
  const res = await fetch(`${BASE}/rooms/${roomId}/close`, { method: 'PATCH' });
  if (!res.ok) throw new Error('채팅 종료에 실패했습니다.');
}
