/**
 * What a component does, in the words people search with. Each component page lists its
 * roles, so a search for "input" finds Select and Slider as well as Input.
 */
export const roles = {
  text: { label: "Takes text", terms: "input text type write enter field" },
  "pick-one": { label: "Picks one", terms: "input choose choice pick select option single" },
  "pick-many": { label: "Picks many", terms: "input choose choices pick multiple multi select options" },
  number: { label: "Takes a number", terms: "input number numeric quantity amount" },
  range: { label: "Takes a range", terms: "input range min max between" },
  date: { label: "Takes a date", terms: "input date day calendar schedule" },
  time: { label: "Takes a time", terms: "input time hour schedule booking" },
  "on-off": { label: "Turns on or off", terms: "input toggle on off boolean setting enable" },
  secret: { label: "Takes a secret", terms: "input password secret pin code credential" },
  search: { label: "Searches", terms: "search find filter lookup query" },
  reorder: { label: "Reorders", terms: "input reorder sort drag arrange rank" },
  confirm: { label: "Asks before acting", terms: "confirm destructive delete danger approve" },
  progress: { label: "Shows progress", terms: "progress loading working pending busy" },
  status: { label: "Shows status", terms: "status message feedback notify notification" },
  navigate: { label: "Navigates", terms: "navigation navigate links route pages back" },
  disclose: { label: "Shows more", terms: "disclose expand collapse reveal more hide" },
  overlay: { label: "Opens over the page", terms: "overlay modal popup floating layer" },
  data: { label: "Shows data", terms: "data table grid rows columns records" },
  layout: { label: "Lays out content", terms: "layout container structure surface" },
  motion: { label: "Animates", terms: "animation animate motion transition" },
  agent: { label: "Works with an agent", terms: "ai agent llm assistant automate" },
  actions: { label: "Holds actions", terms: "actions commands menu buttons" },
  form: { label: "Wraps inputs", terms: "input form validation label error" },
} as const;

export type Role = keyof typeof roles;
export const roleOrder = Object.keys(roles) as Role[];
