import { pool } from '../db/pool.js';
import { socketService } from './socketService.js';
import { smsService } from './smsService.js';

export interface PushNotificationPayload {
  recipientId: string;
  recipientPhone?: string;
  title: string;
  body: string;
  data: Record<string, string>;
}

export class NotificationService {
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

    // 2. Persist to database if connected
    if (pool) {
      try {
        await pool.query(
          `
          INSERT INTO request_responses (request_id, donor_id, status)
          VALUES ($1, $2, 'notified')
          ON CONFLICT (id) DO NOTHING;
        `,
          [data.requestId, recipientId]
        );
      } catch (_err) {
        // Safe fallback
      }
    }

    return { delivered: true, channel: 'fcm+socket' };
  }

  /**
   * Batch dispatch to all matched donors
   */
  async dispatchToMatchedDonors(request: any, matchedDonors: any[]): Promise<number> {
    const urgencyEmoji = request.urgency === 'critical' ? '🚨 CRITICAL' : '⚡ URGENT';
    const title = `${urgencyEmoji}: ${request.unitsNeeded} units of ${request.bloodGroup} needed!`;
    const body = `Emergency at ${request.hospitalName || 'hospital'}. Tap to view location and respond.`;

    let count = 0;
    for (const match of matchedDonors) {
      const donor = match.donor || match;
      await this.sendDonorDispatch({
        recipientId: donor.id,
        recipientPhone: donor.phone,
        title,
        body,
        data: {
          requestId: request.id,
          bloodGroup: request.bloodGroup,
          urgency: request.urgency,
          unitsNeeded: String(request.unitsNeeded),
          hospitalId: request.hospitalId,
          score: String(match.score),
        },
      });

      // Dispatch SMS for critical / urgent alerts if phone is on file
      if (donor.phone && (request.urgency === 'critical' || request.urgency === 'urgent')) {
        await smsService.sendDispatchAlert(
          donor.phone,
          request.bloodGroup,
          request.unitsNeeded,
          request.hospitalName || 'Medical Center',
          request.id
        );
      }

      count++;
    }

    return count;
  }
}

export const notificationService = new NotificationService();
