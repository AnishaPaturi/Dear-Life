"use client";
import { useEffect, useState } from "react";
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{outcome:string}> };
export function InstallApp() {
 const [prompt,setPrompt]=useState<InstallEvent|null>(null);
 const [visible,setVisible]=useState(false);
 const [help,setHelp]=useState(false);
 const [ios,setIos]=useState(false);
 useEffect(()=>{
  const standalone=window.matchMedia('(display-mode: standalone)');
  const installed=()=>standalone.matches || Boolean((navigator as Navigator & {standalone?:boolean}).standalone);
  setIos(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
  setVisible(!installed());
  const ready=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent);};
  const done=()=>{setVisible(false);setPrompt(null);setHelp(false);};
  const change=()=>setVisible(!installed());
  window.addEventListener('beforeinstallprompt',ready);window.addEventListener('appinstalled',done);standalone.addEventListener('change',change);
  return ()=>{window.removeEventListener('beforeinstallprompt',ready);window.removeEventListener('appinstalled',done);standalone.removeEventListener('change',change);};
 },[]);
 if(!visible)return null;
 return <aside className="dl-install" aria-label="Install Dear Life">
 {help&&<div className="dl-install-help" role="status"><strong>Add Dear Life, to your home screen</strong><p>{ios?'Open in Safari, tap Share, choose Add to Home Screen, then Add. Enable Open as Web App if shown.':'Open your browser menu and choose Install app or Add to Home screen, if available.'}</p>{typeof window!=='undefined'&&!window.isSecureContext&&<p>Installation requires a secure HTTPS website. Your local Wi-Fi test address may not support it.</p>}</div>}
 <button type="button" onClick={async()=>{if(!prompt){setHelp(!help);return;}try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')setVisible(false);}catch{setHelp(true);}finally{setPrompt(null);}}}>♡ Install Dear Life,</button><button type="button" aria-label="Dismiss installation suggestion" onClick={()=>setVisible(false)}>×</button>
 </aside>;
}
