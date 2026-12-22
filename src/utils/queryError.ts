import { WORKSPACE_CHANGED_CODE } from "@/constants/workspace";

export const isUnavailableQueryData = (error: unknown): boolean =>
  error instanceof Error &&
  (("status" in error &&
    (error.status === 401 || error.status === 403 || error.status === 404)) ||
    ("code" in error && error.code === WORKSPACE_CHANGED_CODE));
