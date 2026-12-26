import { pool } from '../db/pool.js';
import { localStore, saveLocalStore } from '../db/localStore.js';
import { socketService } from './socketService.js';
import { smsService } from './smsService.js';
import { getUserWhereClause } from '../middleware/auth.js';

const isUuid = (val?: string): boolean =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

export interface PushNotificationPayload {
  recipientId: string;
  recipientPhone?: string;
  recipientPushToken?: string;
  title: string;
  body: string;
  data: Record<string, string>;
}

// Persistent local token cache (userId -> pushToken)
const tokenCache: Record<string, string> = localStore.pushTokens;

export class NotificationService {
  /**
   * Save / register mobile Expo push token for a user
   */
  async registerPushToken(userId: string, pushToken: string): Promise<boolean> {
    if (!userId || !pushToken) return false;

    tokenCache[userId] = pushToken;
    saveLocalStore();

    const lookup = getUserWhereClause(userId);
    if (pool && lookup) {
      try {
        await pool.query(
          `UPDATE users SET push_token = $1 WHERE ${lookup.column} = $2;`,
          [pushToken, lookup.value]
        );
      } catch (err: any) {
        console.warn('⚠️ Could not persist push token to database:', err.message);
      }
    }

    console.log(`📲 Registered push token for user ${userId}: ${pushToken.slice(0, 20)}...`);
    return true;
  }

  /**
   * Retrieve push token for a user
   */
  async getPushToken(userId: string): Promise<string | null> {
    if (tokenCache[userId]) return tokenCache[userId];

    const lookup = getUserWhereClause(userId);
    if (pool && lookup) {
      try {
        const res = await pool.query(`SELECT push_token FROM users WHERE ${lookup.column} = $1;`, [lookup.value]);
        if (res.rows.length > 0 && res.rows[0].push_token) {
          tokenCache[userId] = res.rows[0].push_token;
          return res.rows[0].push_token;
        }
      } catch {
        // Fallback
      }
    }

    return null;
  }

  /**
   * Send Expo Push Notification via Expo Gateway (rings device even with app closed)
   */
  async sendExpoPush(pushTokens: string[], title: string, body: string, data: Record<string, any> = {}): Promise<void> {
    const validTokens = pushTokens.filter(t => typeof t === 'string' && (t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken[')));
    if (validTokens.length === 0) return;

    const messages = validTokens.map(to => ({
      to,
      sound: 'default',
      title,
      body,
      data,
      priority: 'high',
      channelId: 'emergency-dispatch',
    }));

    try {
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });
      console.log(`🚀 Dispatched ${messages.length} Expo push notifications successfully.`);
    } catch (err: any) {
      console.warn('⚠️ Error sending Expo push notifications:', err.message);
    }
  }

  /**
   * Dispatch urgent blood request notification to a matched donor
   */
  async sendDonorDispatch(payload: PushNotificationPayload): Promise<{ delivered: boolean; channel: string }> {
    const { recipientId, recipientPhone, title, body, data } = payload;

    console.log(`\n🚨 [NOTIFICATION DISPATCH] ---------------------------------`);
    console.log(`📱 Push Title: ${title}`);
    console.log(`💬 Push Body:  ${body}`);
    console.log(`🎯 Recipient:  ${recipientId} (${recipientPhone || 'No Phone'})`);
    console.log(`-----------------------------------------------------------\n`);

    // 1. Deliver in real-time via Socket.io
    socketService.notifyUser(recipientId, 'notification:push', {
      title,
      body,
      data,
      sentAt: new Date().toISOString(),
    });

    // 2. Deliver via Expo Push Gateway if token available
    const pushToken = payload.recipientPushToken || (await this.getPushToken(recipientId));
    if (pushToken) {
      await this.sendExpoPush([pushToken], title, body, data);
    }

    // 3. Persist to database if connected and IDs are valid UUIDs
    if (pool && isUuid(data.requestId) && isUuid(recipientId)) {
      try {
        await pool.query(
          `
          INSERT INTO request_responses (request_id, donor_id, status)
          VALUES ($1, $2, 'notified')
          ON CONFLICT (request_id, donor_id) DO NOTHING;
        `,
          [data.requestId, recipientId]
        );
      } catch (_err) {
        // Safe fallback
      }
    }

    return { delivered: true, channel: 'expo-push+socket' };
  }

  /**
   * Batch dispatch to all matched donors
   */
  async dispatchToMatchedDonors(request: any, matchedDonors: any[]): Promise<number> {
    const urgencyEmoji = request.urgency === 'critical' ? '🚨 CRITICAL' : '⚡ URGENT';
    const title = `${urgencyEmoji}: ${request.unitsNeeded} units of ${request.bloodGroup} needed!`;
    const body = `Emergency at ${request.hospitalName || request.locationName || 'hospital'}. Tap to view location and respond.`;

    let count = 0;
    const tokensToSend: string[] = [];

    for (const match of matchedDonors) {
      const donor = match.donor || match;

      await this.sendDonorDispatch({
        recipientId: donor.id,
        recipientPhone: donor.phone,
        recipientPushToken: donor.pushToken,
        title,
        body,
        data: {
          requestId: request.id,
          bloodGroup: request.bloodGroup,
          urgency: request.urgency,
          unitsNeeded: String(request.unitsNeeded),
          hospitalId: request.hospitalId || '',
          score: String(match.score || 1.0),
        },
      });

      if (donor.pushToken) {
        tokensToSend.push(donor.pushToken);
      }

      // Dispatch SMS for critical / urgent alerts if phone is on file
      if (donor.phone && (request.urgency === 'critical' || request.urgency === 'urgent')) {
        await smsService.sendDispatchAlert(
          donor.phone,
          request.bloodGroup,
          request.unitsNeeded,
          request.hospitalName || request.locationName || 'Medical Center',
          request.id
        );
      }

      count++;
    }

    // Batch push if collected
    if (tokensToSend.length > 0) {
      await this.sendExpoPush(tokensToSend, title, body, { requestId: request.id });
    }

    return count;
  }
}

export const notificationService = new NotificationService();
