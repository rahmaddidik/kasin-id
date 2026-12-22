let binding: { identity: string; onChange: () => void } | undefined;

export const bindWorkspaceRequest = (
  identity: string,
  onChange: () => void,
) => {
  const current = { identity, onChange };
  binding = current;
  return () => {
    if (binding === current) binding = undefined;
  };
};

export const getWorkspaceRequestIdentity = () => binding?.identity;

export const notifyWorkspaceChanged = (identity: string) => {
  if (binding?.identity === identity) binding.onChange();
};
