// Full Stack practice sheet: build tasks with links to official docs.
import type { SheetSection } from './sheetTypes'

export const FULLSTACK_SHEET: SheetSection[] = [
 {
  "id": "html-css",
  "name": "HTML & CSS",
  "problems": [
   {
    "id": "fs/html-css/1",
    "title": "Semantic page layout",
    "difficulty": "Easy",
    "desc": "Build a page with header, nav, main, section and footer. No div soup.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTML/Element",
      "label": "MDN: HTML elements",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/html-css/2",
    "title": "Flexbox navbar + card row",
    "difficulty": "Easy",
    "desc": "Make a responsive navbar and a row of 3 cards using only Flexbox.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox",
      "label": "MDN: Flexbox",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/html-css/3",
    "title": "Responsive grid gallery",
    "difficulty": "Medium",
    "desc": "Create a photo/product grid: 1 column on phones, 2 on tablets, 4 on desktop.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout",
      "label": "MDN: Grid",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/html-css/4",
    "title": "Mobile-first media queries",
    "difficulty": "Easy",
    "desc": "Take any page and make it look good at 360px, 768px and 1280px.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries",
      "label": "MDN: Media queries",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/html-css/5",
    "title": "Accessible signup form",
    "difficulty": "Medium",
    "desc": "Labels, required fields, error messages and keyboard-only usage.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/form",
      "label": "MDN: form",
      "kind": "article"
     },
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/Accessibility",
      "label": "MDN: Accessibility",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/html-css/6",
    "title": "Product card with hover effects",
    "difficulty": "Easy",
    "desc": "Image, title, price, button; smooth hover and focus styles.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions/Using_CSS_transitions",
      "label": "MDN: Transitions",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "javascript",
  "name": "JavaScript",
  "problems": [
   {
    "id": "fs/javascript/1",
    "title": "Array methods drills",
    "difficulty": "Easy",
    "desc": "Solve 10 small tasks with map, filter, reduce, find and sort.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
      "label": "MDN: Array",
      "kind": "article"
     },
     {
      "url": "https://javascript.info/",
      "label": "javascript.info",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/2",
    "title": "Closures: counter and once()",
    "difficulty": "Medium",
    "desc": "Write a counter factory and a function that can only run once.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures",
      "label": "MDN: Closures",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/3",
    "title": "DOM: to-do list (no framework)",
    "difficulty": "Easy",
    "desc": "Add, tick and delete items by handling click and submit events.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction",
      "label": "MDN: DOM",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/4",
    "title": "Fetch a public API and render it",
    "difficulty": "Medium",
    "desc": "Call any public JSON API and show results as cards with loading and error states.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
      "label": "MDN: Fetch",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/5",
    "title": "Promises and async/await",
    "difficulty": "Medium",
    "desc": "Rewrite callback code with promises, then with async/await. Run two calls in parallel.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises",
      "label": "MDN: Promises",
      "kind": "article"
     },
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function",
      "label": "MDN: async",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/6",
    "title": "Debounced search box",
    "difficulty": "Medium",
    "desc": "Wait 300ms after typing stops before calling the API.",
    "links": [
     {
      "url": "https://javascript.info/",
      "label": "javascript.info",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/7",
    "title": "Error handling with try/catch",
    "difficulty": "Easy",
    "desc": "Show a friendly message when a request fails or JSON is invalid.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
      "label": "MDN: JS Guide",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/javascript/8",
    "title": "Mini project: quiz app",
    "difficulty": "Medium",
    "desc": "Questions from an array, score, timer and a results screen.",
    "links": [
     {
      "url": "https://javascript.info/",
      "label": "javascript.info",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "typescript",
  "name": "TypeScript",
  "problems": [
   {
    "id": "fs/typescript/1",
    "title": "Type your data",
    "difficulty": "Easy",
    "desc": "Write interfaces for a User, Product and Order, then use them in functions.",
    "links": [
     {
      "url": "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html",
      "label": "TS: Everyday types",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/typescript/2",
    "title": "Narrowing practice",
    "difficulty": "Medium",
    "desc": "Handle string | number | null safely with typeof and in checks.",
    "links": [
     {
      "url": "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
      "label": "TS: Narrowing",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/typescript/3",
    "title": "A generic helper",
    "difficulty": "Medium",
    "desc": "Write a generic function like first<T>(items: T[]) and a typed fetch wrapper.",
    "links": [
     {
      "url": "https://www.typescriptlang.org/docs/handbook/2/generics.html",
      "label": "TS: Generics",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/typescript/4",
    "title": "Typed object shapes",
    "difficulty": "Easy",
    "desc": "Optional and readonly fields, and a Partial<User> update function.",
    "links": [
     {
      "url": "https://www.typescriptlang.org/docs/handbook/2/objects.html",
      "label": "TS: Object types",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "react",
  "name": "React",
  "problems": [
   {
    "id": "fs/react/1",
    "title": "Components and props",
    "difficulty": "Easy",
    "desc": "Split a page into 4 small components that receive props.",
    "links": [
     {
      "url": "https://react.dev/learn/your-first-component",
      "label": "react.dev: Your first component",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/2",
    "title": "State: counter, toggle, form",
    "difficulty": "Easy",
    "desc": "Use useState for three tiny widgets.",
    "links": [
     {
      "url": "https://react.dev/learn/state-a-components-memory",
      "label": "react.dev: State",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/3",
    "title": "Render lists with keys",
    "difficulty": "Easy",
    "desc": "Show an array of products and filter it with a search input.",
    "links": [
     {
      "url": "https://react.dev/learn/rendering-lists",
      "label": "react.dev: Lists",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/4",
    "title": "Controlled form",
    "difficulty": "Medium",
    "desc": "A signup form with live validation and a disabled submit button.",
    "links": [
     {
      "url": "https://react.dev/reference/react-dom/components/input",
      "label": "react.dev: input",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/5",
    "title": "Fetch data in useEffect",
    "difficulty": "Medium",
    "desc": "Load data on mount with loading, error and empty states. Clean up properly.",
    "links": [
     {
      "url": "https://react.dev/learn/synchronizing-with-effects",
      "label": "react.dev: Synchronizing with Effects",
      "kind": "article"
     },
     {
      "url": "https://react.dev/reference/react/useEffect",
      "label": "react.dev: useEffect",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/6",
    "title": "Lift state up",
    "difficulty": "Medium",
    "desc": "Two sibling components that share one piece of state.",
    "links": [
     {
      "url": "https://react.dev/learn/sharing-state-between-components",
      "label": "react.dev: Sharing state",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/7",
    "title": "Write a custom hook",
    "difficulty": "Medium",
    "desc": "Extract useFetch or useLocalStorage and reuse it in two places.",
    "links": [
     {
      "url": "https://react.dev/learn/reusing-logic-with-custom-hooks",
      "label": "react.dev: Custom hooks",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/react/8",
    "title": "Context for theme or cart",
    "difficulty": "Hard",
    "desc": "Provide a theme or shopping cart to the whole tree.",
    "links": [
     {
      "url": "https://react.dev/learn/passing-data-deeply-with-context",
      "label": "react.dev: Context",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "node-js-express",
  "name": "Node.js & Express",
  "problems": [
   {
    "id": "fs/node-js-express/1",
    "title": "Hello server",
    "difficulty": "Easy",
    "desc": "Start an Express server with two routes and test it in the browser.",
    "links": [
     {
      "url": "https://expressjs.com/en/starter/hello-world.html",
      "label": "Express: Hello world",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/node-js-express/2",
    "title": "Routes, params and query",
    "difficulty": "Easy",
    "desc": "GET /items/:id and GET /items?search=...",
    "links": [
     {
      "url": "https://expressjs.com/en/guide/routing.html",
      "label": "Express: Routing",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/node-js-express/3",
    "title": "Write middleware",
    "difficulty": "Medium",
    "desc": "A request logger and an auth-check middleware.",
    "links": [
     {
      "url": "https://expressjs.com/en/guide/using-middleware.html",
      "label": "Express: Middleware",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/node-js-express/4",
    "title": "REST CRUD for notes",
    "difficulty": "Medium",
    "desc": "POST, GET, PUT and DELETE for a notes resource (in-memory first).",
    "links": [
     {
      "url": "https://expressjs.com/en/guide/routing.html",
      "label": "Express: Routing",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/node-js-express/5",
    "title": "Validation and error handler",
    "difficulty": "Medium",
    "desc": "Reject bad input with 400 and add one central error-handling middleware.",
    "links": [
     {
      "url": "https://expressjs.com/en/guide/error-handling.html",
      "label": "Express: Error handling",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/node-js-express/6",
    "title": "Environment variables",
    "difficulty": "Easy",
    "desc": "Read PORT and secrets from process.env, never commit them.",
    "links": [
     {
      "url": "https://nodejs.org/api/process.html#processenv",
      "label": "Node: process.env",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "http-rest",
  "name": "HTTP & REST",
  "problems": [
   {
    "id": "fs/http-rest/1",
    "title": "Methods and status codes",
    "difficulty": "Easy",
    "desc": "List when to use GET, POST, PUT, PATCH, DELETE and the 200/201/400/401/404/500 codes.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods",
      "label": "MDN: Methods",
      "kind": "article"
     },
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status",
      "label": "MDN: Status codes",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/http-rest/2",
    "title": "Fix a CORS error",
    "difficulty": "Medium",
    "desc": "Make a frontend on one port call an API on another, and explain why it failed first.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS",
      "label": "MDN: CORS",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/http-rest/3",
    "title": "Design a REST API on paper",
    "difficulty": "Medium",
    "desc": "Write endpoints and JSON shapes for a shop: products, cart, orders.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Glossary/REST",
      "label": "MDN: REST",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/http-rest/4",
    "title": "Test with curl",
    "difficulty": "Easy",
    "desc": "Call your own API with curl for each method.",
    "links": [
     {
      "url": "https://curl.se/docs/manual.html",
      "label": "curl manual",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "sql-databases",
  "name": "SQL & Databases",
  "problems": [
   {
    "id": "fs/sql-databases/1",
    "title": "Create tables with constraints",
    "difficulty": "Easy",
    "desc": "products, customers, orders with primary keys, NOT NULL and CHECK.",
    "links": [
     {
      "url": "https://www.postgresql.org/docs/current/ddl-constraints.html",
      "label": "PostgreSQL: Constraints",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/sql-databases/2",
    "title": "SELECT, WHERE, ORDER BY",
    "difficulty": "Easy",
    "desc": "Ten queries on your own tables.",
    "links": [
     {
      "url": "https://www.postgresql.org/docs/current/tutorial-select.html",
      "label": "PostgreSQL: SELECT tutorial",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/sql-databases/3",
    "title": "Foreign keys and one-to-many",
    "difficulty": "Medium",
    "desc": "Link orders to customers and try to break the rule.",
    "links": [
     {
      "url": "https://www.postgresql.org/docs/current/tutorial-fk.html",
      "label": "PostgreSQL: Foreign keys",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/sql-databases/4",
    "title": "JOINs",
    "difficulty": "Medium",
    "desc": "List orders with customer names; find customers with no orders.",
    "links": [
     {
      "url": "https://www.postgresql.org/docs/current/tutorial-join.html",
      "label": "PostgreSQL: Joins",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/sql-databases/5",
    "title": "GROUP BY and aggregates",
    "difficulty": "Medium",
    "desc": "Total sales per day and top 5 products.",
    "links": [
     {
      "url": "https://www.postgresql.org/docs/current/tutorial-agg.html",
      "label": "PostgreSQL: Aggregates",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/sql-databases/6",
    "title": "Add an index",
    "difficulty": "Hard",
    "desc": "Make a slow query faster and explain why it helped.",
    "links": [
     {
      "url": "https://www.postgresql.org/docs/current/indexes-intro.html",
      "label": "PostgreSQL: Indexes",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "auth-security",
  "name": "Auth & Security",
  "problems": [
   {
    "id": "fs/auth-security/1",
    "title": "Email + password login with Supabase",
    "difficulty": "Medium",
    "desc": "Signup, login, logout and show only the logged-in user's data.",
    "links": [
     {
      "url": "https://supabase.com/docs/guides/auth/passwords",
      "label": "Supabase: Passwords",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/auth-security/2",
    "title": "Row Level Security",
    "difficulty": "Hard",
    "desc": "Write policies so one user can never read another user's rows. Test with two accounts.",
    "links": [
     {
      "url": "https://supabase.com/docs/guides/database/postgres/row-level-security",
      "label": "Supabase: RLS",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/auth-security/3",
    "title": "Password storage basics",
    "difficulty": "Medium",
    "desc": "Explain hashing vs encryption and why you never store plain passwords.",
    "links": [
     {
      "url": "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html",
      "label": "OWASP: Password storage",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/auth-security/4",
    "title": "OWASP Top 10 checklist",
    "difficulty": "Medium",
    "desc": "Read the list and check your project for each item.",
    "links": [
     {
      "url": "https://owasp.org/www-project-top-ten/",
      "label": "OWASP Top 10",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "git-github",
  "name": "Git & GitHub",
  "problems": [
   {
    "id": "fs/git-github/1",
    "title": "Init, commit, push",
    "difficulty": "Easy",
    "desc": "Put a project on GitHub with 5 meaningful commits.",
    "links": [
     {
      "url": "https://git-scm.com/book/en/v2/Git-Basics-Getting-a-Git-Repository",
      "label": "Pro Git: Getting a repo",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/git-github/2",
    "title": "Branch and merge",
    "difficulty": "Medium",
    "desc": "Build a feature on a branch, merge it and resolve one conflict.",
    "links": [
     {
      "url": "https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell",
      "label": "Pro Git: Branches",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/git-github/3",
    "title": "Open a pull request",
    "difficulty": "Medium",
    "desc": "Open a PR on your own repo, review it and merge.",
    "links": [
     {
      "url": "https://docs.github.com/en/pull-requests",
      "label": "GitHub: Pull requests",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "testing",
  "name": "Testing",
  "problems": [
   {
    "id": "fs/testing/1",
    "title": "First unit tests",
    "difficulty": "Easy",
    "desc": "Test 3 pure functions with Vitest.",
    "links": [
     {
      "url": "https://vitest.dev/guide/",
      "label": "Vitest guide",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/testing/2",
    "title": "Test a React component",
    "difficulty": "Medium",
    "desc": "Render a form, type into it and check the result.",
    "links": [
     {
      "url": "https://testing-library.com/docs/react-testing-library/intro/",
      "label": "Testing Library: React",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/testing/3",
    "title": "Test one API route",
    "difficulty": "Medium",
    "desc": "Send a request to your Express route and check status and body.",
    "links": [
     {
      "url": "https://vitest.dev/guide/",
      "label": "Vitest guide",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "deploy",
  "name": "Deploy",
  "problems": [
   {
    "id": "fs/deploy/1",
    "title": "Deploy a Vite app to Vercel",
    "difficulty": "Easy",
    "desc": "Connect GitHub, deploy and open the live link.",
    "links": [
     {
      "url": "https://vercel.com/docs/frameworks/vite",
      "label": "Vercel: Vite",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/deploy/2",
    "title": "Environment variables on Vercel",
    "difficulty": "Easy",
    "desc": "Add keys in the dashboard and redeploy.",
    "links": [
     {
      "url": "https://vercel.com/docs/environment-variables",
      "label": "Vercel: Env variables",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/deploy/3",
    "title": "Custom domain",
    "difficulty": "Medium",
    "desc": "Attach a domain and check HTTPS.",
    "links": [
     {
      "url": "https://vercel.com/docs/domains",
      "label": "Vercel: Domains",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/deploy/4",
    "title": "Go-live checklist for Supabase",
    "difficulty": "Medium",
    "desc": "RLS on every table, backups and rate limits reviewed.",
    "links": [
     {
      "url": "https://supabase.com/docs/guides/deployment/going-into-prod",
      "label": "Supabase: Going into prod",
      "kind": "article"
     }
    ]
   }
  ]
 },
 {
  "id": "mini-projects",
  "name": "Mini Projects",
  "problems": [
   {
    "id": "fs/mini-projects/1",
    "title": "Portfolio website",
    "difficulty": "Easy",
    "desc": "Hero, projects, contact. Fully responsive and deployed.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development",
      "label": "MDN: Learn web development",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/mini-projects/2",
    "title": "Weather app",
    "difficulty": "Medium",
    "desc": "Search a city, show forecast cards, handle errors.",
    "links": [
     {
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
      "label": "MDN: Fetch",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/mini-projects/3",
    "title": "Notes app with Supabase",
    "difficulty": "Medium",
    "desc": "Login, create, edit, delete and search notes. Data saved per user.",
    "links": [
     {
      "url": "https://supabase.com/docs/guides/auth",
      "label": "Supabase: Auth",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/mini-projects/4",
    "title": "E-commerce: products, cart, checkout page",
    "difficulty": "Hard",
    "desc": "Product list, filters, cart with quantities and an order summary.",
    "links": [
     {
      "url": "https://react.dev/learn/thinking-in-react",
      "label": "react.dev: Thinking in React",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/mini-projects/5",
    "title": "Real-time chat",
    "difficulty": "Hard",
    "desc": "Rooms and live messages (Socket.IO or Supabase Realtime).",
    "links": [
     {
      "url": "https://supabase.com/docs/guides/realtime",
      "label": "Supabase: Realtime",
      "kind": "article"
     }
    ]
   },
   {
    "id": "fs/mini-projects/6",
    "title": "Full-stack capstone with your own idea",
    "difficulty": "Hard",
    "desc": "Auth, database, API, tests, deployment and a README with screenshots.",
    "links": [
     {
      "url": "https://vercel.com/docs/frameworks/vite",
      "label": "Vercel: Vite",
      "kind": "article"
     }
    ]
   }
  ]
 }
]
