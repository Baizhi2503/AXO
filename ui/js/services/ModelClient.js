// Model access behind one interface (Open/Closed): the UI never knows which model answers.
import { wait } from "../utils.js";

// Base contract. Any backend client must return { text, approval }.
export class ModelClient {
  async respond(_prompt) {
    throw new Error("ModelClient.respond() must be implemented");
  }
}

// Stand-in until the Rust backend exists. Swap it for BackendModelClient later.
export class MockModelClient extends ModelClient {
  static RISKY = /delete|block|send|shell/i;

  async respond(prompt) {
    await wait(900); // stands in for network + model time
    if (MockModelClient.RISKY.test(prompt)) {
      return {
        text: "That's a risky action, so I've queued it for approval on the right.",
        approval: `Run: ${prompt}`,
      };
    }
    return {
      text: `You said: "${prompt}". The real model will answer here once the backend is connected.`,
      approval: null,
    };
  }
}
