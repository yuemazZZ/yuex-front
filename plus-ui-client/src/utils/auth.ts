const TokenKey = 'Admin-Token';

const tokenStorage = useStorage<null | string>(TokenKey, null);

/**
 * 获取 Token
 */
export const getToken = () => tokenStorage.value;

/**
 * 设置 Token
 */
export const setToken = (access_token: string) => (tokenStorage.value = access_token);

/**
 * 移除 Token
 */
export const removeToken = () => (tokenStorage.value = null);
