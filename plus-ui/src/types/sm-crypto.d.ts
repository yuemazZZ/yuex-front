/**
 * sm-crypto 的最小类型声明。
 *
 * 只声明本项目实际用到的 SM2 接口：
 * - 公钥为 Hex（04 开头 130 位），私钥为 Hex（64 位）
 * - doEncrypt 返回不带 04 前缀的 C1C3C2 密文（Hex）
 * - doDecrypt 入参也不带 04 前缀，解密失败时返回空串而非抛异常
 */
declare module 'sm-crypto' {
  /** SM2 加解密 */
  export const sm2: {
    /**
     * 加密
     *
     * @param msg        待加密明文
     * @param publicKey  Hex 公钥
     * @param cipherMode 0: C1C2C3 / 1: C1C3C2（默认 1）
     * @returns Hex 密文（不带 04 前缀）
     */
    doEncrypt(msg: string, publicKey: string, cipherMode?: 0 | 1): string;
    /**
     * 解密
     *
     * @param encryptData Hex 密文（不带 04 前缀）
     * @param privateKey  Hex 私钥
     * @param cipherMode  0: C1C2C3 / 1: C1C3C2（默认 1）
     * @returns 解密后的明文，失败时返回空串
     */
    doDecrypt(encryptData: string, privateKey: string, cipherMode?: 0 | 1): string;
    /**
     * 生成 SM2 密钥对
     *
     * @returns publicKey 带 04 前缀 130 位；privateKey 64 位
     */
    generateKeyPairHex(): { publicKey: string; privateKey: string };
  };
}
