// utils/sendOtp.js
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const region = process.env.AWS_REGION;

// SES client (for email)
const ses = new SESClient({ region });

// SNS client (for SMS)
const sns = new SNSClient({ region });

export async function sendEmail(to, subject, html) {
  const params = {
    Destination: { ToAddresses: [to] },
    Message: {
      Body: { Html: { Charset: "UTF-8", Data: html } },
      Subject: { Charset: "UTF-8", Data: subject },
    },
    Source: process.env.SES_VERIFIED_EMAIL, // verified SES email
  };

  await ses.send(new SendEmailCommand(params));
}

// Send SMS
export async function sendSms(to, message) {
  const params = {
    PhoneNumber: to, // e.g., +919876543210
    Message: message,
  };

  await sns.send(new PublishCommand(params));
}

// Unified helper: email or SMS
export async function sendOtp({ to, message, type = "email" }) {
  if (type === "sms") {
    await sendSms(to, message);
  } else {
    const subject = "Your OTP Code";
    const html = `<p>Your verification code is: <strong>${message}</strong></p>`;
    await sendEmail(to, subject, html);
  }
}
export default sendOtp;