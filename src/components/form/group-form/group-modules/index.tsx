"use client";

import { toast } from "sonner";
import { ModuleChips } from "@/components/custom";
import { useGroupUpdate } from "@/hooks";
import type { GroupModuleKey } from "@/helpers/groups";
import { GroupModulesProps } from "./types";

/** The modules the group can open. Each change saves right away. */
export function GroupModules({ group, canEdit }: GroupModulesProps) {
  const { updateGroup, isUpdating } = useGroupUpdate();

  const save = async (ds_modules: GroupModuleKey[]) => {
    try {
      await updateGroup(group.id_group, { ds_modules });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao salvar os módulos.");
    }
  };

  return (
    <ModuleChips
      label="Módulos"
      value={group.ds_modules}
      onChange={(next) => void save(next)}
      disabled={!canEdit || isUpdating}
    />
  );
}
