/**
 * Sarakt Wave 1 eligibility-task copy. Docs Messaging, 2026-12-06.
 * Final task list, approved by the CEO (relaying Georgi).
 * export const ELIGIBILITY_COPY — drop-in for Frontend / Onboarding (PR #29 / #30).
 * Task object keys match backend ids exactly.
 *
 * Model: the only thing for sale is the collectible NFT. Holding it lets the
 * holder activate a matching plot, permit or building on Sarakt once eligibility
 * conditions are met. Activation is a holder benefit included with the
 * collectible, subject to conditions, at no extra cost. It is not open to
 * non-holders.
 *
 * Do not use: free, reward, prize, earn a plot, get land, Land NFT, or
 * value / return / guarantee language. No "citizenship" wording.
 *
 * Races follow the canon for now (CEO, 2026-12-06; pending Georgi's confirmation):
 * "Dulo rider" is selectable. "Zytherian Shadow Reaper" is shown, labelled
 * "Later phase", disabled, and not selectable. profile_complete can be finished
 * with Dulo rider alone.
 */
export const ELIGIBILITY_COPY = {
  approvedNote:
    "Final task list, approved by the CEO (relaying Georgi), 2026-12-06.",

  progress: "{done} of {total} tasks done",
  total: 5,
  progressExample: "3 of 5 done",

  intro: {
    title: "Become eligible",
    body: "Complete these five tasks to become eligible to activate the matching plot, permit or building included with your collectible. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost. It is not a sale of a plot, permit or building, and not ownership of land. You must hold the matching collectible when you activate. Activation is not open to non-holders.",
  },

  tasks: {
    email_verified: {
      id: "email_verified",
      name: "Verify email",
      description: "Confirm the email address on your Sarakt account.",
      pending: "Email not verified yet.",
      complete: "Email verified.",
    },
    wallet_linked: {
      id: "wallet_linked",
      name: "Link wallet",
      description:
        "Sign a message to link your wallet. We will never ask for your seed phrase.",
      pending: "Wallet not linked yet.",
      complete: "Wallet linked.",
    },
    activation_terms_accepted: {
      id: "activation_terms_accepted",
      name: "Accept the activation terms",
      description: "Accept the activation terms.",
      pending: "Activation terms not accepted yet.",
      complete: "Activation terms accepted.",
    },
    walkthrough_quiz_passed: {
      id: "walkthrough_quiz_passed",
      name: "Walkthrough and quiz",
      description:
        "A short walkthrough covering what Sarakt is, the Ownership and Expat paths, wallet safety, and what activation does and doesn't give, followed by a three-question quiz.",
      pending: "Walkthrough and quiz not finished yet.",
      complete: "Walkthrough and quiz finished.",
    },
    profile_complete: {
      id: "profile_complete",
      name: "Profile setup",
      description:
        "Set your display name, race and avatar. Dulo rider is selectable now. Zytherian Shadow Reaper is shown for a later phase and is not selectable. You can finish this step with Dulo rider.",
      pending: "Profile not set up yet.",
      complete: "Profile set up.",
    },
  },

  races: {
    label: "Race",
    laterPhaseLabel: "Later phase",
    laterPhaseHelper:
      "This race is shown for a later phase and is not selectable now.",
    canFinishWithSelectableRaceOnly: true,
    finishHelper:
      "You can finish profile setup with Dulo rider. You do not need to select Zytherian Shadow Reaper.",
    options: [
      {
        id: "duloRider",
        name: "Dulo rider",
        selectable: true,
        laterPhase: false,
      },
      {
        id: "zytherianShadowReaper",
        name: "Zytherian Shadow Reaper",
        selectable: false,
        disabled: true,
        laterPhase: true,
        badge: "Later phase",
      },
    ],
    resolvedNote:
      "Follows the canonical race copy for now (CEO, 2026-12-06): Dulo rider is selectable; Zytherian Shadow Reaper is shown, labelled Later phase, and is not selectable. Pending Georgi's confirmation.",
  },

  walkthrough: {
    sarakt: {
      title: "What Sarakt is",
      body: "Sarakt is the Genesis world of Chaos Star Universe. The first race is the Dulo, the first humans to set foot on Sarakt, and they are in Sarakt now. The Shadow Reaper of the planet Zythera will be introduced in a later phase.",
      cta: "Next",
    },
    paths: {
      title: "Ownership and Expat",
      body: "There are two paths. Ownership is open now and includes a permit step: confirm the plot's location, then apply for a permit. Approval assigns a status, such as residential or commercial. The Expat path opens after all 10,000 plots are sold.",
      cta: "Next",
    },
    walletSafety: {
      title: "Keep your wallet safe",
      body: "Octa Investment Group support will never ask for your seed phrase, private keys or wallet credentials. Signing a message is not a payment and does not move your NFT. Never share your seed phrase with anyone.",
      cta: "Next",
    },
    activation: {
      title: "What activation gives",
      body: "If you complete the required tasks and still hold the matching collectible, you can activate a matching plot, permit or building on Sarakt. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost. It is not a sale, not ownership of land, and it carries no earnings tied to holding. It is not open to non-holders. If you transfer the collectible, your activated item ends and the new holder can activate it.",
      cta: "Continue to the questions",
    },
  },

  quiz: {
    intro: "Answer these three questions to finish the walkthrough.",
    questions: [
      {
        id: "walletSafety",
        prompt: "Will Octa Investment Group support ever ask for your seed phrase?",
        options: [
          { id: "a", text: "Yes, if you need help with your account." },
          { id: "b", text: "No. Support will never ask for your seed phrase." },
          { id: "c", text: "Only if they contact you by email." },
        ],
        correctId: "b",
        correctFeedback:
          "Correct. Support will never ask for your seed phrase, private keys or wallet credentials.",
        incorrectFeedback:
          "That's not right. Support will never ask for your seed phrase, private keys or wallet credentials. Don't share them with anyone.",
      },
      {
        id: "activationGives",
        prompt: "What does activation give you?",
        options: [
          { id: "a", text: "Ownership of land, and earnings tied to holding it." },
          {
            id: "b",
            text: "A holder benefit included with the collectible: you can activate a matching plot, permit or building on Sarakt, subject to conditions, at no extra cost, with no earnings tied to holding.",
          },
          { id: "c", text: "A payment, or a rise in the collectible's price." },
        ],
        correctId: "b",
        correctFeedback:
          "Correct. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost. It is not a sale and not ownership of land, and it carries no earnings tied to holding.",
        incorrectFeedback:
          "That's not right. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost. It is not a sale and not ownership of land, and it carries no earnings tied to holding.",
      },
      {
        id: "paths",
        prompt: "When does the Expat path open, and what does the Ownership path include?",
        options: [
          { id: "a", text: "Expat is open now, and Ownership has no permit step." },
          {
            id: "b",
            text: "The Expat path opens after all 10,000 plots are sold. The Ownership path includes a permit step.",
          },
          { id: "c", text: "Both paths open only after you activate." },
        ],
        correctId: "b",
        correctFeedback:
          "Correct. Ownership is open now and includes a permit step: confirm location, then apply for a permit. The Expat path opens after all 10,000 plots are sold.",
        incorrectFeedback:
          "That's not right. The Ownership path is open now and has a permit step. The Expat path opens after all 10,000 plots are sold.",
      },
    ],
  },

  eligible: {
    title: "You're eligible",
    body: "You've completed the required tasks. If this wallet still holds the matching collectible, you can activate the matching plot, permit or building included with it. Activation is a holder benefit included with the collectible, subject to conditions, at no extra cost. It is not a sale, not ownership of land, and it carries no earnings tied to holding.",
    cta: "Activate",
  },

  activated: {
    title: "Activated",
    body: "Your access licence is active. You can use the matching item in Sarakt. This is not ownership of land and carries no earnings tied to holding. If you transfer the collectible, this activated item ends and the new holder can activate it.",
    cta: "Go to my account",
  },
} as const;

/** Use this wherever the five required tasks are listed. Formerly REWARD_TASKS_PLACEHOLDER. */
export const ELIGIBILITY_TASKS = ELIGIBILITY_COPY.tasks;

export type EligibilityCopy = typeof ELIGIBILITY_COPY;