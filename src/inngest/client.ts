import { Inngest } from "inngest";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "my-app" }) // keep this id: renaming it re-registers every function in Inngest Cloud;
