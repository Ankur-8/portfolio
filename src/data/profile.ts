// All portfolio content lives here. Edit this file to update the site.

export const profile = {
  name: "Ankur Bhardwaj",
  role: "Software Engineer",
  tagline:
    "I build full-stack and AI-powered applications, from RAG pipelines and voice agents to data dashboards.",
  about: [
    "I'm a Software Engineer at NouxAI, where I work on NouxMe, a patient-facing personal health record app, and NouxVoice, a platform for multilingual agentic AI voice agents.",
    "I studied Computer Science and Statistics at the University of British Columbia. I like work that sits between software and data: building systems that turn messy information into something people can actually use.",
  ],
  email: "ankurbh08@gmail.com",
  links: {
    github: "https://github.com/Ankur-8",
    linkedin: "https://www.linkedin.com/in/ankurb75/",
  },
};

export type Experience = {
  title: string;
  company: string;
  location: string;
  period: string;
  points: string[];
};

export const experience: Experience[] = [
  {
    title: "Software Engineer",
    company: "NouxAI",
    location: "Melbourne, Australia (Remote)",
    period: "Jul 2026 – Present",
    points: [
      "Evaluated cost-effective, scalable technology stacks and cloud hosting infrastructure for the rapid development and deployment of the NouxMe iOS and Android apps.",
      "Ran comprehensive testing of NouxVoice, optimizing the performance of multilingual agentic AI voice agents built on real-time SIP telephony infrastructure.",
      "Validated clinical workflows and patient data synchronization within NouxMe, ensuring a reliable patient-facing personal health record (PHR) experience.",
    ],
  },
  {
    title: "Data Analyst",
    company: "UBC Campus and Community Planning",
    location: "Vancouver, BC",
    period: "Jan 2025 – Sep 2025",
    points: [
      "Engineered an ETL pipeline that extracted and unified over 100,000 rows from disparate sources into a central database.",
      "Accelerated senior management decision-making by 25% with interactive Tableau dashboards, presenting complex analytics to non-technical stakeholders.",
    ],
  },
];

export type Project = {
  name: string;
  stack: string[];
  summary: string;
  points: string[];
  repo?: string;
  demo?: string;
};

export const projects: Project[] = [
  {
    name: "FastRAG",
    stack: ["Python", "FastAPI", "Streamlit", "LangChain", "ChromaDB"],
    summary:
      "A full-stack Retrieval-Augmented Generation app for chatting with your PDFs.",
    points: [
      "Decoupled FastAPI backend and Streamlit frontend, communicating over REST for PDF processing and stateful chat.",
      "Google Gemini 3.5 Flash and Generative AI embeddings via LangChain for context-aware answers.",
      "Vector search on ChromaDB with recursive character text splitting for accurate retrieval.",
    ],
  },
  {
    name: "UBC Lens",
    stack: ["Vue.js", "Python", "JavaScript", "BERT", "NLTK"],
    summary:
      "A web app that helps UBC students choose courses using real student discussion.",
    points: [
      "Extracted 5,000+ Canvas discussion threads and surfaced trends with BERT sentiment analysis.",
      "Privacy-safe insights through a local GenAI chatbot running Llama 3 on Ollama, so student data never leaves the machine.",
    ],
  },
  {
    name: "Valorant Tracker",
    stack: ["SQL", "Oracle DBMS", "JavaScript", "Express.js"],
    summary: "A stats tracker for Valorant backed by a relational database.",
    points: [
      "BCNF-normalized schema with ISA hierarchies and functional dependencies to ensure data integrity.",
      "HTML/JavaScript frontend on an Express.js backend that runs complex SQL queries.",
    ],
  },
  {
    name: "Campus Capture",
    stack: ["TypeScript", "JavaScript", "Express.js"],
    summary: "A RESTful service for ingesting and querying large campus datasets.",
    points: [
      "Asynchronous processing of large datasets, with multi-format file handling via parse5, fs-extra and JSZip.",
      "Agile testing across backend and frontend for reliable REST API integration.",
    ],
  },
];

export const skills: { group: string; items: string[] }[] = [
  {
    group: "Languages",
    items: ["Python", "TypeScript", "JavaScript", "Java", "C/C++", "SQL", "R", "HTML", "CSS"],
  },
  {
    group: "Frameworks",
    items: ["React", "Node.js", "Express.js", "FastAPI", "Flask", "LangChain", "NumPy", "pandas", "scikit-learn", "JUnit"],
  },
  {
    group: "Tools",
    items: ["Git", "GitHub", "Azure", "Tableau", "Power BI", "Jupyter", "RStudio", "Excel"],
  },
  {
    group: "Certifications",
    items: ["AZ-900 Azure Fundamentals", "DP-900 Azure Data Fundamentals"],
  },
];

export const education = {
  school: "University of British Columbia",
  degree: "BSc, Computer Science and Statistics",
  period: "Graduated May 2026",
  coursework: [
    "Data Structures & Algorithms",
    "Operating Systems",
    "Machine Learning",
    "Statistical Inference",
    "Software Engineering",
    "Computer Networking",
    "Distributed Systems",
  ],
};
