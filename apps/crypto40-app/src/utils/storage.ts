interface TokenApproval {
  userAddress: string;
  tokenAddress: string;
  approved: boolean;
}

const TOKEN_APPROVALS_KEY = "token_approvals";

export const getTokenApprovals = (): TokenApproval[] => {
  if (typeof window === "undefined") return [];

  const stored = localStorage.getItem(TOKEN_APPROVALS_KEY);
  if (!stored) return [];

  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
};

export const isTokenApproved = (userAddress: string, tokenAddress: string): boolean => {
  const approvals = getTokenApprovals();

  const isApproved = approvals.some(
    (approval) =>
      approval.userAddress.toLowerCase() === userAddress.toLowerCase() &&
      approval.tokenAddress.toLowerCase() === tokenAddress.toLowerCase() &&
      approval.approved,
  );
  return isApproved;
};

export const saveTokenApproval = (userAddress: string, tokenAddress: string, approved: boolean = true): void => {
  if (typeof window === "undefined") return;

  const approvals = getTokenApprovals();

  // Remove any existing approval for this user/token combination
  const filteredApprovals = approvals.filter(
    (approval) =>
      !(
        approval.userAddress.toLowerCase() === userAddress.toLowerCase() &&
        approval.tokenAddress.toLowerCase() === tokenAddress.toLowerCase()
      ),
  );

  // Add the new approval
  filteredApprovals.push({
    userAddress,
    tokenAddress,
    approved,
  });

  localStorage.setItem(TOKEN_APPROVALS_KEY, JSON.stringify(filteredApprovals));
};
