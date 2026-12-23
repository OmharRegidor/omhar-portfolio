// What Omhar offers, in the same words as the homepage JSON-LD Service list and llms.txt.
// Keep the three in sync. Facts only, no prices, dates or availability.
export const services = [
  {
    name: "WhatsApp ordering systems",
    summary:
      "Customers order in a normal WhatsApp chat. Each confirmed order lands on an order dashboard for the team, and delivery updates go back to the customer on the same chat.",
  },
  {
    name: "Booking and back-office systems",
    summary:
      "Online booking with an availability calendar and an admin dashboard, plus back-office tools for orders, stock and sales.",
  },
  {
    name: "AI agents and chatbots",
    summary: "AI assistants that answer customer or staff questions inside a website, Slack or a chat window.",
  },
  {
    name: "n8n workflow automation",
    summary: "Automations that connect Gmail, Shopify, Slack and OpenAI so routine tasks run on their own.",
  },
  {
    name: "Website and web app development",
    summary: "Booking systems, e-commerce, dashboards and business web apps built with Next.js, React and Supabase.",
  },
  {
    name: "Mobile app development",
    summary: "iOS and Android apps built with React Native.",
  },
] as const;
