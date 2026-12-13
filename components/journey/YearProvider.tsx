'use client';
import {JournalYearContext} from '@/lib/journal-year';
export default function YearProvider({year,children}:{year:number;children:React.ReactNode}){return <JournalYearContext.Provider value={year}><div key={year}>{children}</div></JournalYearContext.Provider>;}
