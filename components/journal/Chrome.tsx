'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
export function Chrome(){const path=usePathname();const match=path.match(/^\/journal\/year\/(\d{4})/);const root=match?`/journal/year/${match[1]}`:'/journal/year/2027';const contents=path===root||path==='/journal';return <><Link className={contents?'contents-journey':'back'} href="/journey">← Your Journey</Link>{!contents&&<nav className="nav-mini" aria-label="Journal"><Link href={root}>Contents</Link></nav>}</>;}
