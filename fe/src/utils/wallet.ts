import type { ConnectedWallet } from "@privy-io/react-auth";

export function getPrimaryWalletAddress(
  wallets: ConnectedWallet[] | ConnectedWallet[]
): string | undefined {
  if (!wallets || wallets.length === 0) {
    return undefined;
  }

  const privyWallet = wallets.find(
    (wallet) => wallet.walletClientType === "privy"
  );
  if (privyWallet) {
    return privyWallet.address;
  }

  return wallets[0]?.address || undefined;
}

export function getPrimaryWallet(
  wallets: ConnectedWallet[] | ConnectedWallet[]
): ConnectedWallet | ConnectedWallet | null {
  if (!wallets || wallets.length === 0) {
    return null;
  }

  const privyWallet = wallets.find(
    (wallet) => wallet.walletClientType === "privy"
  );
  if (privyWallet) {
    return privyWallet;
  }

  return wallets[0] || null;
}

export function getPrimarySolanaWalletAddress(
  wallets: ConnectedWallet[]
): string | undefined {
  if (!wallets || wallets.length === 0) {
    return undefined;
  }

  const privyWallet = wallets.find(
    (wallet) => wallet.walletClientType === "privy"
  );
  if (privyWallet) {
    return privyWallet.address;
  }

  return wallets[0]?.address || undefined;
}

export function getPrimarySolanaWallet(
  wallets: ConnectedWallet[]
): ConnectedWallet | null {
  if (!wallets || wallets.length === 0) {
    return null;
  }

  const privyWallet = wallets.find(
    (wallet) => wallet.walletClientType === "privy"
  );
  if (privyWallet) {
    return privyWallet;
  }

  return wallets[0] || null;
}
