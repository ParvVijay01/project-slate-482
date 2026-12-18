const crypto = require("crypto");

const ALGO = "aes-256-gcm";
const KEY = Buffer.from(process.env.SECRET_MASTER_KEY, "base64"); // must be 32 bytes

if (KEY.length !== 32) {
  throw new Error("SECRET_MASTER_KEY must be base64-encoded 32 bytes");
}

exports.encryptText = (plaintext) => {
  const iv = crypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return {
    cipherTextB64: encrypted.toString("base64"),
    ivB64: iv.toString("base64"),
    tagB64: authTag.toString("base64"),
  };
};

exports.decryptText = (cipherTextB64, ivB64, tagB64) => {
  const encrypted = Buffer.from(cipherTextB64, "base64");
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  const str = decrypted.toString("utf8");
  const lstFive = str.slice(-7);
  return lstFive.padStart(str.length, "*");
};
exports.decryptTextSecret = (cipherTextB64, ivB64, tagB64) => {
  const encrypted = Buffer.from(cipherTextB64, "base64");
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
};
