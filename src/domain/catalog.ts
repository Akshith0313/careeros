export const skillIds = [
  "python",
  "git",
  "sql",
  "statistics",
  "ml",
  "api",
  "html",
  "javascript",
  "react",
  "analytics",
  "security",
  "networking",
  "cloud",
  "linux",
  "research",
  "design",
  "product",
] as const;
export type SkillId = (typeof skillIds)[number];
type Skill = {
  name: string;
  hours: number;
  needs: SkillId[];
  description: string;
  source: string;
  aliases: string[];
};

export const skills: Record<SkillId, Skill> = {
  python: {
    name: "Python",
    hours: 4,
    needs: [],
    description: "Write functions and process small collections of data.",
    source: "https://docs.python.org/3/tutorial/",
    aliases: ["python", "pandas"],
  },
  git: {
    name: "Git",
    hours: 2,
    needs: [],
    description: "Record changes and explain work in a clean commit history.",
    source: "https://git-scm.com/book/en/v2",
    aliases: ["git", "version control", "github"],
  },
  sql: {
    name: "SQL",
    hours: 3,
    needs: [],
    description: "Filter, join and summarize structured data.",
    source: "https://www.postgresql.org/docs/current/tutorial-sql.html",
    aliases: ["sql", "postgresql", "mysql", "relational databases"],
  },
  statistics: {
    name: "Statistics",
    hours: 6,
    needs: [],
    description: "Describe distributions and explain uncertainty in a dataset.",
    source: "https://www.khanacademy.org/math/statistics-probability",
    aliases: ["statistics", "probability", "statistical analysis"],
  },
  ml: {
    name: "Machine learning",
    hours: 12,
    needs: ["python", "sql"],
    description:
      "Train a baseline model and evaluate it on data it has never seen.",
    source: "https://developers.google.com/machine-learning/crash-course",
    aliases: ["machine learning", "scikit learn", "scikit-learn", "ml"],
  },
  api: {
    name: "HTTP APIs",
    hours: 5,
    needs: ["git"],
    description: "Request structured data and handle expected failures.",
    source: "https://developer.mozilla.org/en-US/docs/Web/HTTP",
    aliases: ["rest", "api", "apis", "http", "fastapi"],
  },
  html: {
    name: "HTML & CSS",
    hours: 6,
    needs: [],
    description: "Build a responsive page with semantic structure.",
    source: "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    aliases: ["html", "css", "web accessibility"],
  },
  javascript: {
    name: "JavaScript",
    hours: 9,
    needs: ["html"],
    description: "Add state and interactions to a web page.",
    source: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
    aliases: ["javascript", "typescript", "js"],
  },
  react: {
    name: "React",
    hours: 10,
    needs: ["javascript"],
    description:
      "Build a reusable interface and handle forms with accessible controls.",
    source: "https://react.dev/learn",
    aliases: ["react", "react.js", "reactjs"],
  },
  analytics: {
    name: "Data visualization",
    hours: 8,
    needs: ["sql", "statistics"],
    description:
      "Create a chart that answers a specific question with clear units.",
    source: "https://matplotlib.org/stable/tutorials/index.html",
    aliases: ["data visualization", "tableau", "power bi", "matplotlib"],
  },
  security: {
    name: "Secure design",
    hours: 7,
    needs: ["networking"],
    description:
      "Document threats and recommend defensive controls for an application.",
    source: "https://owasp.org/www-project-top-ten/",
    aliases: ["cybersecurity", "secure design", "threat modeling", "owasp"],
  },
  networking: {
    name: "Networking",
    hours: 7,
    needs: ["linux"],
    description: "Describe DNS, HTTP routing and basic network boundaries.",
    source: "https://developer.mozilla.org/en-US/docs/Web/HTTP",
    aliases: ["networking", "dns", "tcp"],
  },
  cloud: {
    name: "Cloud deployment",
    hours: 8,
    needs: ["linux", "git"],
    description: "Explain how services are built, deployed and monitored.",
    source: "https://learn.microsoft.com/en-us/training/azure/",
    aliases: ["cloud", "docker", "kubernetes", "aws", "azure"],
  },
  linux: {
    name: "Linux",
    hours: 5,
    needs: [],
    description: "Use files, permissions and logs in a local environment.",
    source: "https://www.gnu.org/software/coreutils/manual/",
    aliases: ["linux", "bash", "shell"],
  },
  research: {
    name: "User research",
    hours: 5,
    needs: [],
    description:
      "Turn observations into a specific, testable problem statement.",
    source: "https://www.gov.uk/service-manual/user-research",
    aliases: [
      "user research",
      "user interviews",
      "usability testing",
      "ux research",
    ],
  },
  design: {
    name: "Interaction design",
    hours: 8,
    needs: ["research"],
    description: "Prototype a usable flow and explain decisions with evidence.",
    source: "https://www.w3.org/WAI/fundamentals/accessibility-intro/",
    aliases: ["interaction design", "figma", "ui design", "prototyping"],
  },
  product: {
    name: "Product strategy",
    hours: 6,
    needs: ["research"],
    description:
      "Prioritize a small set of solutions and define success metrics.",
    source: "https://www.gov.uk/service-manual/measuring-success",
    aliases: ["product strategy", "prioritization", "product management"],
  },
};

export const careerIds = [
  "ai",
  "web",
  "data",
  "cyber",
  "design",
  "cloud",
  "product",
] as const;
export type CareerId = (typeof careerIds)[number];
export type CareerPath = {
  id: CareerId;
  name: string;
  field: string;
  description: string;
  skills: SkillId[];
  interests: string[];
  roles: string[];
  project: string;
  esco: string;
};

export const careers: Record<CareerId, CareerPath> = {
  ai: {
    id: "ai",
    name: "AI Engineering",
    field: "Intelligent systems",
    description:
      "Use data and software to build reliable features that learn, classify or recommend.",
    skills: ["python", "sql", "ml", "api", "statistics"],
    interests: ["ai", "coding", "data"],
    roles: ["Machine learning intern", "AI developer intern"],
    project: "Campus Study Finder",
    esco: "artificial intelligence engineer",
  },
  web: {
    id: "web",
    name: "Full-Stack Development",
    field: "Web & technology",
    description:
      "Build the interface people use and the services that make it work.",
    skills: ["git", "html", "javascript", "react", "api", "sql"],
    interests: ["coding", "design", "building"],
    roles: ["Frontend intern", "Junior web developer"],
    project: "Student Club Directory",
    esco: "web developer",
  },
  data: {
    id: "data",
    name: "Data Science",
    field: "Data & insights",
    description:
      "Ask testable questions, analyze information and explain what the evidence supports.",
    skills: ["python", "sql", "statistics", "analytics", "ml"],
    interests: ["data", "research", "ai"],
    roles: ["Data analyst intern", "Research assistant"],
    project: "Campus Transit Explorer",
    esco: "data scientist",
  },
  cyber: {
    id: "cyber",
    name: "Cybersecurity",
    field: "Trust & protection",
    description:
      "Help teams understand threats, protect systems and prepare for incidents.",
    skills: ["linux", "networking", "security", "python", "git"],
    interests: ["security", "research", "coding"],
    roles: ["Security operations intern", "Risk analyst intern"],
    project: "Student App Threat Model",
    esco: "cybersecurity specialist",
  },
  design: {
    id: "design",
    name: "Product Design",
    field: "Design & experience",
    description:
      "Research what people need and design interfaces they can use with confidence.",
    skills: ["research", "design", "html"],
    interests: ["design", "people", "research"],
    roles: ["UX design intern", "Product design intern"],
    project: "Accessible Campus Orientation",
    esco: "user interface designer",
  },
  cloud: {
    id: "cloud",
    name: "Cloud Engineering",
    field: "Systems & infrastructure",
    description:
      "Build reliable environments for teams to ship, operate and monitor software.",
    skills: ["git", "linux", "networking", "cloud", "api"],
    interests: ["coding", "building", "security"],
    roles: ["Platform engineering intern", "Cloud support associate"],
    project: "Campus Service Status Board",
    esco: "cloud engineer",
  },
  product: {
    id: "product",
    name: "Product Management",
    field: "People & strategy",
    description:
      "Clarify what to build, why it matters and how a team will measure its impact.",
    skills: ["research", "product", "analytics"],
    interests: ["people", "building", "data"],
    roles: ["Product analyst intern", "Associate product manager"],
    project: "Library Queue Improvement Brief",
    esco: "product manager",
  },
};

export const interests = [
  "ai",
  "coding",
  "data",
  "design",
  "building",
  "security",
  "research",
  "people",
] as const;
export const interestLabels: Record<(typeof interests)[number], string> = {
  ai: "Artificial intelligence",
  coding: "Writing code",
  data: "Finding patterns",
  design: "Designing interfaces",
  building: "Making things",
  security: "Protecting systems",
  research: "Asking questions",
  people: "Helping people",
};

export type Lesson = {
  id: SkillId;
  title: string;
  content: string;
  example: string;
  practice: string;
  flash: [string, string];
  question: string;
  options: string[];
  answer: number;
  feedback: string;
};
export const lessons: Lesson[] = [
  {
    id: "sql",
    title: "SQL fundamentals",
    content:
      "SQL asks a relational database for specific information. SELECT chooses the columns to return, FROM identifies the table, and WHERE filters individual rows before aggregation. ORDER BY sorts the result.",
    example:
      "SELECT title FROM books WHERE category = 'Science' ORDER BY title;",
    practice:
      "Write a query that lists the names of students in year 1, sorted by name. Use the table students and columns name and year.",
    flash: [
      "What is the difference between SELECT and WHERE?",
      "SELECT chooses output columns. WHERE chooses which rows are included.",
    ],
    question: "Which clause limits the results to students in year 1?",
    options: ["SELECT year", "WHERE year = 1", "ORDER BY year"],
    answer: 1,
    feedback:
      "WHERE tests each row against a condition. SELECT controls columns, and ORDER BY changes their presentation order.",
  },
  {
    id: "python",
    title: "Python data foundations",
    content:
      "A list stores values in order. A loop can visit each item and a condition can keep only the values you need. Use descriptive names and test what happens with an empty list.",
    example: "high_scores = [score for score in scores if score >= 80]",
    practice:
      "Write an expression that keeps names longer than five characters. Try it with an empty list.",
    flash: [
      "What does a list comprehension return?",
      "A new list built by applying an expression to selected items.",
    ],
    question: "Which expression keeps scores of 80 and above?",
    options: ["score > 80", "score <= 80", "score >= 80"],
    answer: 2,
    feedback: "The >= operator includes exactly 80 as well as higher values.",
  },
  {
    id: "git",
    title: "Make your first Git commit",
    content:
      "Git records changes in snapshots. Stage the specific files you want included with git add, then use git commit to write the snapshot and an explanation.",
    example: 'git add README.md\ngit commit -m "Explain the project goal"',
    practice:
      "Create a README in a local practice folder and make one commit that explains why you added it.",
    flash: [
      "What is the staging area?",
      "The set of changes you have selected for the next commit.",
    ],
    question: "Which command selects a file for the next commit?",
    options: ["git add", "git status", "git log"],
    answer: 0,
    feedback:
      "git add stages changes. git status reports the current state, and git log lists recorded commits.",
  },
  {
    id: "ml",
    title: "Evaluate a first model",
    content:
      "Training a model and measuring it on the same examples can hide overfitting. Set aside a test split before fitting and compare your model to a simple baseline, such as the most frequent class.",
    example:
      "Train on 80% of examples. Evaluate on the held-out 20% only after choosing the model.",
    practice:
      "Describe how you would evaluate a model that categorizes 200 campus event listings. Name one baseline.",
    flash: [
      "What is a baseline?",
      "A simple reference whose performance your more complex model should improve on.",
    ],
    question: "Which data should you use for the final evaluation?",
    options: [
      "All training data",
      "Only the model's best predictions",
      "An untouched test set",
    ],
    answer: 2,
    feedback:
      "A held-out test set gives a better estimate of performance on new examples.",
  },
  {
    id: "api",
    title: "Understand an HTTP response",
    content:
      "An HTTP request asks an endpoint for information. Check the response status before parsing its body. A service may return a well-formed error, an empty response or no response at all.",
    example: "if (!response.ok) throw new Error('Request was unsuccessful');",
    practice:
      "Sketch how your project would show a loading state and recover when an API is unavailable.",
    flash: [
      "What does status 429 indicate?",
      "The service is limiting requests. Respect its retry guidance.",
    ],
    question: "What should you check before reading a success payload?",
    options: ["The screen size", "The HTTP response status", "The page title"],
    answer: 1,
    feedback:
      "A failed status changes what the response means and how your interface should respond.",
  },
  {
    id: "html",
    title: "Structure a page for everyone",
    content:
      "Semantic HTML makes a page understandable to browsers and assistive technology. Give the main content a landmark, use headings in order, and associate form controls with a visible label.",
    example: '<label for="topic">Topic</label><input id="topic" />',
    practice:
      "Outline a page about student clubs with one main heading, two sections and a labeled search field.",
    flash: [
      "What belongs inside main?",
      "The page's unique content. Repeated navigation normally lives outside it.",
    ],
    question: "Which element connects visible form text to a field?",
    options: ["span", "label", "section"],
    answer: 1,
    feedback:
      "An associated label provides an accessible name and helps users focus a control.",
  },
];

export const opportunityKinds = [
  "Hackathon",
  "Competition",
  "Scholarship",
  "Research",
  "Workshop",
  "Fellowship",
  "Open source",
  "Internship",
  "Job",
] as const;
export type Opportunity = {
  id: string;
  title: string;
  host: string;
  kind: (typeof opportunityKinds)[number];
  description: string;
  required: SkillId[];
  eligibility: string;
  questions?: string[];
};
export const opportunities: Opportunity[] = [
  {
    id: "ai-intern",
    title: "Applied AI Intern",
    host: "Juniper Labs",
    kind: "Internship",
    description:
      "Help a small research team prepare datasets and evaluate a text classifier.",
    required: ["python", "sql", "ml", "git"],
    eligibility: "Sample role for students with a small programming project.",
    questions: [
      "How would you avoid leaking test data into training?",
      "Explain a query that combines data from two tables.",
    ],
  },
  {
    id: "web-intern",
    title: "Frontend Developer Intern",
    host: "Clearfield Studio",
    kind: "Internship",
    description:
      "Build accessible interfaces and document your decisions with a mentor.",
    required: ["html", "javascript", "react", "git"],
    eligibility: "Sample role for students with a web portfolio.",
    questions: [
      "How would you manage a loading state?",
      "How would you test a form using only a keyboard?",
    ],
  },
  {
    id: "cloud-job",
    title: "Junior Cloud Support Associate",
    host: "Arden Systems",
    kind: "Job",
    description:
      "Investigate service health, document incidents and work with an operations team.",
    required: ["cloud", "linux", "networking"],
    eligibility: "Sample entry-level role.",
  },
  {
    id: "build-week",
    title: "Build for Campus Weekend",
    host: "Campus Inventors",
    kind: "Hackathon",
    description:
      "Prototype a small tool that solves a real problem for students.",
    required: ["git", "html", "research"],
    eligibility: "Sample team event for students new to hackathons.",
  },
  {
    id: "patterns",
    title: "Patterns in Public Data",
    host: "Open Field Challenge",
    kind: "Competition",
    description:
      "Explain a finding from a public dataset through a reproducible analysis.",
    required: ["sql", "analytics"],
    eligibility: "Sample event for individual or team entries.",
  },
  {
    id: "open-access",
    title: "Open Access Study Award",
    host: "Pine Education Fund",
    kind: "Scholarship",
    description:
      "Outline a study plan and a project that will make learning more accessible.",
    required: ["research", "product"],
    eligibility: "Sample funding application for students.",
  },
  {
    id: "language",
    title: "Language & Learning Research",
    host: "Cedar Research Group",
    kind: "Research",
    description:
      "Explore how learners search through course materials using a public dataset.",
    required: ["python", "statistics"],
    eligibility: "Sample research opportunity with beginner-friendly tasks.",
  },
  {
    id: "web-shop",
    title: "Accessible Interfaces Workshop",
    host: "Common Screen",
    kind: "Workshop",
    description: "Learn to build and test keyboard-accessible forms.",
    required: ["html"],
    eligibility: "Sample workshop for beginners.",
  },
  {
    id: "tech-fellow",
    title: "Technology for Neighbours",
    host: "Neighbourhood Lab",
    kind: "Fellowship",
    description:
      "Identify needs and prototype a service with a local student team.",
    required: ["research", "product"],
    eligibility: "Sample programme for students.",
  },
  {
    id: "first-pr",
    title: "Open Documentation Sprint",
    host: "Open Desk Collective",
    kind: "Open source",
    description:
      "Improve the docs of an example library and explain your contributions.",
    required: ["git", "api"],
    eligibility: "Sample sprint for first-time contributors.",
  },
];
export const sampleDescription =
  "Applied AI Intern. Required: Python, SQL, Git and machine learning. Preferred: HTTP APIs. Current university enrolment preferred. Build or share one small data project. Prior work experience is not required.";
export const projectSteps = [
  "Define the problem and success criteria",
  "Build and test a working version",
  "Document decisions and results",
];
