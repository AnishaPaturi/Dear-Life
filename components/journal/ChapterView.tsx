"use client";
import {useJournalYear,journalPath} from "@/lib/journal-year";
import Link from "next/link";
import { Chapter, CHAPTERS } from "@/lib/chapters";
import { IllustratedPlanner } from "./IllustratedPlanner";
import { MonthlyFitness } from "./MonthlyFitness";
import { SleepTracker } from "./SleepTracker";
import { BodyTracker } from "./BodyTracker";
import { BucketList } from "./BucketList";
import { IncomePlanner } from "./IncomePlanner";
import { HealthyEating } from "./HealthyEating";
import { SkincareTracker } from "./SkincareTracker";
import { PeriodTracker } from "./PeriodTracker";
import { BrainDump } from "./BrainDump";
import { MoodTracker } from "./MoodTracker";
import { HomeRoutine } from "./HomeRoutine";
import { Notebook } from "./Notebook";
import { CherryChallenge } from "@/components/trackers/CherryChallenge";
import { GlowUp } from "@/components/trackers/GlowUp";
import { Bookshelf } from "@/components/trackers/Bookshelf";

const Mod = ({ title, sub, children, id }: { title: string; sub: string; children: React.ReactNode; id?: string }) => (
  <section className="module" id={id}><div className="planner-card"><span className="pill-header">{title}</span><p className="cherry-subtitle" style={{ margin: "6px 0 14px" }}>{sub}</p>{children}</div></section>
);
import {Reflections} from "@/components/Reading";
export function ChapterView({ chapter }: { chapter: Chapter }) {
  const year=useJournalYear();
  const prev = CHAPTERS[chapter.n - 2], next = CHAPTERS[chapter.n];
  return (
    <div className="sheet">
      <p className="cherry-subtitle" style={{ margin: 0 }}>{year} · chapter {String(chapter.n).padStart(2, "0")}</p>
      <h1 className="cherry-title">{chapter.title}</h1>{chapter.slug==="notes"&&<Reflections general/>}
      {chapter.slug === "health" && <MonthlyFitness key={year}/> }
      {chapter.slug === "sleep" && <SleepTracker key={year}/>}
      {chapter.slug === "singing" && <BodyTracker key={year}/>}
      {chapter.slug === "travel" && <BucketList key={year}/>}
      {chapter.slug === "finance" && <IncomePlanner key={year}/>}
      {chapter.slug === "academics" && <section className="module"><img src="/art/psychology-lessons.webp" alt="Psychology Lessons Everyone Should Know: twelve reminders about thoughts, emotions, habits, boundaries, rest, connection and progress." style={{display:"block",width:"100%",maxWidth:1024,height:"auto",margin:"0 auto"}} /></section>}
      {chapter.slug === "notes" && <BrainDump key={year}/>}
      {chapter.slug === "love" && <MoodTracker key={year}/>}
      {chapter.slug === "home" && <HomeRoutine key={year}/>}
      {chapter.slug === "nutrition" && <HealthyEating key={year}/>}
      {chapter.slug === "beauty" && <SkincareTracker key={year}/>}
      {chapter.slug === "wellness" && <PeriodTracker key={year}/>}
      {chapter.slug === "glow-up" && (<>
        <Mod title="Monthly Glow-Up" sub="Small daily rituals for your best self" id="glow-up"><GlowUp key={year} /></Mod>
      </>)}
      {chapter.slug === "entertainment" && (<>
        <Mod title="100 Days of Reading" sub="one cherry for every day you read" id="reading"><CherryChallenge kind="reading100" count={100} title="Reading challenge" unit="pages" target={20} /></Mod>
        <Mod title="Bookshelf Tracker" sub="colour a book each time you finish one" id="bookshelf"><Bookshelf /></Mod>
      </>)}
      {["annual","monthly","weekly","daily-life","goals","vision-board"].includes(chapter.slug) ? <IllustratedPlanner key={`${year}:${chapter.slug}`} slug={chapter.slug}/> : ["health","wellness","beauty","sleep","nutrition","singing","travel","finance","academics","notes","love","home"].includes(chapter.slug) ? null : <section className="module"><Notebook slug={chapter.slug} showTodo={!["glow-up", "entertainment"].includes(chapter.slug)} heading={chapter.slug === "notes" ? "Notes & Thoughts" : chapter.title} /></section>}
      <nav style={{ display: "flex", justifyContent: "space-between", marginTop: 48 }} aria-label="Turn the page">
        {prev ? <Link className="chip" href={journalPath(year,prev.slug)}>← {prev.title}</Link> : <span />}
        {next ? <Link className="chip" href={journalPath(year,next.slug)}>{next.title} →</Link> : <span />}
      </nav>
    </div>
  );
}
