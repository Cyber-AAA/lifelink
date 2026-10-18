import { config } from '../config/env.js';

export interface SendSmsResult {
  success: boolean;
  messageId?: string;
  error?: string;
  simulated?: boolean;
}

export class SmsService {
  private isConfigured(): boolean {
    const { twilioAccountSid, twilioAuthToken, twilioPhoneNumber } = config;
    return (
      Boolean(twilioAccountSid) &&
      Boolean(twilioAuthToken) &&
      Boolean(twilioPhoneNumber) &&
      !twilioAccountSid.includes('xxxx') &&
      !twilioAuthToken.includes('xxxx')
    );
  }

  /**
   * Send a single SMS via Twilio or Fallback Simulator
   */
  async sendSms(to: string, message: string): Promise<SendSmsResult> {
    if (!this.isConfigured()) {
      console.log(`\n📱 [SMS SIMULATOR] ---------------------------------------`);
      console.log(`📤 To:      ${to}`);
      console.log(`✉️  Message: ${message}`);
      console.log(`ℹ️  Status:  Simulated (Add Twilio credentials to .env to send real SMS)`);
      console.log(`---------------------------------------------------------\n`);
      return { success: true, messageId: `mock_sms_${Date.now()}`, simulated: true };
    }

    try {
      const url = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioAccountSid}/Messages.json`;
      const auth = Buffer.from(`${config.twilioAccountSid}:${config.twilioAuthToken}`).toString('base64');

      const body = new URLSearchParams({
        To: to,
        From: config.twilioPhoneNumber,
        Body: message,
      });

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const json: any = await res.json();

      if (!res.ok) {
        console.error('❌ Twilio SMS Error:', json.message || json);
        return { success: false, error: json.message || 'Twilio send failed' };
      }

      console.log(`✅ [Twilio SMS Sent] Message SID: ${json.sid} to ${to}`);
      return { success: true, messageId: json.sid };
    } catch (err: any) {
      console.error('❌ Twilio SMS Exception:', err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Send high-urgency emergency dispatch alert via SMS
   */
  async sendDispatchAlert(
    phone: string,
    bloodGroup: string,
    units: number,
    location: string,
    requestId: string
  ): Promise<SendSmsResult> {
    const message = `🚨 LifeLink EMERGENCY: ${units} units of ${bloodGroup} blood urgently needed at ${location}. Can you help? Respond in app or visit: https://lifelink.app/r/${requestId}`;
    return this.sendSms(phone, message);
  }

  /**
   * Send a 6-digit OTP code for phone number verification
   */
  async sendOtp(phone: string, code: string): Promise<SendSmsResult> {
    const message = `Your LifeLink verification code is: ${code}. Do not share this code with anyone. Valid for 10 minutes.`;
    return this.sendSms(phone, message);
  }
}

export const smsService = new SmsService();
