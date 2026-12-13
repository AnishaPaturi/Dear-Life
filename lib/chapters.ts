export type Chapter = { n: number; slug: string; title: string; page: number };
const entries = [
['annual','Annual Planner'],
['monthly','Monthly Planner'],
['weekly','Weekly Planner'],
['daily-life','Daily Life'],
['goals','Goals & Resolutions'],
['vision-board','Vision Board'],
['health','Health & Fitness'],
['wellness','Period Tracker'],
['glow-up','Glow-Up Rituals'],
['beauty','Skincare Tracker'],
['sleep','Sleep Tracker'],
['nutrition','Healthy Eating Tracker'],
['entertainment','Entertainment'],
['singing','Body Tracker'],
['travel','Bucket List'],
['finance','Income Planner'],
['academics','Psychology Lessons'],
['notes','Notes & Thoughts'],
['love','Mood Tracker'],
['home','Home & Routine']
];
export const CHAPTERS: Chapter[] = entries.map(([slug,title],i)=>({n:i+1,slug,title,page:i+1}));
export const bySlug = (s: string) => CHAPTERS.find(c => c.slug === s);
