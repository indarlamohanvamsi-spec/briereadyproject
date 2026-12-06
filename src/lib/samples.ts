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
    label: "Bakery website",
    tag: "Website",
    idea: "Hi, we need a website for our bakery. Something modern, maybe with online orders. We want it soon, budget is flexible.",
    projectType: "Website",
    timeframe: "",
    teamSize: "",
  },
  {
    label: "Gym class booking app",
    tag: "Mobile app",
    idea: "Hey! So we run 2 gyms and members keep asking for an app to book classes. Needs to work on iPhone and Android, and maybe payments too?? Our old developer said it would only take 2 weeks. Can you send a quote by Friday?",
    projectType: "Mobile app",
    timeframe: "",
    teamSize: "",
  },
  {
    label: "Dental clinic redesign",
    tag: "Website",
    idea: "Our dental clinic site looks really outdated and we're losing patients because of it. We need a full redesign, online appointment booking, and we must be #1 on Google. Launch has to be before March. Budget is around $3k but can stretch a bit.",
    projectType: "Website",
    timeframe: "",
    teamSize: "",
  },
];

export const PROJECT_TYPES = ["Website", "Online store", "Web app", "Mobile app"];
