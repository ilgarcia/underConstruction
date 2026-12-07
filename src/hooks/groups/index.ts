import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { useUserStore } from "@/store/user-store";
import type { GroupCreateData, GroupInviteData, GroupUpdateData } from "@/helpers/groups";
import type {
  GroupCreateResult,
  GroupDetail,
  GroupEmailCheckResult,
  GroupListResponse,
  GroupMemberInviteResult,
  GroupMemberRecord,
  UseGroupCreateResult,
  UseGroupDeleteResult,
  UseGroupDetailResult,
  UseGroupEmailCheckResult,
  UseGroupListResult,
  UseGroupMemberInviteResult,
  UseGroupMemberRemoveResult,
  UseGroupMemberResendResult,
  UseGroupUpdateResult,
} from "./types";

const GROUP_ENDPOINT = "/api/groups/group";
const MEMBER_ENDPOINT = "/api/groups/member";

/** Query keys of the /groups pages. */
const groupKeys = {
  all: ["groups"] as const,
  list: ["groups", "list"] as const,
  detail: (id_group: string) => ["groups", "detail", id_group] as const,
};

/** The groups the user is in and the invites waiting for their confirmation. */
function useGroupList(): UseGroupListResult {
  const isLoaded = useUserStore((state) => state.isLoaded);

  const query = useQuery({
    queryKey: groupKeys.list,
    queryFn: () => requestJson<GroupListResponse>(GROUP_ENDPOINT, "Falha ao carregar os grupos"),
    enabled: isLoaded,
  });

  const groups = useMemo(() => query.data?.groups ?? [], [query.data]);
  const invites = useMemo(() => query.data?.invites ?? [], [query.data]);

  return {
    groups,
    invites,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** One group with its people and modules. */
function useGroupDetail(id_group: string): UseGroupDetailResult {
  const query = useQuery({
    queryKey: groupKeys.detail(id_group),
    queryFn: () =>
      requestJson<GroupDetail>(
        `${GROUP_ENDPOINT}/${encodeURIComponent(id_group)}`,
        "Falha ao carregar o grupo",
      ),
    enabled: id_group !== "",
  });

  return {
    group: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** Creates a group (with its invites) and refreshes the list. */
function useGroupCreate(): UseGroupCreateResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<GroupCreateResult, Error, GroupCreateData>({
    mutationFn: (params) =>
      requestJson<GroupCreateResult>(GROUP_ENDPOINT, "Falha ao criar o grupo", "POST", params),
    onSuccess: async ({ group }) => {
      queryClient.setQueryData(groupKeys.detail(group.id_group), group);
      await queryClient.invalidateQueries({ queryKey: groupKeys.list });
    },
  });

  return { createGroup: mutation.mutateAsync, isCreating: mutation.isPending };
}

/** Renames a group or changes its modules, writing the result into the cache. */
function useGroupUpdate(): UseGroupUpdateResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<GroupDetail, Error, { id_group: string; params: GroupUpdateData }>({
    mutationFn: ({ id_group, params }) =>
      requestJson<GroupDetail>(
        `${GROUP_ENDPOINT}/${encodeURIComponent(id_group)}`,
        "Falha ao salvar o grupo",
        "PATCH",
        params,
      ),
    onSuccess: async (group) => {
      queryClient.setQueryData(groupKeys.detail(group.id_group), group);
      await queryClient.invalidateQueries({ queryKey: groupKeys.list });
    },
  });

  return {
    updateGroup: (id_group, params) => mutation.mutateAsync({ id_group, params }),
    isUpdating: mutation.isPending,
  };
}

/** Deletes a group (creator only) and drops it from the cache. */
function useGroupDelete(): UseGroupDeleteResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<{ id_group: string }, Error, string>({
    mutationFn: (id_group) =>
      requestJson<{ id_group: string }>(
        `${GROUP_ENDPOINT}/${encodeURIComponent(id_group)}`,
        "Falha ao excluir o grupo",
        "DELETE",
      ),
    onSuccess: async ({ id_group }) => {
      queryClient.removeQueries({ queryKey: groupKeys.detail(id_group) });
      await queryClient.invalidateQueries({ queryKey: groupKeys.list });
    },
  });

  return {
    deleteGroup: async (id_group) => {
      await mutation.mutateAsync(id_group);
    },
    isDeleting: mutation.isPending,
  };
}

/** Checks whether an e-mail has an account before it goes into the invite list. */
function useGroupEmailCheck(): UseGroupEmailCheckResult {
  const mutation = useMutation<GroupEmailCheckResult, Error, string>({
    mutationFn: (ds_email) =>
      requestJson<GroupEmailCheckResult>(
        `/api/groups/email-check?email=${encodeURIComponent(ds_email)}`,
        "Falha ao verificar o e-mail",
      ),
  });

  return { checkEmail: mutation.mutateAsync, isChecking: mutation.isPending };
}

/** Invites someone to an existing group. */
function useGroupMemberInvite(): UseGroupMemberInviteResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    GroupMemberInviteResult,
    Error,
    { id_group: string; params: GroupInviteData }
  >({
    mutationFn: ({ id_group, params }) =>
      requestJson<GroupMemberInviteResult>(MEMBER_ENDPOINT, "Falha ao convidar", "POST", {
        id_group,
        ...params,
      }),
    onSuccess: async (_result, { id_group }) => {
      await queryClient.invalidateQueries({ queryKey: groupKeys.detail(id_group) });
      await queryClient.invalidateQueries({ queryKey: groupKeys.list });
    },
  });

  return {
    inviteMember: (id_group, params) => mutation.mutateAsync({ id_group, params }),
    isInviting: mutation.isPending,
  };
}

/** Sends a pending invite again with a new link. */
function useGroupMemberResend(): UseGroupMemberResendResult {
  const [pendingId, setPendingId] = useState<string | null>(null);

  const mutation = useMutation<GroupMemberInviteResult, Error, GroupMemberRecord>({
    mutationFn: ({ id_group_member }) =>
      requestJson<GroupMemberInviteResult>(
        `${MEMBER_ENDPOINT}/invite`,
        "Falha ao reenviar o e-mail",
        "POST",
        { id_group_member },
      ),
    onMutate: ({ id_group_member }) => setPendingId(id_group_member),
    onSettled: () => setPendingId(null),
  });

  return { resendInvite: mutation.mutateAsync, pendingId };
}

/** Removes a person or a pending invite from a group (or the viewer leaves it). */
function useGroupMemberRemove(): UseGroupMemberRemoveResult {
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const mutation = useMutation<{ id_group: string }, Error, GroupMemberRecord>({
    mutationFn: ({ id_group_member }) =>
      requestJson<{ id_group: string }>(
        `${MEMBER_ENDPOINT}?id=${encodeURIComponent(id_group_member)}`,
        "Falha ao remover a pessoa",
        "DELETE",
      ),
    onMutate: ({ id_group_member }) => setPendingId(id_group_member),
    onSettled: () => setPendingId(null),
    onSuccess: async ({ id_group }, member) => {
      if (member.is_self) {
        queryClient.removeQueries({ queryKey: groupKeys.detail(id_group) });
      } else {
        await queryClient.invalidateQueries({ queryKey: groupKeys.detail(id_group) });
      }
      await queryClient.invalidateQueries({ queryKey: groupKeys.list });
    },
  });

  return {
    removeMember: async (member) => {
      await mutation.mutateAsync(member);
    },
    pendingId,
  };
}

// Re-export types
export type {
  GroupMemberRecord,
  GroupSummary,
  GroupPendingInvite,
  GroupListResponse,
  GroupDetail,
  GroupInviteOutcome,
  GroupCreateResult,
  GroupMemberInviteResult,
  GroupEmailCheckResult,
  UseGroupListResult,
  UseGroupDetailResult,
  UseGroupCreateResult,
  UseGroupUpdateResult,
  UseGroupDeleteResult,
  UseGroupEmailCheckResult,
  UseGroupMemberInviteResult,
  UseGroupMemberResendResult,
  UseGroupMemberRemoveResult,
} from "./types";

// Internal exports
export {
  groupKeys,
  useGroupList,
  useGroupDetail,
  useGroupCreate,
  useGroupUpdate,
  useGroupDelete,
  useGroupEmailCheck,
  useGroupMemberInvite,
  useGroupMemberResend,
  useGroupMemberRemove,
};
