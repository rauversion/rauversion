import React, { useState } from "react";
import { patch } from "@rails/request.js";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import I18n from "@/stores/locales";
import { getUserDisplayName } from "@/utils/userDisplayName";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { pill } from "../gallery/styles";

export default function DescriptionEditor({ user, onSaved, gallery }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleOpenChange = (nextOpen) => {
    if (saving) return;
    if (nextOpen) {
      setBio(user.bio || "");
      setError(null);
    }
    setOpen(nextOpen);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);

    try {
      const response = await patch(`/profiles/${encodeURIComponent(user.username)}/description.json`, {
        body: JSON.stringify({ user: { bio } }),
        responseKind: "json",
      });
      const data = await response.json;
      if (!response.ok || typeof data.bio !== "string") {
        setError(data.errors?.join(". ") || I18n.t("users.description_editor.error"));
        return;
      }

      onSaved(data.bio);
      toast({ description: I18n.t("users.description_editor.saved") });
      setOpen(false);
    } catch (error) {
      setError(I18n.t("users.description_editor.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={gallery ? "rounded-full" : "shrink-0 text-white hover:bg-white/10 hover:text-white"}
          aria-label={I18n.t("users.description_editor.edit")}
          title={I18n.t("users.description_editor.edit")}
        >
          <Settings className="h-5 w-5" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className={cn(gallery && "w-[94%] gap-7 border-0 sm:rounded-[3px] sm:p-8")}>
        <DialogHeader className={cn(gallery && "space-y-3 text-left")}>
          <DialogTitle className={cn(gallery && "pr-5 text-3xl font-bold leading-none tracking-[-.05em] sm:text-4xl")}>
            {I18n.t("users.description_editor.edit")}
          </DialogTitle>
          <DialogDescription>
            {I18n.t("users.description_editor.help", { name: getUserDisplayName(user) })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`profile-description-${user.id}`}>
              {I18n.t("users.description_editor.label")}
            </Label>
            <Textarea
              id={`profile-description-${user.id}`}
              name="bio"
              rows={6}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              disabled={saving}
              className={cn("min-h-36", gallery && "rounded-none border-x-0 border-t-0 border-foreground/35 px-0 tracking-tight shadow-none focus-visible:border-primary focus-visible:ring-0 md:text-base")}
            />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className={cn(gallery && "gap-2")}>
            <Button type="button" variant={gallery ? "ghost" : "outline"} className={cn(gallery && pill)} disabled={saving} onClick={() => handleOpenChange(false)}>
              {I18n.t("cancel")}
            </Button>
            <Button type="submit" className={cn(gallery && pill)} disabled={saving}>
              {I18n.t(saving ? "users.description_editor.saving" : "save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
