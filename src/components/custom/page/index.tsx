import { PageProps } from "./types";
import { Dropdown } from "@/components/custom/dropdown";
import { PageBreadcrumb } from "@/components/custom/page-breadcrumb";

const DEFAULT_OPTIONS = [
  { id: "user1", label: "Usuário principal" },
  { id: "user2", label: "Usuário secundário" },
];

export function Page({
  title,
  subtitle,
  children,
  onOptionChange,
  showOptions = true,
  actions,
  breadcrumbs,
}: PageProps) {
  return (
    <div className="flex-1 w-full sm:p-2 bg-background flex flex-col">
      <div className="max-w-[1120px] mx-auto w-full space-y-6 flex-1 flex flex-col min-h-0">
        {/* Phones: options on top, aligned right; from sm up: beside the title */}
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
          <section>
            {breadcrumbs && (
              <div className="mb-3">
                <PageBreadcrumb items={breadcrumbs} />
              </div>
            )}
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              {title}
            </h1>
            {subtitle && (
              <section className="text-muted-foreground mt-2">
                {subtitle}
              </section>
            )}
          </section>

          {actions ? (
            <div className="self-end sm:self-auto">{actions}</div>
          ) : (
            showOptions && (
              <div className="self-end sm:self-auto">
                <Dropdown options={DEFAULT_OPTIONS} onOptionChange={onOptionChange} />
              </div>
            )
          )}
        </div>

        <div className={"flex-1 flex flex-col min-h-0"}>
          {children}
        </div>
      </div>
    </div>
  );
}
