import { useLocation } from "wouter";
import { Navbar } from "@/components/home/navbar";
import { Hero, Prices, Services, Principles, CTA, Footer } from "@/components/home/sections";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  function handleAuthNavigation(mode: "login" | "register") {
    if (user) {
      setLocation("/dashboard");
      return;
    }
    setLocation(mode === "login" ? "/login" : "/register");
  }

  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED]">
      <Navbar onAuth={handleAuthNavigation} />
      <main>
        <Hero onAuth={handleAuthNavigation} />
        <Prices />
        <Services onAuth={handleAuthNavigation} />
        <Principles />
        <CTA onAuth={handleAuthNavigation} />
      </main>
      <Footer />
    </div>
  );
}
