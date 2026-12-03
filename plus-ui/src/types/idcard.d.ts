declare module 'idcard' {
  interface IdCardAreaInfo {
    code: string;
    text: string;
  }

  interface IdCardInfo {
    valid: boolean;
    gender?: 'M' | 'F';
    birthday?: number | string;
    province?: IdCardAreaInfo;
    city?: IdCardAreaInfo;
    area?: IdCardAreaInfo;
    cardType?: number;
    cardText?: string;
    address?: string;
    age?: number;
    constellation?: string;
  }

  interface IdCardUpgradeResult {
    code: number;
    msg: string;
    card?: string;
  }

  interface IdCardApi {
    verify(idcard: string): boolean;
    info(idcard: string): IdCardInfo;
    generateIdcard(): string;
    constellation(birthday: number | string, split?: string): string;
    getAge(birthday: number | string): number;
    upgrade15To18(idcard: string | number): IdCardUpgradeResult;
  }

  const idCard: IdCardApi;
  export default idCard;
}
