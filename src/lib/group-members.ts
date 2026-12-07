import { supabaseAdmin } from "@/lib/supabase";
import {
  isGroupPermission,
  normalizeGroupModules,
  type GroupMemberStatus,
} from "@/helpers/groups";
import type {
  GroupDetail,
  GroupListResponse,
  GroupMemberRecord,
  GroupPendingInvite,
} from "@/hooks/groups/types";

interface GroupRow {
  id_group: string;
  ds_name: string;
  id_creator_user: string;
  ds_modules: string[] | null;
}

interface MemberRow {
  id_group_member: string;
  id_group: string;
  id_user: string;
  ds_permission: string;
  ds_status: GroupMemberStatus;
  id_invited_by: string | null;
}

interface UserRow {
  id_user: string;
  ds_email: string;
  ds_name: string | null;
}

const GROUP_COLUMNS = "id_group, ds_name, id_creator_user, ds_modules";
const MEMBER_COLUMNS =
  "id_group_member, id_group, id_user, ds_permission, ds_status, id_invited_by";

/**
 * Users by id. Read apart from the members on purpose: tbl_group_members points to
 * tbl_users twice (member and inviter), which makes an embedded select ambiguous.
 */
async function loadUsers(ids: string[]): Promise<Map<string, UserRow>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();

  const { data, error } = await supabaseAdmin
    .from("tbl_users")
    .select("id_user, ds_email, ds_name")
    .in("id_user", unique)
    .returns<UserRow[]>();

  if (error) throw new Error(`Falha ao carregar as pessoas: ${error.message}`);
  return new Map(data.map((user) => [user.id_user, user]));
}

function displayName(user: UserRow | undefined): string {
  return user?.ds_name ?? user?.ds_email ?? "Alguém";
}

function toMemberRecord(
  row: MemberRow,
  users: Map<string, UserRow>,
  selfId: string,
  creatorId: string,
): GroupMemberRecord {
  const user = users.get(row.id_user);
  return {
    id_group_member: row.id_group_member,
    id_group: row.id_group,
    id_user: row.id_user,
    ds_email: user?.ds_email ?? "",
    ds_name: user?.ds_name ?? null,
    ds_permission: isGroupPermission(row.ds_permission) ? row.ds_permission : "view",
    ds_status: row.ds_status,
    is_self: row.id_user === selfId,
    is_creator: row.id_user === creatorId,
  };
}

/** Creator first, then the viewer, then active people by name, pending ones last. */
function compareMembers(a: GroupMemberRecord, b: GroupMemberRecord): number {
  const rank = (member: GroupMemberRecord) =>
    member.is_creator ? 0 : member.is_self ? 1 : member.ds_status === "accepted" ? 2 : 3;
  return (
    rank(a) - rank(b) || (a.ds_name ?? a.ds_email).localeCompare(b.ds_name ?? b.ds_email, "pt-BR")
  );
}

function buildDetail(
  group: GroupRow,
  rows: MemberRow[],
  users: Map<string, UserRow>,
  selfId: string,
): GroupDetail {
  const members = rows
    .map((row) => toMemberRecord(row, users, selfId, group.id_creator_user))
    .sort(compareMembers);
  const self = members.find((member) => member.is_self);
  const active = members.filter((member) => member.ds_status === "accepted");

  return {
    id_group: group.id_group,
    ds_name: group.ds_name,
    ds_modules: normalizeGroupModules(group.ds_modules ?? []),
    member_names: [
      ...(self?.ds_status === "accepted" ? ["Você"] : []),
      ...active.filter((member) => !member.is_self).map((m) => m.ds_name ?? m.ds_email),
    ],
    pending_count: members.length - active.length,
    creator_name:
      group.id_creator_user === selfId ? "você" : displayName(users.get(group.id_creator_user)),
    is_creator: group.id_creator_user === selfId,
    ds_permission: self?.ds_permission ?? "view",
    members,
  };
}

/** One group with all its people, as seen by selfId (who must be an active member). */
async function loadGroupDetail(id_group: string, selfId: string): Promise<GroupDetail | null> {
  const { data: group, error } = await supabaseAdmin
    .from("tbl_groups")
    .select(GROUP_COLUMNS)
    .eq("id_group", id_group)
    .maybeSingle<GroupRow>();

  if (error) throw new Error(`Falha ao carregar o grupo: ${error.message}`);
  if (!group) return null;

  const { data: rows, error: membersError } = await supabaseAdmin
    .from("tbl_group_members")
    .select(MEMBER_COLUMNS)
    .eq("id_group", id_group)
    .returns<MemberRow[]>();

  if (membersError) throw new Error(`Falha ao carregar as pessoas: ${membersError.message}`);

  const users = await loadUsers([...rows.map((row) => row.id_user), group.id_creator_user]);
  return buildDetail(group, rows, users, selfId);
}

/** The groups selfId is active in, plus the invites they still have to confirm. */
async function loadGroupList(selfId: string): Promise<GroupListResponse> {
  const { data: own, error } = await supabaseAdmin
    .from("tbl_group_members")
    .select(MEMBER_COLUMNS)
    .eq("id_user", selfId)
    .returns<MemberRow[]>();

  if (error) throw new Error(`Falha ao carregar os grupos: ${error.message}`);
  if (own.length === 0) return { groups: [], invites: [] };

  const groupIds = own.map((row) => row.id_group);
  const [{ data: groups, error: groupsError }, { data: rows, error: rowsError }] =
    await Promise.all([
      supabaseAdmin
        .from("tbl_groups")
        .select(GROUP_COLUMNS)
        .in("id_group", groupIds)
        .order("ds_name", { ascending: true })
        .returns<GroupRow[]>(),
      supabaseAdmin
        .from("tbl_group_members")
        .select(MEMBER_COLUMNS)
        .in("id_group", groupIds)
        .returns<MemberRow[]>(),
    ]);

  if (groupsError) throw new Error(`Falha ao carregar os grupos: ${groupsError.message}`);
  if (rowsError) throw new Error(`Falha ao carregar as pessoas: ${rowsError.message}`);

  const users = await loadUsers([
    ...rows.map((row) => row.id_user),
    ...groups.map((group) => group.id_creator_user),
    ...own.flatMap((row) => (row.id_invited_by ? [row.id_invited_by] : [])),
  ]);
  const statusByGroup = new Map(own.map((row) => [row.id_group, row]));

  const active = groups.filter(
    (group) => statusByGroup.get(group.id_group)?.ds_status === "accepted",
  );
  const invites: GroupPendingInvite[] = groups.flatMap((group) => {
    const mine = statusByGroup.get(group.id_group);
    if (!mine || mine.ds_status !== "pending") return [];
    return [
      {
        id_group_member: mine.id_group_member,
        id_group: group.id_group,
        ds_group_name: group.ds_name,
        invited_by: mine.id_invited_by ? displayName(users.get(mine.id_invited_by)) : null,
      },
    ];
  });

  return {
    groups: active.map((group) => {
      const { members: _members, ...summary } = buildDetail(
        group,
        rows.filter((row) => row.id_group === group.id_group),
        users,
        selfId,
      );
      return summary;
    }),
    invites,
  };
}

export { loadGroupDetail, loadGroupList };
