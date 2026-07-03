import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  Section,
  Container,
  PageHeader,
  type ContainerWidth,
} from "@/components/system";
import {
  SettingsRow,
  SaveButton,
  SettingsDivider,
  SettingsInput,
  GhostButton,
  IconButton,
  settingsInputClass,
} from "@/components/settings-ui";

function SettingsPageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border/60">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="h-10 w-48 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

function SettingsPageSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  if (!title) {
    return (
      <div className={className}>
        <div className="[&>*]:border-b [&>*:last-child]:border-b-0 [&>*]:border-border/60">{children}</div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="flex items-end justify-between gap-3 pb-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-foreground">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="[&>*]:border-b [&>*:last-child]:border-b-0 [&>*]:border-border/60">{children}</div>
    </div>
  );
}

export interface SettingsPageProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
  onSave?: () => void;
  loading?: boolean;
  width?: ContainerWidth;
  skeletonRows?: number;
}

function SettingsPage({
  title,
  subtitle,
  actions,
  children,
  onSave,
  loading = false,
  width = "narrow",
  skeletonRows = 3,
}: SettingsPageProps) {
  return (
    <div className="flex-1">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={actions}
        width={width}
      />
      <Section size="tight">
        <Container width={width} className="[&>*:not(:first-child)]:border-t [&>*:not(:first-child)]:border-border [&>*:not(:first-child)]:pt-12">
          {loading ? (
            <SettingsPageSkeleton rows={skeletonRows} />
          ) : (
            <>
              {children}
              {onSave && (
                <div className="pt-2">
                  <SaveButton onClick={onSave}>Save</SaveButton>
                </div>
              )}
            </>
          )}
        </Container>
      </Section>
    </div>
  );
}

SettingsPage.Section = SettingsPageSection;
SettingsPage.Row = SettingsRow;
SettingsPage.Save = SaveButton;
SettingsPage.Divider = SettingsDivider;
SettingsPage.Input = SettingsInput;
SettingsPage.inputClass = settingsInputClass;
SettingsPage.GhostButton = GhostButton;
SettingsPage.IconButton = IconButton;
SettingsPage.Skeleton = SettingsPageSkeleton;

export { SettingsPage };
