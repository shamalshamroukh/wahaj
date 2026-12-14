import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Logo } from "./shared";

export type AuthMode = "login" | "register" | null;

export function AuthDialog({ mode, onClose }: { mode: AuthMode; onClose: () => void }) {
  const { t, lang } = useI18n();
  return (
    <Dialog open={mode !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir={lang === "ar" ? "rtl" : "ltr"} className="max-w-md border-[#D9B971]/25 bg-[#F7F4ED] p-0 overflow-hidden rounded-2xl" data-testid="dialog-auth">
        <div className="bg-[#11241F] px-8 pt-8 pb-6 flex flex-col items-center gap-4">
          <Logo className="h-16" />
          <span className="text-[11px] tracking-[0.2em] uppercase text-[#D9B971] border border-[#D9B971]/30 rounded-full px-3 py-1">
            {mode === "register" ? t.auth.register : t.auth.login} · {t.auth.note}
          </span>
        </div>
        <div className="px-8 pb-8 pt-6 text-center">
          <ShieldCheck className="mx-auto h-6 w-6 text-[#B8964A]" strokeWidth={1.5} />
          <DialogTitle className="font-display text-2xl text-[#11241F] mt-3">{t.auth.title}</DialogTitle>
          <DialogDescription className="mt-3 text-sm leading-relaxed text-[#222]/70">{t.auth.body}</DialogDescription>
          <button onClick={onClose} className="mt-6 w-full rounded-full bg-[#11241F] text-[#F7F4ED] py-3 text-sm hover:bg-[#1b3830] transition-colors" data-testid="button-auth-close">
            {t.auth.close}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
