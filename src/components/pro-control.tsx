"use client";

import { useState } from "react";

import { controlClass, Field, PrimaryButton, QuietButton, DangerButton } from "@/components/fields";
import { Modal } from "@/components/page-parts";
import { day } from "@/lib/format";
import type { DeskPerson } from "@/lib/types";

const lengths = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: null, label: "Until I end it" },
];

/** Gives Pro as a gift, or takes it back. Nobody is charged either way. */
export function ProControl({
  person,
  pending,
  onGive,
  onEnd,
}: {
  person: DeskPerson;
  pending: boolean;
  onGive: (days: number | null) => Promise<boolean>;
  onEnd: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(0);
  const has = !!person.pro;
  const label = has ? "End Pro" : "Give Pro";
  const Act = has ? DangerButton : PrimaryButton;
  const until = person.pro?.endsAt ? `It would run out on ${day(person.pro.endsAt)}. ` : "";
  return (
    <>
      <QuietButton type="button" disabled={pending} onClick={() => setOpen(true)}>
        {label}
      </QuietButton>
      {open ? (
        <Modal title={has ? `End Pro for ${person.name}?` : `Give Pro to ${person.name}?`} onClose={() => setOpen(false)}>
          <form
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              await (has ? onEnd() : onGive(lengths[choice].days));
              setOpen(false);
            }}
          >
            <p className="text-muted">
              {has
                ? `${until}The extras stop at once. You can give Pro again at any time.`
                : "A gift: nobody is charged. Their plans learn from creators' trips, they can ask Niya twice as much every day, and see no ads between videos."}
            </p>
            {has ? null : (
              <Field label="For how long">
                <select className={controlClass} value={choice} onChange={(event) => setChoice(Number(event.target.value))}>
                  {lengths.map((row, at) => (
                    <option key={row.label} value={at}>
                      {row.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <div className="flex justify-end gap-2">
              <QuietButton type="button" onClick={() => setOpen(false)}>
                Cancel
              </QuietButton>
              <Act type="submit" disabled={pending}>
                {label}
              </Act>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
