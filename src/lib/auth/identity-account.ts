import type { AdapterAccount } from "next-auth/adapters";

/** Identity login needs the provider/account IDs; API tokens are not used by this app. */
export function identityAccountForStorage(account: AdapterAccount): AdapterAccount {
  return {
    type: account.type,
    provider: account.provider,
    providerAccountId: account.providerAccountId,
    userId: account.userId,
  };
}
