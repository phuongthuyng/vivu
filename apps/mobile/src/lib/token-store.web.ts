/** Web build (used for quick previews): sessionStorage, cleared when the tab closes. */
const KEY = 'vivu.refresh-token';

export const tokenStore = {
  get: async () => sessionStorage.getItem(KEY),
  set: async (value: string) => sessionStorage.setItem(KEY, value),
  clear: async () => sessionStorage.removeItem(KEY),
};
