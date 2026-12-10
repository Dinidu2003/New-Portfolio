// Projects appear in this order in the hall, project index, and case studies.
// image is optional; add images under public/projects/ and reference them here.

export const projects = [
  {
    id: 'cuisinise',
    no: '01',
    title: 'Cuisinise',
    type: 'AI-powered application',
    image: '/projects/Cuisinise.webp',
    summary:
      'An AI-powered food discovery platform for exploring restaurants, understanding menus, discovering cuisines, and finding personalized recipes.',
    problem:
      'Discovering restaurants, understanding unfamiliar menus, and finding suitable recipes often requires several different platforms. Cuisinise brings these experiences together in one intelligent platform that can understand a request and coordinate specialized services to provide relevant food recommendations.',
    built: [
      'Interactive React frontend for food discovery and AI-powered conversations.',
      'User registration, authentication, and chat history management.',
      'AI coordinator that interprets queries and routes work to specialized services.',
      'Cuisine classification and menu analysis, including nutritional insights.',
      'Restaurant discovery by cuisine, location, price, and ratings.',
      'Personalized recipe recommendations and YouTube cooking-video discovery.',
      'Spell correction, user feedback, and parallel execution of specialized AI services.',
    ],
    tech: ['React', 'JavaScript', 'Node.js', 'Express.js', 'Python', 'FastAPI', 'MongoDB', 'Mongoose', 'Machine Learning', 'LLM APIs'],
    layers: [
      ['Frontend', 'React · food discovery and chat'],
      ['API & data', 'Node.js · Express · MongoDB · Mongoose'],
      ['Coordinator', 'Python · FastAPI · query planning'],
      ['AI services', 'Specialized agents · ML · LLM APIs'],
    ],
    testing: [
      'Validation areas included backend and AI-service endpoints.',
      'Checked communication between the Express backend and FastAPI coordinator.',
      'Tested agent integrations and response handling, authentication, and chat persistence.',
      'Reviewed service configuration, environment variables, API communication, and integration issues.',
    ],
    links: [
      {
        label: 'GitHub repository',
        url: 'https://github.com/Dinidu2003/Cuisinise-AI-Food-Discovery-Platform.git',
      },
    ],
  },
  {
    id: 'authentra-ceylon',
    no: '02',
    title: 'Authentra Ceylon',
    type: 'Travel & tourism',
    image: '/projects/Authentra.webp',
    summary:
      'A multilingual travel website showcasing Sri Lankan destinations and experiences while helping international visitors plan personalized journeys.',
    problem:
      'International travellers need an accessible way to discover Sri Lankan destinations, explore travel experiences, and find suitable itineraries. The business needed a modern multilingual website that presents its offerings and makes personalized travel enquiries easier.',
    built: [
      'Destination and travel-experience browsing with curated journey categories and detailed pages.',
      'Personalized trip-planning enquiry form and contact form with submission feedback.',
      'English, French, German, and Italian language support.',
      'FAQ section and embedded location map.',
      'Animated page transitions, interactive elements, lazy-loaded routes, and SEO optimization.',
    ],
    tech: ['React', 'JavaScript', 'Vite', 'React Router', 'i18next', 'Framer Motion', 'CSS Modules', 'Make.com'],
    layers: [
      ['Frontend', 'React · Vite · CSS Modules'],
      ['Routing', 'React Router · lazy-loaded routes'],
      ['Localization', 'i18next · four languages'],
      ['Interactions', 'Framer Motion · Make.com forms'],
    ],
    testing: [
      'Verified the production build with Vite and checked for compilation and build errors.',
    ],
    links: [
      { label: 'Live website', url: 'https://authentraceylon.com/' },
      { label: 'GitHub repository', url: 'https://github.com/Dinidu2003/Authentra-Ceylon.git' },
    ],
  },
  {
    id: 'glimmer22k',
    no: '03',
    title: 'Glimmer22K',
    type: 'E-commerce platform',
    image: '/projects/Glimmer.webp',
    summary:
      'A jewelry e-commerce platform built for a client, with product management and order-processing capabilities.',
    problem:
      'The client needed an online platform to showcase and sell jewelry, where customers could browse collections, manage a cart, and place orders. The business also needed an administration interface for products, inventory, and customer orders.',
    built: [
      'Product catalogue with bracelet, earring, necklace, pendant, and ring categories.',
      'Shopping cart with dynamic price calculations.',
      'Checkout, order processing, and customer order-confirmation emails.',
      'Admin dashboard for managing products, inventory, and orders.',
      'Product image uploads and management.',
      'Customer enquiry contact form.',
      'Authentication and security controls for administrative access.',
    ],
    tech: ['PHP', 'MySQL', 'JavaScript', 'HTML5', 'CSS3', 'EmailJS'],
    layers: [
      ['Frontend', 'HTML5 · CSS3 · Vanilla JavaScript'],
      ['Backend', 'PHP · authentication · cart · checkout'],
      ['Database', 'MySQL / MariaDB · products · inventory · orders'],
      ['Email', 'EmailJS · order confirmations'],
    ],
    testing: [
      'Verified product browsing, category filtering, cart calculations, and checkout workflows.',
      'Tested administrative product creation, updates, and deletion.',
      'Reviewed authentication and session management.',
      'Checked file-upload validation and handling, and implemented protections against SQL injection and XSS.',
    ],
    links: [
      { label: 'GitHub repository', url: 'https://github.com/Dinidu2003/Glimmer-22k.git' },
      { label: 'Live website', url: 'http://www.glimmer22k.com/' },
    ],
  },
  {
    id: 'zero-hour',
    no: '04',
    title: 'ZERO HOUR',
    type: 'Game development',
    image: '/projects/Zero.webp',
    summary:
      'A browser-based bomb-disposal game where players guide a robot through different environments, find hidden bombs, and solve puzzles to complete missions.',
    problem:
      'The project explores distributed services through an interactive game. It brings together external APIs, game progression, and server-side game logic while maintaining an engaging gameplay experience.',
    built: [
      'Keyboard-controlled robot exploration and randomly generated bomb locations.',
      'Four-sector campaign with different environmental conditions.',
      'Wire-cutting, keypad, and cooling bomb-defusal puzzles.',
      'Weather-based gameplay effects using live weather information and fallback behavior.',
      'User registration, authentication, campaign progress, player rankings, and statistics.',
      'Mission management, API activity logging, and sound and visual effects.',
    ],
    tech: ['HTML', 'CSS', 'JavaScript', 'Canvas API', 'Node.js', 'Express.js', 'SQLite', 'REST APIs', 'Open-Meteo API'],
    layers: [
      ['Game client', 'HTML · CSS · JavaScript · Canvas'],
      ['Game API', 'Node.js · Express · missions · game rules'],
      ['Persistence', 'SQLite · accounts · campaign progress'],
      ['Integrations', 'Open-Meteo · Fish Game API · Node test runner'],
    ],
    testing: [
      'Automated tests use the Node.js test runner, an in-memory SQLite database, and simulated API clients.',
      'Tested authentication and account lockout, mission progression, campaign management, and scoring.',
      'Verified puzzle rules, weather fallback behavior, player profiles, and database operations.',
      'Manually examined forged requests and puzzle-answer exposure; reviewed password hashing, session-cookie security, and rate limiting.',
    ],
    links: [{ label: 'GitHub repository', url: 'https://github.com/Dinidu2003/Zero-Hour-Game.git' }],
  },
  {
    id: 'patient-record-management',
    no: '05',
    title: 'Patient Record Management System',
    type: 'Healthcare management',
    image: '/projects/Patient.webp',
    summary:
      'A full-stack patient management application for teaching hospitals to organize patient information and streamline everyday record management.',
    problem:
      'Manual patient-record processes can make information difficult to organize, search, and maintain. This system provides a central place for healthcare staff to manage records and access or update patient information.',
    built: [
      'Patient registration, record creation, updates, viewing, and deletion.',
      'Patient search by name, email, city, assigned doctor, and guardian.',
      'Structured interface for managing patient information.',
      'Responsive interface designed for healthcare environments.',
      'REST API endpoints for patient data operations.',
    ],
    tech: ['HTML5', 'Bootstrap 5', 'JavaScript', 'jQuery', 'AJAX', 'Node.js', 'Express.js', 'MongoDB', 'Mongoose'],
    layers: [
      ['Frontend', 'HTML5 · Bootstrap · jQuery'],
      ['API', 'Node.js · Express.js · REST'],
      ['Database', 'MongoDB · Mongoose'],
      ['Communication', 'AJAX · JSON'],
    ],
    testing: [
      'Testing focus: patient create, retrieve, update, and delete operations.',
      'Search checks cover name, email, city, assigned doctor, and guardian.',
      'Additional validation areas include API request/response handling, MongoDB persistence, and frontend-to-API interactions.',
    ],
    links: [
      {
        label: 'GitHub repository',
        url: 'https://github.com/Dinidu2003/Patient-Record-Management-System.git',
      },
    ],
  },
  {
    id: 'smart-expense-pro',
    no: '06',
    title: 'Smart Expense Pro',
    type: 'Android application',
    image: '/projects/Smart.webp',
    summary:
      'A native Android expense tracker designed around Human-Computer Interaction principles, helping users record, organize, and monitor personal spending.',
    problem:
      'Keeping track of personal expenses can be difficult without a structured way to record and organize transactions. The app simplifies expense management through an accessible mobile interface and cloud-based data storage.',
    built: [
      'Expense recording, management, and categorization.',
      'Firebase Authentication for user accounts.',
      'Cloud-based expense storage and synchronization with Firestore.',
      'Material Design 3 interface with responsive Android layouts.',
      'Offline access to previously available expense data.',
      'User-focused navigation and interaction design.',
    ],
    tech: ['Java', 'Android SDK', 'Android Studio', 'Gradle', 'Firebase Authentication', 'Firebase Firestore', 'Material Design 3', 'OkHttp'],
    layers: [
      ['Mobile app', 'Native Android · Java · Material Design 3'],
      ['Authentication', 'Firebase Authentication'],
      ['Cloud data', 'Firebase Firestore · synchronization'],
      ['Offline support', 'Local access · data synchronization'],
    ],
    testing: [
      'The project includes unit-test and Android instrumentation-test configurations.',
      'Gradle can run unit tests; instrumentation tests can run on a connected device or emulator.',
      'The supplied details do not confirm which tests have been executed.',
    ],
    links: [{ label: 'GitHub repository', url: 'https://github.com/Dinidu2003/HCI-Mobile-App.git' }],
  },
]
