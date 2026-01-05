// awsaes.js
import crypto from "crypto";
import { KMSClient, GenerateDataKeyCommand, DecryptCommand } from "@aws-sdk/client-kms";

// KMS client
const kms = new KMSClient({ region: process.env.AWS_REGION });
const OTP_TTL_SECONDS = 5 * 60; // 5 min TTL

// Generate OTP, encrypt it with AES-GCM using KMS data key
export async function generateOtp() {
  // 1️⃣ Generate 6-digit OTP
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");

  // 2️⃣ Request a data key from KMS
  const { Plaintext, CiphertextBlob } = await kms.send(
    new GenerateDataKeyCommand({ KeyId: process.env.KMS_KEY_ID, KeySpec: "AES_256" })
  );

  // 3️⃣ Encrypt OTP using AES-GCM
  const iv = crypto.randomBytes(12); // 12 bytes IV for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", Plaintext, iv);
  const ciphertext = Buffer.concat([cipher.update(otp, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    otp, // keep for sending via SMS/email
    encryptedOtp: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    tag: authTag.toString("base64"),
    encryptedDataKey: Buffer.from(CiphertextBlob).toString("base64"),
    expiresAt: Date.now() + OTP_TTL_SECONDS * 1000,
  };
}

// Decrypt OTP for verification
export async function verifyOtp(encryptedDataKeyB64, ivB64, tagB64, ciphertextB64, otpSubmitted) {
  try {
    // 1️⃣ Decrypt data key via KMS
    const { Plaintext: dataKey } = await kms.send(
      new DecryptCommand({ CiphertextBlob: Buffer.from(encryptedDataKeyB64, "base64") })
    );

    // 2️⃣ Decrypt OTP
    const decipher = crypto.createDecipheriv("aes-256-gcm", dataKey, Buffer.from(ivB64, "base64"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const decryptedOtp = Buffer.concat([decipher.update(Buffer.from(ciphertextB64, "base64")), decipher.final()]).toString("utf8");

    // 3️⃣ Compare
    if (decryptedOtp === otpSubmitted) return true;
    return false;
  } catch (err) {
    console.error("OTP verification failed:", err);
    return false;
  }
}
