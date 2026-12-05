export type SamplePrompt = {
  label: string;
  tag: string;
  idea: string;
  projectType: string;
  timeframe: string;
  teamSize: string;
};

export const SAMPLE_PROMPTS: SamplePrompt[] = [
  {
    label: "Campus food waste app",
    tag: "Hackathon",
    idea: "We want to make an app that reduces food waste in our college canteen. Maybe students can see leftover food and get it cheaper. It will cut waste by 80%.",
    projectType: "Hackathon",
    timeframe: "48 hours",
    teamSize: "4 people",
  },
  {
    label: "AI study buddy",
    tag: "Class project",
    idea: "An AI study buddy that reads my lecture notes and quizzes me before exams. It should work for any subject and be better than existing apps.",
    projectType: "Class project",
    timeframe: "6 weeks",
    teamSize: "2 people",
  },
  {
    label: "Lost and found for campus",
    tag: "Personal project",
    idea: "Something like a lost and found website for our university where people post things they found and owners can claim them.",
    projectType: "Personal project",
    timeframe: "",
    teamSize: "Just me",
  },
];

export const PROJECT_TYPES = ["Hackathon", "Class project", "Personal project", "Startup idea"];
