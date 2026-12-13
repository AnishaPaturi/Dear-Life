'use client';
import {createContext,useContext} from 'react';
export const JournalYearContext=createContext(2027);
export const useJournalYear=()=>useContext(JournalYearContext);
export const journalPath=(year:number,section?:string)=>`/journal/year/${year}${section?`/${section}`:''}`;
