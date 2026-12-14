import { useState } from "react";
import { Navbar } from "@/components/home/navbar";
import { AuthDialog, type AuthMode } from "@/components/home/auth-dialog";
import { Hero, Prices, Services, Principles, CTA, Footer } from "@/components/home/sections";

export default function Home() {
  const [mode, setMode] = useState<AuthMode>(null);
  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED]">
      <Navbar onAuth={setMode} />
      <main>
        <Hero onAuth={setMode} />
        <Prices />
        <Services onAuth={setMode} />
        <Principles />
        <CTA onAuth={setMode} />
      </main>
      <Footer />
      <AuthDialog mode={mode} onClose={() => setMode(null)} />
    </div>
  );
}
