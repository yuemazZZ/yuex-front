import JSEncrypt from 'jsencrypt';
import { sm2 } from 'sm-crypto';
// 密钥对生成：RSA 可用 http://web.chacuo.net/netrsakeypair ，SM2 可用 sm2.generateKeyPairHex()

// 接口加密算法，必须与后端 api-decrypt.algorithm 保持一致
const algorithm = (import.meta.env.VITE_APP_ENCRYPT_ALGORITHM || 'RSA').toUpperCase();

const publicKey = import.meta.env.VITE_APP_RSA_PUBLIC_KEY;

// 前端不建议存放私钥 不建议解密数据 因为都是透明的意义不大
const privateKey = import.meta.env.VITE_APP_RSA_PRIVATE_KEY;

const sm2PublicKey = import.meta.env.VITE_APP_SM2_PUBLIC_KEY;
const sm2PrivateKey = import.meta.env.VITE_APP_SM2_PRIVATE_KEY;

// SM2 密文统一为 Hex 且带 04 前缀（C1 未压缩点），与后端 Hutool 的输出保持一致
const SM2_C1_PREFIX = '04';

// 加密（RSA 返回 Base64，SM2 返回带 04 前缀的 Hex）
export const encrypt = (txt: string) => {
  if (algorithm === 'SM2') {
    return SM2_C1_PREFIX + sm2.doEncrypt(txt, sm2PublicKey, 1); // C1C3C2
  }
  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(publicKey); // 设置公钥
  return encryptor.encrypt(txt); // 对数据进行加密
};

// 解密（RSA 入参 Base64，SM2 入参带 04 前缀的 Hex）
export const decrypt = (txt: string) => {
  if (algorithm === 'SM2') {
    // sm-crypto 的密文不带 04 前缀，先去掉；它解密失败返回空串，这里转成异常便于排查
    const cipher = txt.startsWith(SM2_C1_PREFIX) ? txt.slice(SM2_C1_PREFIX.length) : txt;
    const plain = sm2.doDecrypt(cipher, sm2PrivateKey, 1);
    if (!plain) {
      throw new Error('SM2 解密失败，请检查前后端 SM2 密钥是否配对');
    }
    return plain;
  }
  const encryptor = new JSEncrypt();
  encryptor.setPrivateKey(privateKey); // 设置私钥
  return encryptor.decrypt(txt); // 对数据进行解密
};
