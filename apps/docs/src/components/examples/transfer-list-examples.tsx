"use client"

import * as React from "react"
import {
  TransferList,
  TransferListColumn,
  TransferListCount,
  TransferListHeader,
  TransferListLabel,
  TransferListList,
  TransferListMove,
  TransferListMoves,
} from "@/components/ui/transfer-list"

const permissions = [
  { value: "view-projects", label: "View projects" },
  { value: "edit-components", label: "Edit components" },
  { value: "publish-themes", label: "Publish themes" },
  { value: "manage-tokens", label: "Manage tokens" },
  { value: "invite-members", label: "Invite members" },
  { value: "remove-members", label: "Remove members" },
  { value: "view-billing", label: "View billing", disabled: true },
  { value: "export-figma", label: "Export Figma kit" },
  { value: "run-agent", label: "Run agent actions" },
  { value: "delete-projects", label: "Delete projects" },
  { value: "manage-keys", label: "Manage API keys" },
]

export function TransferListPermissionsExample() {
  return (
    <div className="w-full max-w-[560px]">
      <TransferList items={permissions} defaultValue={["view-projects", "edit-components", "run-agent"]}>
        <TransferListColumn side="source">
          <TransferListHeader>
            <TransferListLabel>Available permissions</TransferListLabel>
            <TransferListCount />
          </TransferListHeader>
          <TransferListList empty="Everything is granted" />
        </TransferListColumn>
        <TransferListMoves />
        <TransferListColumn side="target">
          <TransferListHeader>
            <TransferListLabel>Granted to Design team</TransferListLabel>
            <TransferListCount />
          </TransferListHeader>
          <TransferListList empty="Nothing granted yet" />
        </TransferListColumn>
      </TransferList>
    </div>
  )
}

const members = [
  { value: "ada", label: "Ada Obi", role: "Designer" },
  { value: "kemi", label: "Kemi Lawal", role: "Engineer" },
  { value: "tunde", label: "Tunde Bello", role: "Engineer" },
  { value: "ngozi", label: "Ngozi Eze", role: "Product" },
  { value: "femi", label: "Femi Ade", role: "Owner", disabled: true },
]
const roles = Object.fromEntries(members.map((m) => [m.value, m.role]))

export function TransferListCustomExample() {
  return (
    <div className="w-full max-w-[520px]">
      <TransferList
        items={members}
        defaultValue={["femi"]}
        onValueChange={(next, details) => {
          if (next.length > 3) details.cancel()
        }}
      >
        <TransferListColumn side="source">
          <TransferListHeader>
            <TransferListLabel>Workspace</TransferListLabel>
          </TransferListHeader>
          <TransferListList
            className="h-44"
            renderItem={(item) => (
              <span className="flex flex-1 justify-between gap-2">
                {item.label}
                <span className="text-xs text-muted-foreground">{roles[item.value]}</span>
              </span>
            )}
          />
        </TransferListColumn>
        <TransferListMoves>
          <TransferListMove to="target" aria-label="Add selected to the review" />
          <TransferListMove to="source" aria-label="Remove selected from the review" />
        </TransferListMoves>
        <TransferListColumn side="target">
          <TransferListHeader>
            <TransferListLabel>Reviewers</TransferListLabel>
            <TransferListCount>{(n) => `${n} of 3`}</TransferListCount>
          </TransferListHeader>
          <TransferListList className="h-44" empty="Add up to 3 reviewers" />
        </TransferListColumn>
      </TransferList>
    </div>
  )
}

export function TransferListControlledExample() {
  const [granted, setGranted] = React.useState<string[]>(["view-projects"])
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <TransferList
        items={permissions}
        value={granted}
        onValueChange={(next, details) => {
          if (next.includes("delete-projects")) return details.cancel()
          setGranted(next)
        }}
      >
        <TransferListColumn side="source">
          <TransferListHeader>
            <TransferListLabel>Available</TransferListLabel>
            <TransferListCount />
          </TransferListHeader>
          <TransferListList empty="Everything is granted" />
        </TransferListColumn>
        <TransferListMoves />
        <TransferListColumn side="target">
          <TransferListHeader>
            <TransferListLabel>Granted</TransferListLabel>
            <TransferListCount />
          </TransferListHeader>
          <TransferListList empty="Nothing granted yet" />
        </TransferListColumn>
      </TransferList>
      <p className="text-xs text-muted-foreground">
        Delete projects is refused by the app. Granted: {granted.join(", ") || "none"}
      </p>
    </div>
  )
}
