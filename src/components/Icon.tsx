const PATHS = {
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  evidence: "M3 6h7l2 3h9v10H3zM8 14h8",
  tables: "M3 5h18v14H3zM3 10h18M3 14.5h18M9 10v9",
  sql: "M3 5h18v14H3zM7 10l3 2.5L7 15M12.5 15H17",
  arrest:
    "M11 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM21 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM10 10.5l1-3h2l1 3",
  agent: "M4 10h16M7 10l1.5-5h7L17 10M6 14.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0zM13 14.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0zM11 14h2",
};

export type IconName = keyof typeof PATHS;

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export default Icon;
