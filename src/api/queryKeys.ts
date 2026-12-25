export const userQueryKeys = {
  root: ['user'] as const,
  permission: (userId: string) =>
    [...userQueryKeys.root, 'permission', userId] as const,
};

export const programQueryKeys = {
  manageable: (userId?: string) => ['programs', 'manageable', userId] as const,
};
