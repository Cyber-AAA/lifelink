import { pool } from '../db/pool.js';
import { memoryResponses, memoryRequestPermissions } from '../routes/requests.routes.js';

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

export async function canUserChatOnRequest(
  requestId: string,
  senderId?: string
): Promise<{ allowed: boolean; reason?: string }> {
  if (!senderId) {
    return { allowed: false, reason: 'Authentication required to chat.' };
  }

  let chatPermission = 'all';
  let requesterId: string | null = null;
  let loadedFromDb = false;

  if (pool && isUuid(requestId)) {
    try {
      const res = await pool.query(
        'SELECT requester_id AS "requesterId", chat_permission AS "chatPermission" FROM blood_requests WHERE id = $1',
        [requestId]
      );
      if (res.rows.length > 0) {
        requesterId = res.rows[0].requesterId;
        chatPermission = res.rows[0].chatPermission || 'all';
        loadedFromDb = true;
      }
    } catch (err: any) {
      console.warn('⚠️ Could not check request chat permission:', err.message);
    }
  }

  if (!loadedFromDb && memoryRequestPermissions[requestId]) {
    requesterId = memoryRequestPermissions[requestId].requesterId;
    chatPermission = memoryRequestPermissions[requestId].chatPermission;
  }

  // If chat is open to all, allow
  if (chatPermission === 'all') {
    return { allowed: true };
  }

  // If restricted to accepted donors only:
  // 1. Is the sender the requester?
  if (requesterId && senderId === requesterId) {
    return { allowed: true };
  }

  // 2. Has this donor accepted the request in PostgreSQL?
  if (pool && isUuid(requestId) && isUuid(senderId)) {
    try {
      const respResult = await pool.query(
        `SELECT 1 FROM request_responses 
         WHERE request_id = $1 AND donor_id = $2 AND status IN ('accepted', 'donated')`,
        [requestId, senderId]
      );
      if (respResult.rows.length > 0) {
        return { allowed: true };
      }
    } catch (err: any) {
      console.warn('⚠️ Could not verify donor response status:', err.message);
    }
  }

  // 3. Has this donor accepted the request in memory cache?
  const inMemoryAccepted = Object.values(memoryResponses).some(
    (r: any) => r.requestId === requestId && r.donorId === senderId && (r.status === 'accepted' || r.status === 'donated')
  );
  if (inMemoryAccepted) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'Chat restricted: You can only message after accepting this blood request.',
  };
}
