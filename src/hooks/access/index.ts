import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { useUserStore } from "@/store/user-store";
import type { AccessCreateData, AccessUpdateData } from "@/helpers/access";
import type {
  AccessRecord,
  AccessCreateResult,
  AccessInviteResult,
  UseAccessResendInviteResult,
  UseAccessListResult,
  UseAccessCreateResult,
  UseAccessUpdateResult,
  UseAccessDeleteResult,
} from "./types";

const ENDPOINT = "/api/admin/access";

/** Query keys of the /admin page. */
const accessKeys = {
  list: ["admin", "access"] as const,
};

/** Loads every allowed e-mail with its level (owners and admins only). */
function useAccessList(): UseAccessListResult {
  const isLoaded = useUserStore((state) => state.isLoaded);

  const query = useQuery({
    queryKey: accessKeys.list,
    queryFn: () => requestJson<AccessRecord[]>(ENDPOINT, "Falha ao carregar os acessos"),
    enabled: isLoaded,
  });

  const items = useMemo(() => query.data ?? [], [query.data]);

  return {
    items,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** Gives a new e-mail access and adds it to the cached list. */
function useAccessCreate(): UseAccessCreateResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<AccessCreateResult, Error, AccessCreateData>({
    mutationFn: (params) =>
      requestJson<AccessCreateResult>(ENDPOINT, "Falha ao liberar o acesso", "POST", params),
    onSuccess: (created) => {
      // The cache keeps plain records; the e-mail outcome is only for the toast
      const { email_sent: _sent, email_error: _error, ...record } = created;
      queryClient.setQueryData<AccessRecord[]>(accessKeys.list, (items = []) => [
        ...items.filter((item) => item.id_allowed_user !== record.id_allowed_user),
        record,
      ]);
    },
  });

  return { createAccess: mutation.mutateAsync, isCreating: mutation.isPending };
}

/** Changes the level or the access of one e-mail and writes the result into the cache. */
function useAccessUpdate(): UseAccessUpdateResult {
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const mutation = useMutation<AccessRecord, Error, AccessUpdateData>({
    mutationFn: (params) =>
      requestJson<AccessRecord>(ENDPOINT, "Falha ao alterar o acesso", "PATCH", params),
    onMutate: ({ id_allowed_user }) => setPendingId(id_allowed_user),
    onSettled: () => setPendingId(null),
    onSuccess: (updated) => {
      queryClient.setQueryData<AccessRecord[]>(accessKeys.list, (items = []) =>
        items.map((item) => (item.id_allowed_user === updated.id_allowed_user ? updated : item)),
      );
    },
  });

  return { updateAccess: mutation.mutateAsync, pendingId };
}

/** Sends the confirmation e-mail again, with a new link, to a pending access. */
function useAccessResendInvite(): UseAccessResendInviteResult {
  const [pendingId, setPendingId] = useState<string | null>(null);

  const mutation = useMutation<AccessInviteResult, Error, string>({
    mutationFn: (id_allowed_user) =>
      requestJson<AccessInviteResult>(
        `${ENDPOINT}/invite`,
        "Falha ao reenviar o e-mail",
        "POST",
        { id_allowed_user },
      ),
    onMutate: (id) => setPendingId(id),
    onSettled: () => setPendingId(null),
  });

  return { resendInvite: mutation.mutateAsync, pendingId };
}

/** Deletes an e-mail (already without access) from the list. */
function useAccessDelete(): UseAccessDeleteResult {
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const mutation = useMutation<{ id_allowed_user: string }, Error, string>({
    mutationFn: (id) =>
      requestJson<{ id_allowed_user: string }>(
        `${ENDPOINT}?id=${encodeURIComponent(id)}`,
        "Falha ao excluir o e-mail",
        "DELETE",
      ),
    onMutate: (id) => setPendingId(id),
    onSettled: () => setPendingId(null),
    onSuccess: ({ id_allowed_user }) => {
      queryClient.setQueryData<AccessRecord[]>(accessKeys.list, (items = []) =>
        items.filter((item) => item.id_allowed_user !== id_allowed_user),
      );
    },
  });

  return {
    deleteAccess: async (id) => {
      await mutation.mutateAsync(id);
    },
    pendingId,
  };
}

// Re-export types
export type {
  AccessRecord,
  AccessCreateResult,
  AccessInviteResult,
  UseAccessResendInviteResult,
  UseAccessListResult,
  UseAccessCreateResult,
  UseAccessUpdateResult,
  UseAccessDeleteResult,
} from "./types";

// Internal exports
export {
  accessKeys,
  useAccessList,
  useAccessCreate,
  useAccessUpdate,
  useAccessResendInvite,
  useAccessDelete,
};
