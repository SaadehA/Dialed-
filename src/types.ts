export type Tab = 'journal' | 'shared' | 'add' | 'Search';
export type AuthMode = 'signin' | 'signup';
export type RoastLevel = 'Light' | 'Medium' | 'Dark';

export type LocalAccount = {
  name: string;
  email: string;
};

export type CoffeeEntry = {
  id: string;
  userId?: string;
  bean: string;
  roast: RoastLevel;
  grinder: string;
  machine: string;
  grindSize: string;
  input: string;
  output: string;
  notes: string;
  shared?: boolean;
  savedFromCommunity?: boolean;
  date: string;
  authorName?: string;
  authorEmail?: string;
};
