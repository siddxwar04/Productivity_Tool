import { Article, ArticleCategory } from '../types/article';

type Suggestion = [category: Exclude<ArticleCategory, 'all'>, title: string, description: string, url: string];

/** Shown before anything has been downloaded. Every link was opened and checked in December 2026. */
const SUGGESTIONS: Suggestion[] = [
  ['studytips', 'Retrieval practice', 'Test yourself instead of re-reading, and why it works.', 'https://www.learningscientists.org/blog/2016/6/23-1'],
  ['studytips', 'Spaced practice', 'Spread the same study time over several days.', 'https://www.learningscientists.org/blog/2016/7/21-1'],
  ['studytips', 'The Feynman technique', 'Explain an idea in plain words to find what you have not understood yet.', 'https://fs.blog/feynman-technique/'],
  ['studytips', 'What is retrieval practice?', 'A short introduction from researchers who study it.', 'https://www.retrievalpractice.org/why-it-works'],
  ['productivity', 'The Pomodoro technique', 'Work in short sprints with breaks in between.', 'https://www.todoist.com/productivity-methods/pomodoro-technique'],
  ['productivity', 'Eat the frog', 'Do the most important task first.', 'https://www.todoist.com/productivity-methods/eat-the-frog'],
  ['productivity', 'The 2-minute rule', 'Make starting so easy that it is hard to put off.', 'https://jamesclear.com/how-to-stop-procrastinating'],
  ['productivity', 'The productivity guide', 'Time management tips collected in one place.', 'https://jamesclear.com/productivity'],
  ['examprep', 'Tips on preparing for exams', 'Advice from the NHS on revising and staying calm.', 'https://www.nhs.uk/mental-health/children-and-young-adults/help-for-teenagers-young-adults-and-students/tips-on-preparing-for-exams/'],
  ['examprep', 'Studying for and taking exams', 'Guides from the Cornell Learning Strategies Center.', 'https://lsc.cornell.edu/how-to-study/studying-for-and-taking-exams/'],
  ['examprep', 'Creating a study schedule', 'Plan the days before an exam.', 'https://lsc.cornell.edu/how-to-study/studying-for-and-taking-exams/guidelines-for-creating-a-study-schedule/'],
  ['timemanagement', 'Time blocking', 'Give every hour of the day a job.', 'https://www.todoist.com/productivity-methods/time-blocking'],
  ['timemanagement', 'The Eisenhower matrix', 'Sort what is urgent from what is important.', 'https://www.todoist.com/productivity-methods/eisenhower-matrix'],
  ['timemanagement', 'The planning fallacy', 'Why tasks take longer than you expect.', 'https://nesslabs.com/planning-fallacy'],
  ['timemanagement', 'How to stop procrastinating', 'Notice it, understand why, then act.', 'https://www.mindtools.com/a5plzk8/how-to-stop-procrastinating/'],
  ['wellness', 'Sleep hygiene', 'Habits that make good sleep more likely.', 'https://www.sleepfoundation.org/sleep-hygiene'],
  ['wellness', 'About sleep', 'How much sleep you need, by age.', 'https://www.cdc.gov/sleep/about/index.html'],
  ['wellness', 'The importance of stretching', 'Why to stretch, and where to start.', 'https://www.harvardhealth.org/healthy-aging-and-longevity/the-importance-of-stretching'],
  ['wellness', 'Healthy eating plate', 'What to put on your plate.', 'https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/'],
  ['notetaking', 'The Cornell note-taking system', 'Split the page into cues, notes and a summary.', 'https://lsc.cornell.edu/how-to-study/taking-notes/cornell-note-taking-system/'],
  ['notetaking', 'Note-taking strategies', 'Different ways to take notes in class.', 'https://lsc.cornell.edu/how-to-study/taking-notes/'],
  ['notetaking', 'Taking notes by hand', 'What researchers found when they compared pens and laptops.', 'https://www.npr.org/2016/04/17/474525392/attention-students-put-your-laptops-away'],
  ['notetaking', 'How to make a mind map', 'Draw how ideas connect.', 'https://www.mindmapping.com/'],
];

const ID_PREFIX = 'fb-';

export const BUILT_IN_ARTICLES: Article[] = SUGGESTIONS.map(([category, title, description, url]) => ({
  id: `${ID_PREFIX}${url}`,
  title,
  description,
  url,
  imageUrl: null,
  publishedAt: '',
  source: new URL(url).hostname.replace(/^www\./, ''),
  category,
}));

export function isBuiltIn(article: Article): boolean {
  return article.id.startsWith(ID_PREFIX);
}
