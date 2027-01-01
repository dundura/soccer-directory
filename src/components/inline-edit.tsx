"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { CharCount } from "@/components/char-count";
import { plainTextLength } from "@/lib/listing-text";

export function InlineEditField({
  ownerId,
  listingType,
  listingId,
  field,
  value,
  className,
  multiline,
  overlayEdit,
  tag: Tag = "p",
  maxChars,
  display,
}: {
  ownerId: string | null;
  listingType: string;
  listingId: string;
  field: string;
  value: string;
  className?: string;
  multiline?: boolean;
  /** Floats the Edit button over the field so it adds no empty line below it. */
  overlayEdit?: boolean;
  tag?: "p" | "h1" | "h2" | "h3" | "span" | "div";
  /** Character limit with a live counter (visible text when the value is HTML). */
  maxChars?: number;
  /** Text to show instead of the saved value until it is edited (e.g. the hero name without its location). */
  display?: string;
}) {
  const { data: session } = useSession();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [current, setCurrent] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isOwner = session?.user?.id === ownerId;
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const canEdit = isOwner || isAdmin;

  async function save() {
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/listings/inline", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: listingType, id: listingId, field, value: draft }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Failed to save");
      }
      setCurrent(draft);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="space-y-2">
        {multiline ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 resize-y"
            autoFocus
          />
        ) : (
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
            maxLength={maxChars}
            autoFocus
          />
        )}
        {maxChars && <CharCount n={plainTextLength(draft)} max={maxChars} />}
        <div className="flex items-center gap-2">
          <button
            onClick={save}
            disabled={saving || draft === current || (!!maxChars && plainTextLength(draft) > maxChars)}
            className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-bold hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            onClick={() => { setDraft(current); setEditing(false); setError(""); }}
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-surface transition-colors"
          >
            Cancel
          </button>
          {error && <span className="text-xs text-red-600">{error}</span>}
        </div>
      </div>
    );
  }

  const shown = display !== undefined && current === value ? display : current;
  const hasHtml = /<[a-z][\s\S]*>/i.test(shown);

  return (
    <div className="group/inline relative">
      {current ? (
        hasHtml ? (
          <Tag className={className} dangerouslySetInnerHTML={{ __html: shown }} />
        ) : (
          <Tag className={className}>{shown}</Tag>
        )
      ) : (
        <Tag className={className}><span className="text-muted italic">Not set</span></Tag>
      )}
      {canEdit && (
        <button
          onClick={() => { setDraft(current); setEditing(true); }}
          className={`${overlayEdit ? "absolute top-0 right-0 bg-white pl-2" : "inline-flex ml-2"} text-xs font-semibold text-accent hover:text-accent-hover transition-colors opacity-0 group-hover/inline:opacity-100`}
        >
          Edit
        </button>
      )}
    </div>
  );
}
