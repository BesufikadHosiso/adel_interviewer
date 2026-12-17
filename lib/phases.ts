export type PhaseNumber = 1 | 2 | 3;

export type Phase = {
  number: PhaseNumber;
  name: string;
  goal: string;
  openingQuestion: string;
};

export const PHASES: readonly Phase[] = [
  {
    number: 1,
    name: "Problems",
    goal: "Find the biggest problem and the leader's role",
    openingQuestion:
      "What is your role, and what problem at school bothers you most?",
  },
  {
    number: 2,
    name: "Details",
    goal: "A real example, how often, who is affected, cost",
    openingQuestion: "Tell me about the last time this problem happened.",
  },
  {
    number: 3,
    name: "Current solution",
    goal: 'How it is handled now, what failed, what "solved" looks like',
    openingQuestion: "How do you handle this problem today?",
  },
] as const;
