export const PROJECT_TEMPLATES = [
  {
    title: "Admin dashboard",
    prompt:
      "Create an admin dashboard with a collapsible sidebar, four stat cards, a revenue chart drawn with SVG, and a customers table with search, status filter and pagination using local state. Keep the visual grouping clear and the layout balanced.",
  },
  {
    title: "Kanban board",
    prompt:
      "Build a kanban board with To do, In progress and Done columns. Use @dnd-kit/core for drag and drop between columns, and let me add, edit and delete cards with local state. Use consistent column widths and clear drop targets.",
  },
  {
    title: "Online store",
    prompt:
      "Build a store page with category filters, a sortable product grid and a cart drawer where I can change quantities and remove items, all with local state. Focus on clear typography, spacing and button states.",
  },
  {
    title: "Streaming homepage",
    prompt:
      "Build a dark-mode streaming homepage with a hero banner using a rich gradient, horizontally scrolling rows of titles, and a details modal with a play button, using mock data and local state.",
  },
  {
    title: "Rental listings",
    prompt:
      "Build a holiday rental listings page with a filter sidebar (price range, guests, amenities), a responsive grid of listing cards, and a details modal with a booking summary, using mock data and local state.",
  },
  {
    title: "Music player",
    prompt:
      "Build a music player with a playlist sidebar, an album view with a track list, and a fixed playback bar with play/pause, next, previous, seek and volume, managed with local state. Use dark mode.",
  },
  {
    title: "SaaS landing page",
    prompt:
      "Build a landing page for a time-tracking app: hero with product screenshot placeholder, feature sections, a three-tier pricing table with a monthly/yearly toggle, testimonials and an FAQ accordion.",
  },
  {
    title: "Personal finance tracker",
    prompt:
      "Build a personal finance tracker where I can add income and expenses with categories, see a monthly summary with an SVG donut chart, and filter transactions. Persist data in localStorage.",
  },
] as const;
