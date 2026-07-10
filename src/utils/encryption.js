import JSEncrypt from 'jsencrypt';

/**
 * Encrypts data using RSA Public Key.
 * @param {string} data - The raw string to encrypt
 * @param {string} publicKey - The RSA public key
 * @returns {string} - The Base64 encrypted string, or the raw data if encryption fails.
 */
export const encryptCardData = (data, publicKey) => {
  if (!data || !publicKey) return data;
  
  try {
    let formattedKey = publicKey.trim();
    if (!formattedKey.includes('-----BEGIN PUBLIC KEY-----')) {
      formattedKey = `-----BEGIN PUBLIC KEY-----\n${formattedKey}\n-----END PUBLIC KEY-----`;
    }

    const encryptor = new JSEncrypt();
    encryptor.setPublicKey(formattedKey);
    
    const encrypted = encryptor.encrypt(data);
    if (!encrypted) return data; // fallback to raw if jsencrypt returns false/null
    
    // Some payment gateways strictly reject base64 strings with newlines
    return encrypted.replace(/\n|\r/g, "");
  } catch (error) {
    console.error("Encryption failed:", error);
    return data;
  }
};
