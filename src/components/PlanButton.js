"use client";

import { changePlan } from "@/lib/actions";
import { ActionButton } from "./forms";

export default function PlanButton({ plan, name }) {
  return (
    <ActionButton
      className="btn-main"
      action={() => {
        const form = new FormData();
        form.set("plan", plan);
        return changePlan(form);
      }}
    >
      Switch to {name}
    </ActionButton>
  );
}
