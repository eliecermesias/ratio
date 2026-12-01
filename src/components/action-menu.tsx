import type { ReactNode } from "react";
import { AdjustmentsHorizontalIcon, ChevronDownIcon } from "@heroicons/react/24/outline";

export type ActionMenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  variant?: "default" | "warning" | "danger";
  dividerBefore?: boolean;
};

export function ActionMenu({ label, actions, triggerText = "Acciones" }: { label: string; actions: ActionMenuItem[]; triggerText?: string }) {
  return (
    <details className="action-menu-root associated-row-actions">
      <summary aria-label={`Abrir acciones para ${label}`} className="action-menu-trigger">
        <AdjustmentsHorizontalIcon aria-hidden="true" />
        <span>{triggerText}</span>
        <ChevronDownIcon aria-hidden="true" />
      </summary>
      <div className="action-menu associated-row-action-menu" role="group" aria-label={`Acciones para ${label}`}>
        {actions.map((action, index) => (
          <div className="action-menu-entry" key={`${action.label}-${index}`}>
            {action.dividerBefore && <span className="action-menu-divider associated-row-action-divider" aria-hidden="true" />}
            <button
              type="button"
              className={`action-menu-item${action.variant ? ` action-menu-item-${action.variant}` : ""}`}
              onClick={event => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                action.onSelect();
              }}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}
