import type { ApiRouteDefinition } from "./route-types";
import { handler as basicResidentialClaim } from "./handlers/basic-residential/claim";
import { handler as basicResidentialEligibility } from "./handlers/basic-residential/eligibility";
import { handler as expatAvailability } from "./handlers/expat/availability";
import { handler as plotsActivationChallenge } from "./handlers/plots/activation/challenge";
import { handler as plotsActivationVerify } from "./handlers/plots/activation/verify";
import { handler as plotsContractMetadata } from "./handlers/plots/contract-metadata";
import { handler as plotsMetadata } from "./handlers/plots/_id/metadata";
import { handler as plotsMine } from "./handlers/plots/mine";
import { handler as tokensContractMetadata } from "./handlers/tokens/contract-metadata";
import { handler as tokensMetadata } from "./handlers/tokens/_id/metadata";
import { handler as tokensMine } from "./handlers/tokens/mine";
import { handler as tokensPrerequisites } from "./handlers/tokens/prerequisites";
import { handler as saleConsent } from "./handlers/sale/consent";
import { handler as saleItems } from "./handlers/sale/items";
import { handler as activationTasks } from "./handlers/activation/tasks";
import { handler as activationQuiz } from "./handlers/activation/quiz";
import { handler as activationWalkthrough } from "./handlers/activation/walkthrough";
import { handler as activationTerms } from "./handlers/activation/terms";
import { handler as profileIndex } from "./handlers/profile/index";
import { handler as profileAvatars } from "./handlers/profile/avatars";
import { handler as profileRaces } from "./handlers/profile/races";
import { handler as indexerSync } from "./handlers/indexer/sync";
import { handler as metadataContract } from "./handlers/metadata/contract";
import { handler as metadataToken } from "./handlers/metadata/_id";
import { handler as walletChallenge } from "./handlers/wallet/challenge";
import { handler as walletVerify } from "./handlers/wallet/verify";

/** Patterns relative to `/api/` for misc routes (rewrite sets `path=` query). */
export const MISC_API_ROUTE_DEFINITIONS: ApiRouteDefinition[] = [
  { pattern: "plots/activation/challenge", handler: plotsActivationChallenge },
  { pattern: "plots/activation/verify", handler: plotsActivationVerify },
  { pattern: "plots/contract-metadata", handler: plotsContractMetadata },
  { pattern: "plots/mine", handler: plotsMine },
  { pattern: "plots/:id/metadata", handler: plotsMetadata },
  { pattern: "tokens/contract-metadata", handler: tokensContractMetadata },
  { pattern: "tokens/mine", handler: tokensMine },
  { pattern: "tokens/prerequisites", handler: tokensPrerequisites },
  { pattern: "tokens/:id/metadata", handler: tokensMetadata },
  { pattern: "basic-residential/claim", handler: basicResidentialClaim },
  { pattern: "basic-residential/eligibility", handler: basicResidentialEligibility },
  { pattern: "expat/availability", handler: expatAvailability },
  { pattern: "sale/items", handler: saleItems },
  { pattern: "sale/consent", handler: saleConsent },
  { pattern: "activation/tasks", handler: activationTasks },
  { pattern: "activation/quiz", handler: activationQuiz },
  { pattern: "activation/walkthrough", handler: activationWalkthrough },
  { pattern: "activation/terms", handler: activationTerms },
  { pattern: "profile/avatars", handler: profileAvatars },
  { pattern: "profile/races", handler: profileRaces },
  { pattern: "profile", handler: profileIndex },
  { pattern: "indexer/sync", handler: indexerSync },
  { pattern: "metadata/contract", handler: metadataContract },
  { pattern: "metadata/:id", handler: metadataToken },
  { pattern: "wallet/challenge", handler: walletChallenge },
  { pattern: "wallet/verify", handler: walletVerify },
];
