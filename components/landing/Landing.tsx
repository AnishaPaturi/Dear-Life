"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {supabase} from "@/lib/supabase";
import { Scene } from "@/components/scene/Scene";
import { LAND } from "@/lib/landing-art";

export default function Landing() {
  const router=useRouter(); const [busy,setBusy]=useState(false);
  async function enter(){if(busy)return;setBusy(true);try{const result=await supabase?.auth.getSession();router.push(result?.data.session?'/journey':'/login');}catch{router.push('/login');}finally{setBusy(false);}}
  const next = () => <button className="bloom-next" disabled={busy} onClick={enter}>{busy?'Opening…':'Let’s Bloom ♡'}</button>;
  return (
    <main className="stage inspirational-cover">
      <div className="bleed" style={{ backgroundImage: "url(/art/landing.jpg)" }} aria-hidden />
      <div className="desktop-cover">
        <Scene src="/art/landing.jpg" W={LAND.W} H={LAND.H} alt="Manifesting in 2027 — inspirational journal illustration">
          {next()}
        </Scene>
      </div>
      <div className="portrait-cover">
        <Scene src="/art/landing-mobile.webp" W={991} H={1492} width="100%" alt="Manifesting in 2027 — inspirational journal illustration">
          {next()}
        </Scene>
      </div>
    </main>
  );
}
